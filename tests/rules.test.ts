import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

// Separate project ID so clearing data never touches the dev emulator data (demo-waypoint).
const PROJECT_ID = 'demo-waypoint-test';

let env: RulesTestEnvironment;

/** Firestore as a signed-in user; `opts` overrides token claims. */
const as = (uid: string, opts: { email?: string; verified?: boolean; admin?: boolean } = {}) =>
  env
    .authenticatedContext(uid, {
      email: opts.email ?? `${uid}@company.com`,
      email_verified: opts.verified ?? true,
      ...(opts.admin ? { admin: true } : {}),
    })
    .firestore() as unknown as Firestore;

const anon = () => env.unauthenticatedContext().firestore() as unknown as Firestore;
const admin = () => as('alice', { admin: true });
const bob = () => as('bob'); // owns the objective
const carol = () => as('carol'); // contributor on the objective
const dave = () => as('dave'); // member, no goals
const eve = () => as('eve', { email: 'eve@gmail.com' }); // outside the domain
/** An anonymous "Continue as guest" account: no email at all. */
const guest = (uid = 'gus') =>
  env
    .authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } })
    .firestore() as unknown as Firestore;

const metric = { unit: '%', direction: 'decrease', baseline: 18, target: 8, current: 18 };

/** A valid new-goal payload (pillar by default) as the client sends it. */
const newGoal = (over: Record<string, unknown> = {}) => ({
  slug: 'new-goal',
  cycle: '2027',
  kind: 'pillar',
  discipline: 'dev',
  type: null,
  order: 1,
  parentId: null,
  ancestorIds: [],
  title: 'New goal',
  description: '',
  criteria: '',
  ownerIds: ['bob'],
  contributorIds: [],
  teams: ['dev'],
  due: null,
  effortDays: null,
  tags: [],
  links: [],
  cadence: 'quarterly',
  metric: null,
  tasks: [],
  roadmapId: null,
  relatedIds: [],
  status: 'on_track',
  rolledUpStatus: 'on_track',
  progress: null,
  lastUpdateAt: null,
  nextUpdateDue: null,
  createdAt: serverTimestamp(),
  childCount: 0,
  ...over,
});

const objectiveChild = (over: Record<string, unknown> = {}) =>
  newGoal({
    kind: 'key_result',
    discipline: null,
    type: 'project',
    parentId: 'O',
    ancestorIds: ['P', 'O'],
    cadence: 'fortnightly',
    metric,
    ...over,
  });

/** A valid roadmap owned by carol. */
const roadmap = (over: Record<string, unknown> = {}) => ({
  slug: 'starters',
  cycle: '2027',
  discipline: 'dev',
  title: 'Starters roadmap',
  description: '',
  ownerIds: ['carol'],
  ...over,
});

/** A valid update payload by bob, as the client posts it. */
const update = (over: Record<string, unknown> = {}) => ({
  authorId: 'bob',
  status: 'at_risk',
  value: null,
  summary: 'Pipeline flaky this sprint.',
  risks: '',
  decisions: '',
  learnings: '',
  createdAt: serverTimestamp(),
  ...over,
});

