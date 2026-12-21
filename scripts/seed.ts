/**
 * Upserts a strategy cycle from YAML: `npm run seed -- seed/strategy-sample.yaml`.
 * Idempotent by `slug` (goals and roadmaps); people are matched by email. Accepts `owners: [..]`
 * or a single `owner`, and `teams: [..]` or a single `team` (`both` = dev + ux). Goals point at
 * a roadmap with `roadmap: <roadmap slug>`; `due` ('2028', '2027-Q3' or '2027-05-14', any year)
 * places it on that roadmap. The older `targetQuarter` (Q1–Q4 of the file's year, or next for
 * the following year) is still read and converted. Roadmaps match by slug across years. Targets the
 * emulators (creating fake Google accounts for unknown emails) unless FIREBASE_PROJECT is set,
 * where every person must already exist in Firebase Auth, unless SEED_PLACEHOLDERS=true, which
 * gives unknown people an owner profile with no sign-in (reassign owners in the app later).
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FieldValue, type WriteBatch } from 'firebase-admin/firestore';
import { parse } from 'yaml';
import type { Cadence, GoalKind, GoalLink, GoalType, Metric, Team } from '../src/types/goal';
import { fromLegacyQuarter, parseDue } from '../src/utils/due';
import { CHILD_KINDS, defaultCadence, LEVEL, TEAMS, TYPE, TYPES } from '../src/utils/hierarchy';
import { logger } from '../src/utils/logger';
import { initAdmin } from './lib/admin';

interface SeedTask {
  title: string;
  due?: string;
  done?: boolean;
}

interface SeedGoal {
  slug: string;
  kind: GoalKind;
  type?: GoalType;
  title: string;
  owner?: string;
  owners?: string[];
  description?: string;
  criteria?: string;
  team?: string;
  teams?: string[];
  /** '2028', '2027-Q3' or '2027-05-14' (YAML may read a bare year as a number). */
  due?: string | number;
  /** Older files: Q1–Q4 of the file's year, or next for the following year. */
  targetQuarter?: string;
  effortDays?: number;
  tags?: string[];
  links?: GoalLink[];
  contributors?: string[];
  cadence?: Cadence;
  metric?: Metric;
  tasks?: SeedTask[];
  roadmap?: string;
  /** Pillars only: the discipline id (from `disciplines`). */
  discipline?: string;
  /** Slugs of related goals, in any discipline. Left alone on re-seed when absent. */
  related?: string[];
  children?: SeedGoal[];
}

interface SeedRoadmap {
  slug: string;
  discipline: string;
  title: string;
  description?: string;
  owners: string[];
}

const fail = (message: string): never => {
  logger.error(`seed: ${message}`);
  process.exit(1);
};

// ── read and validate ──
const file = process.argv[2] ?? fail('usage: npm run seed -- <file.yaml>');
const data = parse(readFileSync(file, 'utf8')) as {
  cycle?: unknown;
  goals?: unknown;
  roadmaps?: unknown;
  disciplines?: unknown;
};
const cycle = typeof data.cycle === 'string' ? data.cycle : fail('`cycle` must be a quoted string');
if (!/^[0-9]{4}$/.test(cycle)) fail('`cycle` must be a year, e.g. 2027');
if (!Array.isArray(data.goals)) fail('`goals` must be a list');
const seedRoadmaps = (data.roadmaps ?? []) as SeedRoadmap[];
if (!Array.isArray(seedRoadmaps)) fail('`roadmaps` must be a list');
const seedDisciplines = (data.disciplines ?? []) as { id: string; name: string; short: string }[];
if (!Array.isArray(seedDisciplines)) fail('`disciplines` must be a list');

/** The stored due date, from `due` or the older relative `targetQuarter`. */
const dueOf = (g: SeedGoal): string | null =>
  g.due !== undefined && g.due !== null ? String(g.due) : fromLegacyQuarter(g.targetQuarter, cycle);

/** Owners as a list, from `owners` or a single `owner`. */
const ownersOf = (g: SeedGoal): string[] => g.owners ?? (g.owner ? [g.owner] : []);

/** Teams as a list, from `teams` or a single `team`; undefined = inherit from the parent. */
const teamsOf = (g: SeedGoal): Team[] | undefined => {
  const raw = g.teams ?? (g.team ? (g.team === 'both' ? ['dev', 'ux'] : [g.team]) : undefined);
  return raw?.map((t) => t.toLowerCase() as Team);
};

