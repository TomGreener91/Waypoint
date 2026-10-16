import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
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

const metric = { unit: '%', direction: 'decrease', baseline: 18, target: 8, current: 18 };

/** A valid new-goal payload (pillar by default) as the client sends it. */
const newGoal = (over: Record<string, unknown> = {}) => ({
  slug: 'new-goal',
  cycle: '2027',
  kind: 'pillar',
  parentId: null,
  ancestorIds: [],
  title: 'New goal',
  description: '',
  ownerId: 'bob',
  contributorIds: [],
  team: 'dev',
  targetQuarter: null,
  tags: [],
  links: [],
  cadence: 'quarterly',
  metric: null,
  status: 'on_track',
  rolledUpStatus: 'on_track',
  progress: null,
  lastUpdateAt: null,
  nextUpdateDue: null,
  reminderSentAt: null,
  createdAt: serverTimestamp(),
  ...over,
});

const objectiveChild = (over: Record<string, unknown> = {}) =>
  newGoal({
    kind: 'key_result',
    parentId: 'O',
    ancestorIds: ['P', 'O'],
    cadence: 'fortnightly',
    metric,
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
        team: null,
      });
    }
    const server = {
      status: 'on_track',
      rolledUpStatus: 'on_track',
      progress: null,
      lastUpdateAt: null,
      nextUpdateDue: null,
      reminderSentAt: null,
      createdAt: Timestamp.now(),
    };
    await setDoc(doc(db, 'goals', 'P'), {
      ...newGoal({ slug: 'p', ownerId: 'alice' }),
      ...server,
    });
    await setDoc(doc(db, 'goals', 'O'), {
      ...newGoal({
        slug: 'o',
        kind: 'objective',
        parentId: 'P',
        ancestorIds: ['P'],
        cadence: 'monthly',
        contributorIds: ['carol'],
      }),
      ...server,
    });
    await setDoc(doc(db, 'goals', 'K'), { ...objectiveChild({ slug: 'k' }), ...server });
    await setDoc(doc(db, 'mail', 'm1'), { to: 'bob@company.com' });
  });
});

afterAll(async () => {
  await env.cleanup();
});

describe('access (AUTH-2)', () => {
  it('lets members read goals and users', async () => {
    await assertSucceeds(getDoc(doc(dave(), 'goals', 'P')));
    await assertSucceeds(getDoc(doc(dave(), 'users', 'bob')));
  });

  it('denies signed-out users, other domains and unverified emails', async () => {
    await assertFails(getDoc(doc(anon(), 'goals', 'P')));
    await assertFails(getDoc(doc(eve(), 'goals', 'P')));
    await assertFails(getDoc(doc(eve(), 'users', 'bob')));
    await assertFails(getDoc(doc(as('frank', { verified: false }), 'goals', 'P')));
  });

  it('gives clients no access to mail', async () => {
    await assertFails(getDoc(doc(admin(), 'mail', 'm1')));
    await assertFails(setDoc(doc(admin(), 'mail', 'm2'), { to: 'x' }));
  });
});

describe('users (AUTH-3)', () => {
  const profile = { name: 'Frank', email: 'frank@company.com', photoURL: null, team: null };

  it('creates your own profile on first sign-in', async () => {
    await assertSucceeds(setDoc(doc(as('frank'), 'users', 'frank'), profile));
  });

  it("rejects someone else's profile, a mismatched email, extra keys or a preset team", async () => {
    await assertFails(setDoc(doc(as('frank'), 'users', 'gina'), profile));
    await assertFails(
      setDoc(doc(as('frank'), 'users', 'frank'), { ...profile, email: 'boss@company.com' }),
    );
    await assertFails(setDoc(doc(as('frank'), 'users', 'frank'), { ...profile, admin: true }));
    await assertFails(setDoc(doc(as('frank'), 'users', 'frank'), { ...profile, team: 'dev' }));
    await assertFails(setDoc(doc(eve(), 'users', 'eve'), { ...profile, email: 'eve@gmail.com' }));
  });

  it('lets you set your team, and nothing else', async () => {
    await assertSucceeds(updateDoc(doc(bob(), 'users', 'bob'), { team: 'ux' }));
    await assertFails(updateDoc(doc(bob(), 'users', 'bob'), { team: 'design' }));
    await assertFails(updateDoc(doc(bob(), 'users', 'bob'), { email: 'x@company.com' }));
    await assertFails(updateDoc(doc(bob(), 'users', 'carol'), { team: 'ux' }));
    await assertFails(deleteDoc(doc(bob(), 'users', 'bob')));
  });
});