/** A valid comment by dave on update U1. */
const comment = (over: Record<string, unknown> = {}) => ({
  updateId: 'U1',
  authorId: 'dave',
  body: 'Anything we can do to help?',
  createdAt: serverTimestamp(),
  ...over,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    for (const uid of ['alice', 'bob', 'carol', 'dave']) {
      await setDoc(doc(db, 'users', uid), {
        name: uid,
        email: `${uid}@company.com`,
        photoURL: null,
        teams: [],
      });
    }
    const server = {
      status: 'on_track',
      rolledUpStatus: 'on_track',
      progress: null,
      lastUpdateAt: null,
      nextUpdateDue: null,
      createdAt: Timestamp.now(),
      childCount: 0,
    };
    await setDoc(doc(db, 'goals', 'P'), {
      ...newGoal({ slug: 'p', ownerIds: ['alice'] }),
      ...server,
    });
    await setDoc(doc(db, 'goals', 'O'), {
      ...newGoal({
        slug: 'o',
        kind: 'objective',
        discipline: null,
        parentId: 'P',
        ancestorIds: ['P'],
        cadence: 'monthly',
        contributorIds: ['carol'],
      }),
      ...server,
    });
    await setDoc(doc(db, 'goals', 'K'), { ...objectiveChild({ slug: 'k' }), ...server });
    await setDoc(doc(db, 'goals', 'P2'), {
      ...newGoal({ slug: 'p2', ownerIds: ['alice'] }),
      ...server,
    });
    await setDoc(doc(db, 'goals', 'O2'), {
      ...newGoal({
        slug: 'o2',
        kind: 'objective',
        discipline: null,
        parentId: 'P',
        ancestorIds: ['P'],
        ownerIds: ['dave'],
        cadence: 'monthly',
      }),
      ...server,
    });
    await setDoc(doc(db, 'goals', 'I'), {
      ...objectiveChild({
        slug: 'i',
        kind: 'action',
        type: null,
        metric: null,
        cadence: 'due',
        tasks: [{ title: 'Complete the action', due: null, done: false }],
      }),
      ...server,
    });
    const hoursAgo = (h: number) => Timestamp.fromMillis(Date.now() - h * 3_600_000);
    await setDoc(doc(db, 'goals', 'O', 'updates', 'U1'), update({ createdAt: hoursAgo(1) }));
    await setDoc(doc(db, 'goals', 'O', 'updates', 'Uold'), update({ createdAt: hoursAgo(25) }));
    await setDoc(doc(db, 'goals', 'O', 'comments', 'C1'), comment({ createdAt: hoursAgo(1) }));
    await setDoc(doc(db, 'goals', 'O', 'comments', 'Cold'), comment({ createdAt: hoursAgo(25) }));
    await setDoc(doc(db, 'disciplines', 'dev'), { name: 'Development', short: 'DEV', order: 1 });
    await setDoc(doc(db, 'roadmaps', 'RM'), roadmap());
    await setDoc(doc(db, 'other', 'o1'), { x: 1 });
  });
});

afterAll(async () => {
  await env.cleanup();
});

describe('access (ACC-2)', () => {
  it('lets members read goals and users', async () => {
    await assertSucceeds(getDoc(doc(dave(), 'goals', 'P')));
    await assertSucceeds(getDoc(doc(dave(), 'users', 'bob')));
  });

  it('denies signed-out users, and allows any signed-in user', async () => {
    await assertFails(getDoc(doc(anon(), 'goals', 'P')));
    await assertSucceeds(getDoc(doc(eve(), 'goals', 'P')));
    await assertSucceeds(getDoc(doc(eve(), 'users', 'bob')));
    await assertSucceeds(getDoc(doc(as('frank', { verified: false }), 'goals', 'P')));
  });

  it('denies collections the rules do not cover, even to admins', async () => {
    await assertFails(getDoc(doc(admin(), 'other', 'o1')));
    await assertFails(setDoc(doc(admin(), 'other', 'o2'), { x: 1 }));
    await assertFails(setDoc(doc(admin(), 'goals', 'O', 'followers', 'alice'), { uid: 'alice' }));
  });

  it('lets users read only their own admins/{uid} doc, never write from client', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      await setDoc(doc(db, 'admins', 'alice'), { email: 'alice@company.com' });
    });
    await assertSucceeds(getDoc(doc(admin(), 'admins', 'alice')));
    await assertFails(getDoc(doc(bob(), 'admins', 'alice')));
    await assertFails(setDoc(doc(bob(), 'admins', 'bob'), { email: 'bob@company.com' }));
    await assertFails(setDoc(doc(admin(), 'admins', 'bob'), { email: 'bob@company.com' }));
  });
});