const problems: string[] = [];
const slugs = new Set<string>();
const emails = new Set<string>();
const roadmapSlugs = new Set<string>();
const relatedSlugs: [string, string][] = [];
const disciplineIds = new Set<string>();
for (const [i, d] of seedDisciplines.entries()) {
  if (!d.id || !d.name || !d.short) problems.push(`disciplines[${i}]: needs id, name and short`);
  else if (d.short.length > 6) problems.push(`disciplines[${i}]: short is at most 6 characters`);
  disciplineIds.add(d.id);
}

for (const [i, r] of seedRoadmaps.entries()) {
  const at = `roadmaps[${i}] (${r.slug ?? '?'})`;
  if (!r.slug || !r.title) problems.push(`${at}: needs slug and title`);
  if (!r.owners?.length) problems.push(`${at}: needs owners`);
  if (!disciplineIds.has(r.discipline))
    problems.push(`${at}: needs a discipline from \`disciplines\``);
  roadmapSlugs.add(r.slug);
  (r.owners ?? []).forEach((e) => emails.add(e.toLowerCase()));
}

/** e.g. "key results", for messages about level-only fields. */
const LEVELS_WITH = (flag: 'tasks') =>
  Object.values(LEVEL)
    .filter((l) => l[flag])
    .map((l) => l.plural.toLowerCase())
    .join(' and ');

