/**
 * Upserts a strategy cycle from YAML (GOAL-8): `npm run seed -- seed/strategy-2027.yaml`.
 * Idempotent by `slug` (goals and roadmaps); people are matched by email. Accepts `owners: [..]`
 * or a single `owner`, and `teams: [..]` or a single `team` (`both` = dev + ux). Goals point at
 * roadmap stages with `roadmap: [{ roadmap: <roadmap slug>, stage: <stage id> }]`. Targets the
 * emulators (creating fake Google accounts for unknown emails) unless FIREBASE_PROJECT is set,
 * where every person must already exist in Firebase Auth.
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FieldValue, type WriteBatch } from 'firebase-admin/firestore';
import { parse } from 'yaml';
import type {
  Cadence,
  GoalKind,
  GoalLink,
  GoalType,
  Horizon,
  Metric,
  Quarter,
  RoadmapItem,
  Team,
} from '../src/types/goal';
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
  code?: string;
  type?: GoalType;
  title: string;
  owner?: string;
  owners?: string[];
  description?: string;
  criteria?: string;
  team?: string;
  teams?: string[];
  targetQuarter?: Quarter;
  effortDays?: number;
  tags?: string[];
  links?: GoalLink[];
  contributors?: string[];
  cadence?: Cadence;
  metric?: Metric;
  tasks?: SeedTask[];
  roadmap?: { roadmap: string; stage: string }[];
  children?: SeedGoal[];
}

interface SeedRoadmap {
  slug: string;
  title: string;
  description?: string;
  owners: string[];
  stages: {
    id: string;
    name: string;
    horizon?: Horizon | null;
    description?: string;
    items?: RoadmapItem[];
  }[];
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
};
const cycle = typeof data.cycle === 'string' ? data.cycle : fail('`cycle` must be a quoted string');
if (!Array.isArray(data.goals)) fail('`goals` must be a list');
const seedRoadmaps = (data.roadmaps ?? []) as SeedRoadmap[];
if (!Array.isArray(seedRoadmaps)) fail('`roadmaps` must be a list');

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
const stageIds = new Map<string, Set<string>>();

for (const [i, r] of seedRoadmaps.entries()) {
  const at = `roadmaps[${i}] (${r.slug ?? '?'})`;
  if (!r.slug || !r.title) problems.push(`${at}: needs slug and title`);
  if (!r.owners?.length) problems.push(`${at}: needs owners`);
  if (!Array.isArray(r.stages) || r.stages.length > 20) problems.push(`${at}: 0 to 20 stages`);
  const ids = new Set<string>();
  for (const s of r.stages ?? []) {
    if (!s.id || !s.name) problems.push(`${at}: every stage needs an id and a name`);
    if (ids.has(s.id)) problems.push(`${at}: duplicate stage id ${s.id}`);
    ids.add(s.id);
  }
  stageIds.set(r.slug, ids);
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
  if ((goal.tasks?.length ?? 0) > 30) problems.push(`${at}: at most 30 tasks`);
  for (const t of goal.tasks ?? []) {
    if (!t.title) problems.push(`${at}: every task needs a title`);
    if (t.due && !/^\d{4}-\d{2}$/.test(t.due)) problems.push(`${at}: task due must be YYYY-MM`);
  }
  if ((goal.roadmap?.length ?? 0) > 3) problems.push(`${at}: at most 3 roadmap links`);
  for (const l of goal.roadmap ?? []) {
    if (!stageIds.get(l.roadmap)?.has(l.stage)) {
      problems.push(`${at}: no stage ${l.stage} on roadmap ${l.roadmap}`);
    }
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
const uidByEmail = new Map<string, string>();
let createdUsers = 0;

const nameFromEmail = (email: string) =>
  (email.split('@')[0] ?? email)
    .split(/[._-]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

for (const email of emails) {
  try {
    uidByEmail.set(email, (await auth.getUserByEmail(email)).uid);
  } catch {
    if (!emulator) continue;
    // A Google-provider account, so it appears in the emulator's sign-in popup.
    const uid = randomUUID().replace(/-/g, '').slice(0, 28);
    const displayName = nameFromEmail(email);
    const result = await auth.importUsers([
      {
        uid,
        email,
        emailVerified: true,
        displayName,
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

// Profiles in the shape the app creates on first sign-in (AUTH-3).
for (const [email, uid] of uidByEmail) {
  const ref = db.collection('users').doc(uid);
  if (!(await ref.get()).exists) {
    const user = await auth.getUser(uid);
    await ref.set({
      name: user.displayName ?? nameFromEmail(email),
      email,
      photoURL: user.photoURL ?? null,
      teams: [],
    });
  }
}

// ── upsert roadmaps (goals link to them, so they go first) ──
const existingRoadmaps = new Map(
  (await db.collection('roadmaps').where('cycle', '==', cycle).get()).docs.map((d) => [
    d.get('slug') as string,
    d.id,
  ]),
);
const roadmapIdBySlug = new Map<string, string>();
for (const r of seedRoadmaps) {
  const id = existingRoadmaps.get(r.slug) ?? db.collection('roadmaps').doc().id;
  roadmapIdBySlug.set(r.slug, id);
  await db
    .collection('roadmaps')
    .doc(id)
    .set({
      slug: r.slug,
      cycle,
      title: r.title,
      description: r.description ?? '',
      ownerIds: [...new Set(r.owners.map(uidOf))],
      stages: r.stages.map((s) => ({
        id: s.id,
        name: s.name,
        horizon: s.horizon ?? null,
        description: s.description ?? '',
        items: (s.items ?? []).map((item) => ({ title: item.title, notes: item.notes ?? '' })),
      })),
    });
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
let writes = 0;
let created = 0;
let updated = 0;

function upsert(
  goal: SeedGoal,
  parent: { id: string; ancestorIds: string[]; teams: Team[] } | null,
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
    code: goal.code ?? '',
    parentId: parent?.id ?? null,
    ancestorIds,
    title: goal.title,
    description: goal.description ?? '',
    criteria: goal.criteria ?? '',
    ownerIds: [...new Set(ownersOf(goal).map(uidOf))],
    contributorIds: (goal.contributors ?? []).map(uidOf),
    teams: TEAMS.filter((t) => teams.includes(t)),
    targetQuarter: goal.targetQuarter ?? null,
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
    roadmapLinks: (goal.roadmap ?? []).map((l) => ({
      roadmapId: roadmapIdBySlug.get(l.roadmap)!,
      stageId: l.stage,
    })),
  };
  if (writes === 500) {
    batches.push(db.batch());
    writes = 0;
  }
  const ref = db.collection('goals').doc(id);
  if (existingId) {
    // Status and other server fields belong to updates and Functions; leave them alone.
    batches.at(-1)!.set(ref, fields, { merge: true });
    updated++;
  } else {
    batches.at(-1)!.set(ref, {
      ...fields,
      status: 'on_track',
      rolledUpStatus: 'on_track',
      progress: null,
      lastUpdateAt: null,
      nextUpdateDue: null,
      createdAt: FieldValue.serverTimestamp(),
    });
    created++;
  }
  writes++;
  (goal.children ?? []).forEach((child) => upsert(child, { id, ancestorIds, teams }));
}
(data.goals as SeedGoal[]).forEach((g) => upsert(g, null));
for (const batch of batches) await batch.commit();

logger.info(
  `seed: ${cycle} on ${projectId}${emulator ? ' (emulators)' : ''}: ` +
    `${seedRoadmaps.length} roadmaps, ${created} goals created, ${updated} updated, ` +
    `${createdUsers} accounts created.`,
);