describe('users (ACC-3)', () => {
  const profile = { name: 'Frank', email: 'frank@company.com', photoURL: null, teams: [] };

  it('creates your own profile on first sign-in', async () => {
    await assertSucceeds(setDoc(doc(as('frank'), 'users', 'frank'), profile));
  });

  it("rejects someone else's profile, a mismatched email, extra keys or a preset team", async () => {
    await assertFails(setDoc(doc(as('frank'), 'users', 'gina'), profile));
    await assertFails(
      setDoc(doc(as('frank'), 'users', 'frank'), { ...profile, email: 'boss@company.com' }),
    );
    await assertFails(setDoc(doc(as('frank'), 'users', 'frank'), { ...profile, admin: true }));
    await assertFails(setDoc(doc(as('frank'), 'users', 'frank'), { ...profile, teams: ['dev'] }));
    await assertFails(setDoc(doc(anon(), 'users', 'eve'), { ...profile, email: 'eve@gmail.com' }));
  });

  it('lets a guest create a profile with no email and read the strategy (ACC-4)', async () => {
    const guestProfile = { name: 'Guest gus', email: '', photoURL: null, teams: [] };
    await assertSucceeds(setDoc(doc(guest(), 'users', 'gus'), guestProfile));
    await assertFails(
      setDoc(doc(guest('gil'), 'users', 'gil'), { ...guestProfile, email: 'gil@company.com' }),
    );
    await assertSucceeds(getDoc(doc(guest(), 'goals', 'O')));
  });

  it('lets you set your team, and nothing else', async () => {
    await assertSucceeds(updateDoc(doc(bob(), 'users', 'bob'), { teams: ['ux', 'ui'] }));
    await assertFails(updateDoc(doc(bob(), 'users', 'bob'), { teams: ['design'] }));
    await assertFails(updateDoc(doc(bob(), 'users', 'bob'), { email: 'x@company.com' }));
    await assertFails(updateDoc(doc(bob(), 'users', 'carol'), { teams: ['ux'] }));
    await assertFails(deleteDoc(doc(bob(), 'users', 'bob')));
  });
});