describe('goal create (GOAL-1, GOAL-2, GOAL-5)', () => {
  it('lets admins create pillars and objectives', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'goals', 'P2'), newGoal()));
    await assertSucceeds(
      setDoc(
        doc(admin(), 'goals', 'O2'),
        newGoal({ kind: 'objective', parentId: 'P', ancestorIds: ['P'], cadence: 'monthly' }),
      ),
    );
  });

  it('stops members creating pillars or objectives', async () => {
    await assertFails(setDoc(doc(bob(), 'goals', 'P2'), newGoal()));
    await assertFails(
      setDoc(
        doc(bob(), 'goals', 'O2'),
        newGoal({ kind: 'objective', parentId: 'P', ancestorIds: ['P'] }),
      ),
    );
  });

  it('lets owners and contributors add KRs and initiatives under their goals', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'goals', 'K2'), objectiveChild()));
    await assertSucceeds(
      setDoc(doc(carol(), 'goals', 'I1'), objectiveChild({ kind: 'initiative', metric: null })),
    );
    await assertSucceeds(
      setDoc(
        doc(bob(), 'goals', 'I2'),
        objectiveChild({
          kind: 'initiative',
          parentId: 'K',
          ancestorIds: ['P', 'O', 'K'],
          metric: null,
        }),
      ),
    );
  });

  it("stops members adding children under goals they don't edit", async () => {
    await assertFails(setDoc(doc(dave(), 'goals', 'K2'), objectiveChild()));
  });

  it('enforces allowed parent kinds and ancestors', async () => {
    // key result under a pillar
    await assertFails(
      setDoc(doc(admin(), 'goals', 'K2'), objectiveChild({ parentId: 'P', ancestorIds: ['P'] })),
    );
    // objective under an objective
    await assertFails(
      setDoc(
        doc(admin(), 'goals', 'O2'),
        newGoal({ kind: 'objective', parentId: 'O', ancestorIds: ['P', 'O'] }),
      ),
    );
    // pillar with a parent, wrong ancestors, missing parent, other cycle
    await assertFails(
      setDoc(doc(admin(), 'goals', 'P2'), newGoal({ parentId: 'P', ancestorIds: ['P'] })),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'K2'), objectiveChild({ ancestorIds: ['O'] })));
    await assertFails(
      setDoc(doc(admin(), 'goals', 'K2'), objectiveChild({ parentId: 'X', ancestorIds: ['X'] })),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'K2'), objectiveChild({ cycle: '2028' })));
  });

  it('requires a full metric on key results and none elsewhere', async () => {
    await assertFails(setDoc(doc(bob(), 'goals', 'K2'), objectiveChild({ metric: null })));
    await assertFails(
      setDoc(doc(bob(), 'goals', 'K2'), objectiveChild({ metric: { ...metric, target: '8' } })),
    );
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ metric })));
  });

  it('requires valid fields and an existing owner', async () => {
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ title: '' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ team: 'design' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ ownerId: 'nobody' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ extra: true })));
    const { tags: _tags, ...missingTags } = newGoal();
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), missingTags));
  });

  it('forces server fields to their defaults', async () => {
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ status: 'at_risk' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ rolledUpStatus: 'done' })));
    await assertFails(setDoc(doc(admin(), 'goals', 'P2'), newGoal({ progress: 50 })));
    await assertFails(
      setDoc(doc(admin(), 'goals', 'P2'), newGoal({ nextUpdateDue: Timestamp.now() })),
    );
    await assertFails(
      setDoc(doc(admin(), 'goals', 'P2'), newGoal({ createdAt: Timestamp.fromMillis(0) })),
    );
  });

  it('denies goal creation outside the domain', async () => {
    await assertFails(setDoc(doc(eve(), 'goals', 'P2'), newGoal()));
  });
});

describe('goal update and delete (GOAL-4, ROLL-3)', () => {
  it('lets owners, contributors and admins edit', async () => {
    await assertSucceeds(updateDoc(doc(bob(), 'goals', 'O'), { title: 'Renamed' }));
    await assertSucceeds(updateDoc(doc(carol(), 'goals', 'O'), { tags: ['dora'] }));
    await assertSucceeds(updateDoc(doc(admin(), 'goals', 'O'), { ownerId: 'dave' }));
  });

  it('stops other members editing', async () => {
    await assertFails(updateDoc(doc(dave(), 'goals', 'O'), { title: 'Mine now' }));
  });

  it('never lets clients write server fields', async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { status: 'done' }));
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { rolledUpStatus: 'off_track' }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'K'), { progress: 100 }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { lastUpdateAt: Timestamp.now() }));
  });

  it('keeps kind, parent and cycle fixed', async () => {
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { kind: 'pillar' }));
    await assertFails(updateDoc(doc(admin(), 'goals', 'K'), { parentId: 'P' }));
    await assertFails(updateDoc(doc(admin(), 'goals', 'O'), { cycle: '2028' }));
  });

  it('keeps edits valid', async () => {
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { title: '' }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'K'), { metric: null }));
    await assertFails(updateDoc(doc(bob(), 'goals', 'O'), { ownerId: 'nobody' }));
  });

  it('never deletes goals', async () => {
    await assertFails(deleteDoc(doc(admin(), 'goals', 'K')));
  });
});