function check(goal: SeedGoal, parent: SeedGoal | null, path: string): void {
  const at = `${path} (${goal.slug ?? '?'})`;
  const level = LEVEL[goal.kind];
  if (!goal.slug) problems.push(`${at}: missing slug`);
  else if (slugs.has(goal.slug)) problems.push(`${at}: duplicate slug`);
  slugs.add(goal.slug);
  if (!goal.title) problems.push(`${at}: missing title`);
  if (!level) {
    problems.push(`${at}: unknown kind ${goal.kind}`);
    return;
  }
  if (!ownersOf(goal).length) problems.push(`${at}: needs owners (or owner)`);
  const teams = teamsOf(goal);
  if (teams?.some((t) => !TEAMS.includes(t))) {
    problems.push(`${at}: unknown team in [${teams.join(', ')}]; use ${TEAMS.join(', ')}`);
  }
  const allowed = parent ? CHILD_KINDS[parent.kind] : ['pillar'];
  if (!allowed.includes(goal.kind)) {
    problems.push(`${at}: a ${goal.kind} can't sit under ${parent?.kind ?? 'the root'}`);
  }
  if (!parent && !teams?.length) problems.push(`${at}: pillars need teams (or team)`);
  if (!parent && !disciplineIds.has(goal.discipline ?? '')) {
    problems.push(
      `${at}: pillars need a discipline from \`disciplines\` (${[...disciplineIds].join(', ')})`,
    );
  } else if (parent && goal.discipline) {
    problems.push(`${at}: only pillars name a discipline; the rest inherit it`);
  }
  for (const r of goal.related ?? []) relatedSlugs.push([goal.slug, r]);
  if (goal.type && !level.types.includes(goal.type)) {
    problems.push(`${at}: type must be one of ${level.types.join(', ') || '(none)'}`);
  } else if (level.typeRequired && !goal.type) {
    problems.push(`${at}: a ${goal.kind} needs a type (${level.types.join(', ')})`);
  }
  if (goal.metric) {
    const m = goal.metric;
    const ok =
      level.metric &&
      typeof m.unit === 'string' &&
      ['increase', 'decrease'].includes(m.direction) &&
      [m.baseline, m.target, m.current].every((n) => typeof n === 'number');
    if (!ok) problems.push(`${at}: metric needs { unit, direction, baseline, target, current }`);
  }
  if (goal.effortDays !== undefined && !(goal.type && TYPE[goal.type]?.effort)) {
    const withEffort = TYPES.filter((t) => t.effort).map((t) => t.label.toLowerCase());
    problems.push(`${at}: only ${withEffort.join(' and ')} types carry effort`);
  }
  if (goal.tasks?.length && !level.tasks)
    problems.push(`${at}: only ${LEVELS_WITH('tasks')} have tasks`);
  if (level.tasks && !goal.tasks?.length)
    problems.push(`${at}: a ${goal.kind} needs at least one task`);
  if ((goal.tasks?.length ?? 0) > 30) problems.push(`${at}: at most 30 tasks`);
  for (const t of goal.tasks ?? []) {
    if (!t.title) problems.push(`${at}: every task needs a title`);
    if (t.due && !/^\d{4}-\d{2}$/.test(t.due)) problems.push(`${at}: task due must be YYYY-MM`);
  }
  if (goal.roadmap && !roadmapSlugs.has(goal.roadmap)) {
    problems.push(`${at}: no roadmap ${goal.roadmap}`);
  }
  if (goal.due !== undefined && goal.targetQuarter) {
    problems.push(`${at}: give due or targetQuarter, not both`);
  } else if (goal.due !== undefined && !parseDue(dueOf(goal))) {
    problems.push(`${at}: due must be a year, a quarter or a day, e.g. 2028, 2027-Q3, 2027-05-14`);
  } else if (goal.targetQuarter && !dueOf(goal)) {
    problems.push(`${at}: targetQuarter must be Q1, Q2, Q3, Q4 or next`);
  }
  for (const link of goal.links ?? []) {
    if (!/^https?:\/\//.test(link.url))
      problems.push(`${at}: link URL must be http(s): ${link.url}`);
  }
  [...ownersOf(goal), ...(goal.contributors ?? [])].forEach((e) => emails.add(e.toLowerCase()));
  (goal.children ?? []).forEach((child, i) => check(child, goal, `${path}.children[${i}]`));
}
(data.goals as SeedGoal[]).forEach((g, i) => check(g, null, `goals[${i}]`));
if (problems.length) fail(`invalid ${file}:\n  ${problems.join('\n  ')}`);

// ── resolve people ──
const { auth, db, projectId, emulator } = initAdmin();
const DEV_ADMIN_EMAILS = new Set(['head.of.dev@company.com']);
const uidByEmail = new Map<string, string>();
const placeholders = new Set<string>();
let createdUsers = 0;

const nameFromEmail = (email: string) =>
  (email.split('@')[0] ?? email)
    .split(/[._-]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

for (const email of emails) {
  try {
    const existing = await auth.getUserByEmail(email);
    uidByEmail.set(email, existing.uid);
    if (emulator && DEV_ADMIN_EMAILS.has(email) && existing.customClaims?.admin !== true) {
      await auth.setCustomUserClaims(existing.uid, { ...existing.customClaims, admin: true });
    }
  } catch {
    if (!emulator) {
      if (process.env.SEED_PLACEHOLDERS !== 'true') continue;
      // Profile only: ownersOk needs users/{uid} to exist, not an Auth account.
      const uid = `placeholder-${email.replace(/[^a-z0-9]+/g, '-')}`;
      uidByEmail.set(email, uid);
      placeholders.add(uid);
      continue;
    }
    // A Google-provider account, so it appears in the emulator's sign-in popup.
    const uid = randomUUID().replace(/-/g, '').slice(0, 28);
    const displayName = nameFromEmail(email);
    const result = await auth.importUsers([
      {
        uid,
        email,
        emailVerified: true,
        displayName,
        ...(DEV_ADMIN_EMAILS.has(email) ? { customClaims: { admin: true } } : {}),
        providerData: [{ uid: email, email, displayName, providerId: 'google.com' }],
      },
    ]);
    if (result.failureCount) fail(`couldn't create ${email}: ${result.errors[0]?.error.message}`);
    uidByEmail.set(email, uid);
    createdUsers++;
  }
}
const missing = [...emails].filter((e) => !uidByEmail.has(e));
if (missing.length)
  fail(`not in Firebase Auth yet (they must sign in once):\n  ${missing.join('\n  ')}`);
const uidOf = (email: string) => uidByEmail.get(email.toLowerCase())!;

// Profiles in the shape the app creates on first sign-in.
for (const [email, uid] of uidByEmail) {
  const ref = db.collection('users').doc(uid);
  if (!(await ref.get()).exists) {
    const user = placeholders.has(uid) ? null : await auth.getUser(uid);
    await ref.set({
      name: user?.displayName ?? nameFromEmail(email),
      email,
      photoURL: user?.photoURL ?? null,
      teams: [],
    });
  }
}

// ── disciplines (pillars point at them, so they go first) ──
for (const [i, d] of seedDisciplines.entries()) {
  await db
    .collection('disciplines')
    .doc(d.id)
    .set({ name: d.name, short: d.short, order: i + 1 });
}

// ── upsert roadmaps (goals link to them, so they go first) ──
// Roadmaps span years, so they match by slug in any year; a new one starts in this file's year.
const existingRoadmaps = new Map(
  (await db.collection('roadmaps').get()).docs.map((d) => [d.get('slug') as string, d.id]),
);
const roadmapIdBySlug = new Map<string, string>();
for (const r of seedRoadmaps) {
  const existingId = existingRoadmaps.get(r.slug);
  const id = existingId ?? db.collection('roadmaps').doc().id;
  roadmapIdBySlug.set(r.slug, id);
  const fields = {
    slug: r.slug,
    discipline: r.discipline,
    title: r.title,
    description: r.description ?? '',
    ownerIds: [...new Set(r.owners.map(uidOf))],
  };
  const ref = db.collection('roadmaps').doc(id);
  await (existingId ? ref.set(fields, { merge: true }) : ref.set({ ...fields, cycle }));
}

// ── upsert goals ──
const existingDocs = (await db.collection('goals').where('cycle', '==', cycle).get()).docs;
const existing = new Map(existingDocs.map((d) => [d.get('slug') as string, d.id]));
// Ticked tasks survive a re-seed: a task keeps `done` when its title is unchanged.
const doneTasks = new Map(
  existingDocs.map((d) => [
    d.get('slug') as string,
    new Set(
      ((d.get('tasks') as { title: string; done: boolean }[] | undefined) ?? [])
        .filter((t) => t.done)
        .map((t) => t.title),
    ),
  ]),
);
const batches: WriteBatch[] = [db.batch()];
const idBySlug = new Map<string, string>();
let writes = 0;
let created = 0;
let updated = 0;

// Position comes from the order in the YAML; the outline number (2.3.1.4) follows from it.
function upsert(
  goal: SeedGoal,
  parent: { id: string; ancestorIds: string[]; teams: Team[] } | null,
  order: number,
) {
  const existingId = existing.get(goal.slug);
  const id = existingId ?? db.collection('goals').doc().id;
  const teams = teamsOf(goal) ?? parent?.teams ?? ['dev'];
  const ancestorIds = parent ? [...parent.ancestorIds, parent.id] : [];
  const type = goal.type ?? null;
  const fields = {
    slug: goal.slug,
    cycle,
    kind: goal.kind,
    type,
    order,
    parentId: parent?.id ?? null,
    ancestorIds,
    title: goal.title,
    description: goal.description ?? '',
    criteria: goal.criteria ?? '',
    ownerIds: [...new Set(ownersOf(goal).map(uidOf))],
    contributorIds: (goal.contributors ?? []).map(uidOf),
    teams: TEAMS.filter((t) => teams.includes(t)),
    due: dueOf(goal),
    effortDays: goal.effortDays ?? null,
    tags: goal.tags ?? [],
    links: goal.links ?? [],
    cadence: goal.cadence ?? defaultCadence(goal.kind, type),
    metric: goal.metric ?? null,
    tasks: (goal.tasks ?? []).map((t) => ({
      title: t.title,
      due: t.due ?? null,
      done: t.done ?? doneTasks.get(goal.slug)?.has(t.title) ?? false,
    })),
    roadmapId: goal.roadmap ? roadmapIdBySlug.get(goal.roadmap)! : null,
    discipline: parent ? null : goal.discipline!,
  };
  if (writes === 500) {
    batches.push(db.batch());
    writes = 0;
  }
  const ref = db.collection('goals').doc(id);
  if (existingId) {
    // Status and other server fields belong to updates and Functions; leave them alone.
    // Drops the old relative quarter, now `due`.
    batches.at(-1)!.set(ref, { ...fields, targetQuarter: FieldValue.delete() }, { merge: true });
    updated++;
  } else {
    batches.at(-1)!.set(ref, {
      ...fields,
      relatedIds: [],
      status: 'on_track',
      rolledUpStatus: 'on_track',
      progress: null,
      lastUpdateAt: null,
      nextUpdateDue: null,
      createdAt: FieldValue.serverTimestamp(),
      childCount: 0,
    });
    created++;
  }
  writes++;
  idBySlug.set(goal.slug, id);
  (goal.children ?? []).forEach((child, i) => upsert(child, { id, ancestorIds, teams }, i + 1));
}
(data.goals as SeedGoal[]).forEach((g, i) => upsert(g, null, i + 1));
for (const batch of batches) await batch.commit();

// Related links by slug, once every goal has an id. Goals without `related` keep theirs.
const relatedBy = new Map<string, string[]>();
for (const [from, to] of relatedSlugs) {
  const target = idBySlug.get(to) ?? fail(`${from}: related slug ${to} isn't in this file`);
  relatedBy.set(from, [...(relatedBy.get(from) ?? []), target]);
}
if (relatedBy.size) {
  const batch = db.batch();
  for (const [slug, ids] of relatedBy) {
    batch.update(db.collection('goals').doc(idBySlug.get(slug)!), { relatedIds: ids });
  }
  await batch.commit();
}

logger.info(
  `seed: ${cycle} on ${projectId}${emulator ? ' (emulators)' : ''}: ` +
    `${seedRoadmaps.length} roadmaps, ${created} goals created, ${updated} updated, ` +
    `${createdUsers} accounts created.`,
);