describe('goal create (STR-1, GOAL-1, GOAL-3)', () => {
  it('lets admins create pillars and objectives', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal()));
    await assertSucceeds(
      setDoc(
        doc(admin(), 'goals', 'Onew'),
        newGoal({
          kind: 'objective',
          discipline: null,
          parentId: 'P',
          ancestorIds: ['P'],
          cadence: 'monthly',
        }),
      ),
    );
  });

  it('lets any member create pillars and objectives; outsiders never', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'Pnew'), newGoal()));
    await assertFails(setDoc(doc(anon(), 'goals', 'Pnew2'), newGoal()));
    await assertSucceeds(
      setDoc(
        doc(bob(), 'goals', 'Onew'),
        newGoal({
          kind: 'objective',
          discipline: null,
          parentId: 'P',
          ancestorIds: ['P'],
        }),
      ),
    );
  });

  it('lets owners and contributors add key results and actions under their goals', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'Knew'), objectiveChild()));
    await assertSucceeds(
      setDoc(
        doc(carol(), 'goals', 'I1'),
        objectiveChild({
          kind: 'action',
          type: null,
          metric: null,
          cadence: 'due',
          tasks: [{ title: 'Complete the action', due: null, done: false }],
        }),
      ),
    );
    await assertSucceeds(
      setDoc(
        doc(bob(), 'goals', 'I2'),
        objectiveChild({
          kind: 'action',
          type: null,
          parentId: 'K',
          ancestorIds: ['P', 'O', 'K'],
          metric: null,
          tasks: [{ title: 'Complete the action', due: null, done: false }],
        }),
      ),
    );
    await assertFails(
      setDoc(
        doc(bob(), 'goals', 'AnoTask'),
        objectiveChild({ kind: 'action', type: null, metric: null, cadence: 'due', tasks: [] }),
      ),
    );
  });

  it('lets any member add children anywhere', async () => {
    await assertSucceeds(setDoc(doc(dave(), 'goals', 'Knew'), objectiveChild()));
  });

  it('enforces allowed parent kinds and ancestors', async () => {
    // key result under a pillar
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Knew'), objectiveChild({ parentId: 'P', ancestorIds: ['P'] })),
    );
    // objective under an objective
    await assertFails(
      setDoc(
        doc(admin(), 'goals', 'Onew'),
        newGoal({
          kind: 'objective',
          discipline: null,
          parentId: 'O',
          ancestorIds: ['P', 'O'],
        }),
      ),
    );
    // pillar with a parent, wrong ancestors, missing parent, other cycle
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ parentId: 'P', ancestorIds: ['P'] })),
    );
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Knew'), objectiveChild({ ancestorIds: ['O'] })),
    );
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Knew'), objectiveChild({ parentId: 'X', ancestorIds: ['X'] })),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'Knew'), objectiveChild({ cycle: '2028' })));
  });

  it('allows an optional, complete metric on key results only', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'Knew'), objectiveChild({ metric: null })));
    await assertFails(
      setDoc(doc(bob(), 'goals', 'Knew2'), objectiveChild({ metric: { ...metric, target: '8' } })),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ metric })));
  });

  it('classifies key results with a key-result type, and nothing else', async () => {
    for (const [i, type] of ['quick_wins', 'research', 'measure', 'practice'].entries()) {
      await assertSucceeds(setDoc(doc(bob(), 'goals', `Kt${i}`), objectiveChild({ type })));
    }
    await assertFails(setDoc(doc(bob(), 'goals', 'Knew4'), objectiveChild({ type: 'decision' })));
    await assertFails(setDoc(doc(bob(), 'goals', 'Knew2'), objectiveChild({ type: null })));
    await assertFails(setDoc(doc(bob(), 'goals', 'Knew3'), objectiveChild({ type: 'epic' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ type: 'project' })));
  });

  it('lets actions take an action type, or none', async () => {
    const action = (type: string | null) =>
      objectiveChild({
        kind: 'action',
        type,
        metric: null,
        cadence: 'due',
        tasks: [{ title: 'Complete the action', due: null, done: false }],
      });
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'A1'), action('quick_win')));
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'A2'), action('strategic')));
    for (const [i, type] of ['deliverable', 'decision', 'prototype', 'session'].entries()) {
      await assertSucceeds(setDoc(doc(bob(), 'goals', `At${i}`), action(type)));
    }
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'A3'), action(null)));
    // key-result types don't apply to actions
    await assertFails(setDoc(doc(bob(), 'goals', 'A4'), action('project')));
    await assertFails(setDoc(doc(bob(), 'goals', 'A5'), action('epic')));
  });

  it('validates order, criteria, effort and cadence', async () => {
    await assertSucceeds(
      setDoc(
        doc(bob(), 'goals', 'Knew'),
        objectiveChild({ order: 9, criteria: '2 pursuits (from 0)', effortDays: 12 }),
      ),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ order: '9' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ effortDays: -1 })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ effortDays: '10' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ cadence: 'hourly' })));
    await assertSucceeds(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ cadence: 'none' })));
  });

  it('requires valid fields and an existing owner', async () => {
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ title: '' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ teams: ['design'] })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ ownerIds: ['nobody'] })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ ownerIds: [] })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ ownerIds: ['bob', 'bob'] })));
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ ownerIds: ['bob', 'dave'] })),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ teams: [] })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ teams: ['dev', 'dev'] })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ extra: true })));
    const { tags: _tags, ...missingTags } = newGoal();
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), missingTags));
  });

  it('forces server fields to their defaults', async () => {
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ status: 'at_risk' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ rolledUpStatus: 'done' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ progress: 50 })));
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ nextUpdateDue: Timestamp.now() })),
    );
    await assertFails(
      setDoc(doc(admin(), 'goals', 'Pnew'), newGoal({ createdAt: Timestamp.fromMillis(0) })),
    );
  });

  it('denies goal creation outside the domain', async () => {
    await assertFails(setDoc(doc(anon(), 'goals', 'Pnew'), newGoal()));
  });
});

