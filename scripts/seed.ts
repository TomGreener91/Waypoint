/**
 * Upserts a strategy cycle from YAML (GOAL-8): `npm run seed -- seed/strategy-2027.yaml`.
 * Idempotent by `slug`; owners and contributors are matched by email. Accepts `owners: [..]` or a
 * single `owner`, and `teams: [..]` or a single `team` (`both` = dev + ux). Targets the emulators
 * (creating fake Google accounts for unknown emails) unless FIREBASE_PROJECT is set, where
 * every person must already exist in Firebase Auth.
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FieldValue, type WriteBatch } from 'firebase-admin/firestore';
import { parse } from 'yaml';
import type { Cadence, GoalKind, GoalLink, Metric, Quarter, Team } from '../src/types/goal';
import { CHILD_KINDS, DEFAULT_CADENCE, TEAMS } from '../src/utils/goalKinds';
import { logger } from '../src/utils/logger';
import { initAdmin } from './lib/admin';

interface SeedGoal {
  slug: string;
  kind: GoalKind;
  title: string;
  owner?: string;
  owners?: string[];
  description?: string;
  team?: string;
  teams?: string[];
  targetQuarter?: Quarter;
  tags?: string[];
  links?: GoalLink[];
  contributors?: string[];
  cadence?: Cadence;
  metric?: Metric;
  children?: SeedGoal[];
}

const fail = (message: string): never => {
  logger.error(`seed: ${message}`);
  process.exit(1);
};

// ── read and validate ──
const file = process.argv[2] ?? fail('usage: npm run seed -- <file.yaml>');
const data = parse(readFileSync(file, 'utf8')) as { cycle?: unknown; goals?: unknown };
const cycle = typeof data.cycle === 'string' ? data.cycle : fail('`cycle` must be a quoted string');
if (!Array.isArray(data.goals)) fail('`goals` must be a list');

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

function check(goal: SeedGoal, parent: SeedGoal | null, path: string): void {
  const at = `${path} (${goal.slug ?? '?'})`;
  if (!goal.slug) problems.push(`${at}: missing slug`);
  else if (slugs.has(goal.slug)) problems.push(`${at}: duplicate slug`);
  slugs.add(goal.slug);
  if (!goal.title) problems.push(`${at}: missing title`);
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
  if (goal.kind === 'key_result') {
    const m = goal.metric;
    const ok =
      m &&
      typeof m.unit === 'string' &&
      ['increase', 'decrease'].includes(m.direction) &&
      [m.baseline, m.target, m.current].every((n) => typeof n === 'number');
    if (!ok)
      problems.push(
        `${at}: key results need metric { unit, direction, baseline, target, current }`,
      );
  } else if (goal.metric) {
    problems.push(`${at}: only key results have a metric`);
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

// ── upsert goals ──
const existing = new Map(
  (await db.collection('goals').where('cycle', '==', cycle).get()).docs.map((d) => [
    d.get('slug') as string,
    d.id,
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
  const fields = {
    slug: goal.slug,
    cycle,
    kind: goal.kind,
    parentId: parent?.id ?? null,
    ancestorIds,
    title: goal.title,
    description: goal.description ?? '',
    ownerIds: [...new Set(ownersOf(goal).map((e) => uidByEmail.get(e.toLowerCase())!))],
    contributorIds: (goal.contributors ?? []).map((e) => uidByEmail.get(e.toLowerCase())!),
    teams: TEAMS.filter((t) => teams.includes(t)),
    targetQuarter: goal.targetQuarter ?? null,
    tags: goal.tags ?? [],
    links: goal.links ?? [],
    cadence: goal.cadence ?? DEFAULT_CADENCE[goal.kind],
    metric: goal.metric ?? null,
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
    `${created} goals created, ${updated} updated, ${createdUsers} accounts created.`,
);