describe('goal update and delete (STAT-6, GOAL-9)', () => {
  it('lets owners, contributors and admins edit', async () => {
    await assertSucceeds(updateDoc(doc(bob(), 'goals', 'O'), { title: 'Renamed' }));
    await assertSucceeds(updateDoc(doc(carol(), 'goals', 'O'), { tags: ['dora'] }));
    await assertSucceeds(updateDoc(doc(admin(), 'goals', 'O'), { ownerIds: ['dave'] }));
  });

  it('requires a single owner, and accepts multiple teams', async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { ownerIds: ['bob', 'dave'] }));
    await assertSucceeds(
      updateDoc(doc(bob(), 'goals', 'O'), { ownerIds: ['dave'], teams: ['dev', 'vis'] }),
    );
    await assertSucceeds(updateDoc(doc(dave(), 'goals', 'O'), { title: 'Reassigned' }));
    await assertFails(
      setDoc(doc(dave(), 'goals', 'Knew'), objectiveChild({ ownerIds: ['dave', 'bob'] })),
    );
    await assertSucceeds(
      setDoc(doc(dave(), 'goals', 'Knew'), objectiveChild({ ownerIds: ['dave'] })),
    );
  });

  it('lets any member edit; outsiders never', async () => {
    await assertSucceeds(updateDoc(doc(dave(), 'goals', 'O'), { title: 'Shared' }));
    await assertFails(updateDoc(doc(anon(), 'goals', 'O'), { title: 'Mine now' }));
  });

  it('never lets clients write server fields', async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { status: 'done' }));
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { rolledUpStatus: 'off_track' }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'K'), { progress: 100 }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { lastUpdateAt: Timestamp.now() }));
  });

  it('keeps kind, slug and cycle fixed', async () => {
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { kind: 'pillar' }));
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { slug: 'other' }));
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { cycle: '2028' }));
  });

  it('keeps edits valid', async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { title: '' }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'K'), { metric: { ...metric, unit: '' } }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { ownerIds: ['bob', 'nobody'] }));
  });

  it('lets members delete only goals with nothing below and no updates', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      await updateDoc(doc(db, 'goals', 'K'), { childCount: 1 });
      await updateDoc(doc(db, 'goals', 'O2'), { lastUpdateAt: Timestamp.now() });
    });
    await assertFails(deleteDoc(doc(anon(), 'goals', 'I'))); // not a member
    await assertFails(deleteDoc(doc(dave(), 'goals', 'K'))); // has a child
    await assertFails(deleteDoc(doc(dave(), 'goals', 'O2'))); // has had an update
    await assertSucceeds(deleteDoc(doc(dave(), 'goals', 'I')));
  });

  it("doesn't let clients set childCount", async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'K'), { childCount: 5 }));
  });
});

describe('move (GOAL-8)', () => {
  it('lets editors move a key result or action under another goal they edit', async () => {
    await assertSucceeds(
      updateDoc(doc(bob(), 'goals', 'I'), { parentId: 'K', ancestorIds: ['P', 'O', 'K'] }),
    );
  });

  it('lets any member move items under any valid parent', async () => {
    const toO2 = { parentId: 'O2', ancestorIds: ['P', 'O2'] };
    await assertSucceeds(updateDoc(doc(bob(), 'goals', 'I'), toO2));
  });

  it('moves objectives between pillars, but never pillars', async () => {
    const toP2 = { parentId: 'P2', ancestorIds: ['P2'] };
    await assertSucceeds(updateDoc(doc(bob(), 'goals', 'O'), toP2));
    await assertFails(updateDoc(doc(bob(), 'goals', 'P'), { parentId: 'P2', ancestorIds: ['P2'] }));
  });

  it('enforces parent kinds and correct ancestors', async () => {
    await assertFails(updateDoc(doc(admin(), 'goals', 'K'), { parentId: 'P', ancestorIds: ['P'] }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'I'), { parentId: 'K', ancestorIds: ['K'] }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'I'), { ancestorIds: ['P'] }));
  });
});

describe('updates (UPD-1, UPD-4)', () => {
  const post = (db: Firestore, goalId: string, data: Record<string, unknown>) =>
    setDoc(doc(collection(db, 'goals', goalId, 'updates')), data);

  it('lets owners, contributors and admins post updates', async () => {
    await assertSucceeds(post(bob(), 'O', update()));
    await assertSucceeds(post(carol(), 'O', update({ authorId: 'carol' })));
    await assertSucceeds(post(admin(), 'O', update({ authorId: 'alice' })));
  });

  it('lets any member post, but not outsiders', async () => {
    await assertSucceeds(post(dave(), 'O', update({ authorId: 'dave' })));
    await assertFails(post(anon(), 'O', update({ authorId: 'eve' })));
  });

  it('accepts a metric value only on key results', async () => {
    await assertSucceeds(post(bob(), 'K', update({ value: 12.5 })));
    await assertFails(post(bob(), 'O', update({ value: 12.5 })));
    await assertFails(post(bob(), 'K', update({ value: '12' })));
  });

  it('validates status, summary, author, time and keys', async () => {
    await assertSucceeds(post(bob(), 'O', update({ status: 'blocked' })));
    await assertFails(post(bob(), 'O', update({ status: 'sideways' })));
    await assertFails(post(bob(), 'O', update({ summary: '' })));
    await assertFails(post(bob(), 'O', update({ summary: 'x'.repeat(501) })));
    await assertFails(post(bob(), 'O', update({ risks: 'x'.repeat(2001) })));
    await assertFails(post(bob(), 'O', update({ authorId: 'carol' })));
    await assertFails(post(bob(), 'O', update({ createdAt: Timestamp.fromMillis(0) })));
    await assertFails(post(bob(), 'O', update({ mood: 'great' })));
    const { learnings: _l, ...missing } = update();
    await assertFails(post(bob(), 'O', missing));
  });

  it('lets the author fix the wording for 24 hours, nothing else', async () => {
    const u1 = doc(bob(), 'goals', 'O', 'updates', 'U1');
    await assertSucceeds(updateDoc(u1, { summary: 'Pipeline flaky; fix in review.' }));
    await assertFails(updateDoc(u1, { status: 'done' }));
    await assertFails(updateDoc(u1, { summary: '' }));
    await assertFails(updateDoc(doc(carol(), 'goals', 'O', 'updates', 'U1'), { summary: 'Mine' }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O', 'updates', 'Uold'), { summary: 'Late' }));
  });

  it('never deletes updates, and members can read them', async () => {
    await assertFails(deleteDoc(doc(bob(), 'goals', 'O', 'updates', 'U1')));
    await assertSucceeds(getDoc(doc(dave(), 'goals', 'O', 'updates', 'U1')));
    await assertFails(getDoc(doc(anon(), 'goals', 'O', 'updates', 'U1')));
  });
});

describe('comments (UPD-7)', () => {
  const add = (db: Firestore, data: Record<string, unknown>) =>
    setDoc(doc(collection(db, 'goals', 'O', 'comments')), data);

  it('lets any member comment on an existing update', async () => {
    await assertSucceeds(add(dave(), comment()));
    await assertSucceeds(getDoc(doc(dave(), 'goals', 'O', 'comments', 'C1')));
  });

  it('rejects outsiders, missing updates, bad bodies and spoofed authors', async () => {
    await assertFails(add(anon(), comment({ authorId: 'eve' })));
    await assertFails(add(dave(), comment({ updateId: 'nope' })));
    await assertFails(add(dave(), comment({ body: '' })));
    await assertFails(add(dave(), comment({ body: 'x'.repeat(1001) })));
    await assertFails(add(dave(), comment({ authorId: 'bob' })));
    await assertFails(add(dave(), comment({ createdAt: Timestamp.fromMillis(0) })));
    await assertFails(getDoc(doc(anon(), 'goals', 'O', 'comments', 'C1')));
  });

  it('lets authors withdraw a comment within 24 hours; no edits', async () => {
    await assertFails(updateDoc(doc(dave(), 'goals', 'O', 'comments', 'C1'), { body: 'Edited' }));
    await assertFails(deleteDoc(doc(bob(), 'goals', 'O', 'comments', 'C1')));
    await assertFails(deleteDoc(doc(dave(), 'goals', 'O', 'comments', 'Cold')));
    await assertSucceeds(deleteDoc(doc(dave(), 'goals', 'O', 'comments', 'C1')));
  });
});

describe('actions, tasks and roadmaps (STR-1, GOAL-5, ROAD-2)', () => {
  const action = (over: Record<string, unknown> = {}) =>
    newGoal({
      kind: 'action',
      discipline: null,
      parentId: 'K',
      ancestorIds: ['P', 'O', 'K'],
      cadence: 'due',
      due: '2027-Q2',
      tasks: [{ title: 'Complete the action', due: null, done: false }],
      ...over,
    });

  it('lets members add actions, under a key result or an objective', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'A1'), action()));
    await assertSucceeds(
      setDoc(doc(carol(), 'goals', 'A2'), action({ parentId: 'O', ancestorIds: ['P', 'O'] })),
    );
    await assertSucceeds(setDoc(doc(dave(), 'goals', 'A3'), action()));
    await assertFails(setDoc(doc(anon(), 'goals', 'A4'), action()));
  });

  it('keeps actions out of pillars and key results out of key results', async () => {
    await assertFails(
      setDoc(doc(admin(), 'goals', 'A4'), action({ parentId: 'P', ancestorIds: ['P'] })),
    );
    await assertFails(
      setDoc(
        doc(admin(), 'goals', 'K9'),
        objectiveChild({ parentId: 'K', ancestorIds: ['P', 'O', 'K'] }),
      ),
    );
  });

  it('lets members tick tasks, capped at 30', async () => {
    const task = { title: 'Upgrade dependencies', due: '2027-01', done: true };
    await assertSucceeds(updateDoc(doc(carol(), 'goals', 'O'), { tasks: [task] }));
    await assertSucceeds(updateDoc(doc(dave(), 'goals', 'O'), { tasks: [task] }));
    await assertFails(updateDoc(doc(anon(), 'goals', 'O'), { tasks: [task] }));
    await assertFails(
      updateDoc(doc(bob(), 'goals', 'O'), { tasks: Array.from({ length: 31 }, () => task) }),
    );
  });

  it('puts a goal on one roadmap that exists', async () => {
    await assertSucceeds(updateDoc(doc(bob(), 'goals', 'O'), { roadmapId: 'RM' }));
    await assertSucceeds(updateDoc(doc(bob(), 'goals', 'O'), { roadmapId: null }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { roadmapId: 'nope' }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { roadmapId: ['RM'] }));
  });
});

describe('years and due dates (STR-3, GOAL-2)', () => {
  it('takes a due date in any year: a year, a quarter or a day', async () => {
    for (const due of ['2028', '2027-Q3', '2026-Q4', '2027-05-14', '2030-12-31', null]) {
      await assertSucceeds(updateDoc(doc(bob(), 'goals', 'O'), { due }));
    }
  });

  it('turns away anything else as a due date', async () => {
    for (const due of ['next', 'Q2', '2027-Q5', '2027-13-01', '2027-02-32', '27-Q1', 2028, '']) {
      await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { due }));
    }
  });

  it('no longer accepts the old relative quarter field', async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { targetQuarter: 'Q2' }));
  });

  it('needs a four-digit year for goals and roadmaps', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'Py1'), newGoal({ cycle: '2026' })));
    await assertFails(setDoc(doc(bob(), 'goals', 'Py2'), newGoal({ cycle: 'next' })));
    await assertFails(setDoc(doc(bob(), 'goals', 'Py3'), newGoal({ cycle: '27' })));
    await assertSucceeds(setDoc(doc(carol(), 'roadmaps', 'RMy1'), roadmap({ cycle: '2028' })));
    await assertFails(setDoc(doc(carol(), 'roadmaps', 'RMy2'), roadmap({ cycle: 'all' })));
  });
});

describe('disciplines and related items (STR-2, STR-5)', () => {
  it('needs pillars to name a discipline that exists, and nothing else to name one', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'Pd1'), newGoal()));
    await assertFails(setDoc(doc(bob(), 'goals', 'Pd2'), newGoal({ discipline: 'nope' })));
    await assertFails(setDoc(doc(bob(), 'goals', 'Pd3'), newGoal({ discipline: null })));
    await assertFails(setDoc(doc(bob(), 'goals', 'Kd1'), objectiveChild({ discipline: 'dev' })));
  });

  it('lets members move a pillar to another discipline', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      await setDoc(doc(db, 'disciplines', 'vis'), {
        name: 'Visualisation',
        short: 'VIS',
        order: 3,
      });
    });
    await assertSucceeds(updateDoc(doc(dave(), 'goals', 'P'), { discipline: 'vis' }));
  });

  it('lets members add and rename disciplines, never delete; outsiders nothing', async () => {
    const ux = { name: 'User experience', short: 'UX', order: 2 };
    await assertSucceeds(setDoc(doc(dave(), 'disciplines', 'ux'), ux));
    await assertSucceeds(updateDoc(doc(dave(), 'disciplines', 'ux'), { name: 'UX and UI' }));
    await assertFails(setDoc(doc(dave(), 'disciplines', 'm'), { ...ux, short: 'TOOLONG' }));
    await assertFails(setDoc(doc(dave(), 'disciplines', 'n'), { ...ux, extra: true }));
    await assertFails(deleteDoc(doc(dave(), 'disciplines', 'dev')));
    await assertFails(setDoc(doc(anon(), 'disciplines', 'x'), ux));
    await assertFails(getDoc(doc(anon(), 'disciplines', 'dev')));
  });

  it('keeps up to 20 related items', async () => {
    await assertSucceeds(updateDoc(doc(dave(), 'goals', 'K'), { relatedIds: ['I', 'O2'] }));
    await assertFails(
      updateDoc(doc(dave(), 'goals', 'K'), {
        relatedIds: Array.from({ length: 21 }, (_, i) => `g${i}`),
      }),
    );
    await assertFails(updateDoc(doc(dave(), 'goals', 'K'), { relatedIds: 'I' }));
  });
});

describe('roadmaps (ROAD-1)', () => {
  it('lets members read and outsiders not', async () => {
    await assertSucceeds(getDoc(doc(dave(), 'roadmaps', 'RM')));
    await assertFails(getDoc(doc(anon(), 'roadmaps', 'RM')));
  });

  it('lets any member create, with valid fields and owners', async () => {
    await assertSucceeds(setDoc(doc(carol(), 'roadmaps', 'RM2'), roadmap({ slug: 'two' })));
    await assertFails(setDoc(doc(anon(), 'roadmaps', 'RM3'), roadmap({ slug: 'three' })));
    await assertFails(setDoc(doc(admin(), 'roadmaps', 'RM4'), roadmap({ ownerIds: [] })));
    await assertFails(
      setDoc(doc(admin(), 'roadmaps', 'RM4b'), roadmap({ ownerIds: ['bob', 'dave'] })),
    );
    await assertFails(setDoc(doc(admin(), 'roadmaps', 'RM5'), roadmap({ title: '' })));
    await assertFails(setDoc(doc(admin(), 'roadmaps', 'RM6'), roadmap({ discipline: 'nope' })));
  });

  it('lets any member edit, but not slug or cycle; never delete', async () => {
    await assertSucceeds(updateDoc(doc(carol(), 'roadmaps', 'RM'), { description: 'x' }));
    await assertSucceeds(updateDoc(doc(admin(), 'roadmaps', 'RM'), { title: 'Renamed' }));
    await assertSucceeds(updateDoc(doc(dave(), 'roadmaps', 'RM'), { description: 'y' }));
    await assertFails(updateDoc(doc(anon(), 'roadmaps', 'RM'), { description: 'z' }));
    await assertFails(updateDoc(doc(carol(), 'roadmaps', 'RM'), { stages: [] }));
    await assertFails(updateDoc(doc(carol(), 'roadmaps', 'RM'), { slug: 'other' }));
    await assertFails(deleteDoc(doc(admin(), 'roadmaps', 'RM')));
  });
});
