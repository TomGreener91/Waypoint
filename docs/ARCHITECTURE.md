# Architecture: Waypoint

## Overview

```text
Vue 3 SPA (Firebase Hosting)
  │  Firebase JS SDK (Auth + Firestore, realtime listeners)
  ▼
Firestore ──triggers──▶ Cloud Functions (v2, Node 22, europe-west2)
  ▲                       ├─ onUpdateCreated  → apply update to goal
  │                       ├─ onGoalWritten    → status/progress roll-up
  │                       ├─ remindersDaily   → overdue update emails
  │                       └─ digestWeekly     → follower digest emails
  └── mail/{id} ◀── written by Functions, sent by the Trigger Email extension
```

| Concern      | Choice                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------- |
| Frontend     | Team template: Vue 3, TS strict, Vite, Pinia, vue-router, Tailwind 4                      |
| Auth         | Firebase Auth, Google provider, domain check in Security Rules                            |
| Data         | Cloud Firestore (region `europe-west2`, London)                                           |
| Server logic | Cloud Functions v2 (TypeScript), Firestore triggers and `onSchedule`                      |
| Email        | Firebase **Trigger Email** extension (SMTP or provider)                                   |
| Hosting/CI   | Firebase Hosting via the template's `deploy-firebase` action (PR previews, staging, live) |
| Tests        | Vitest + `@firebase/rules-unit-testing` against the emulator                              |

## Data model

One `goals` collection holds every node of the tree, so a whole cycle loads in **one query** (`where('cycle','==','2027')`) and the tree is built client-side.

```ts
// src/types/goal.ts (functions/src/types.ts mirrors this; keep in sync)
export type GoalKind = 'pillar' | 'objective' | 'key_result' | 'initiative';
export type Team = 'dev' | 'ux' | 'both';
export type Status = 'on_track' | 'at_risk' | 'off_track' | 'done' | 'paused' | 'cancelled';
export type Cadence = 'weekly' | 'fortnightly' | 'monthly' | 'quarterly';

export interface Metric {
  unit: string; // '%', 'ms', 'count', 'score'
  direction: 'increase' | 'decrease';
  baseline: number;
  target: number;
  current: number;
}

export interface GoalLink {
  type: 'jira' | 'github' | 'doc' | 'other';
  url: string;
  label: string;
}

export interface Goal {
  id: string;
  slug: string; // stable key for seeding/export
  cycle: string; // '2027'
  kind: GoalKind;
  parentId: string | null;
  ancestorIds: string[]; // root → parent; for subtree queries
  title: string;
  description: string;
  ownerId: string;
  contributorIds: string[];
  team: Team;
  targetQuarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' | null;
  tags: string[];
  links: GoalLink[];
  cadence: Cadence;
  metric: Metric | null; // required for key_result
  // ── server-written only ──
  status: Status; // set by updates after create
  rolledUpStatus: Status;
  progress: number | null; // 0–100
  lastUpdateAt: Timestamp | null;
  nextUpdateDue: Timestamp | null; // set by onGoalWritten on create
  reminderSentAt: Timestamp | null;
  createdAt: Timestamp;
}
```

```text
users/{uid}                       name, email, photoURL, team, notify: { digest, reminders }
goals/{goalId}                    Goal
goals/{goalId}/updates/{id}       authorId, status, value?, summary, risks, decisions, learnings, createdAt
goals/{goalId}/comments/{id}      updateId, authorId, body, createdAt   (COM-1; one listener per goal page)
goals/{goalId}/followers/{uid}    uid, createdAt
mail/{id}                         Trigger Email extension queue (Functions only)
```

### Indexes

- `goals`: `cycle ASC, nextUpdateDue ASC` (reminders)
- `updates` collection group: `createdAt DESC` (digest)
- `followers` collection group: `uid ASC` (digest per user)

## Server logic

### `onUpdateCreated`: `goals/{goalId}/updates/{updateId}`

In a transaction:

1. Skip if the goal already has a newer `lastUpdateAt` (triggers can arrive out of order)
2. `goal.status = update.status`
3. If `update.value` is set: `goal.metric.current = update.value`
4. `lastUpdateAt = update.createdAt`, `nextUpdateDue = createdAt + cadence`, `reminderSentAt = null`

### `onGoalWritten`: `goals/{goalId}` (`functions/src/goals.ts`)

On every write, `recompute(goal)` in a transaction (goal + one query for its children):

1. `rolledUpStatus = worst(own status, active children's rolledUpStatus)`, or the own status if that is `done`/`paused`/`cancelled`; `progress` = metric progress (KR), mean of KRs (objective) or of objectives (pillar), ignoring cancelled children.
2. Fill `nextUpdateDue` (from `lastUpdateAt ?? createdAt` + cadence) when it's missing or the cadence changed.
3. Write only if something changed: this is the loop guard.

When `status`, `rolledUpStatus`, `progress` or `parentId` changed (or the goal is new), also recompute the parent (and the old parent after a move). The parent's write re-triggers the function for the parent, so changes ripple up to the root. After a move, the function rewrites the descendants' `ancestorIds` (GOAL-7).

Severity: `off_track (3) > at_risk (2) > on_track (1)`. `done`, `paused` and `cancelled` children are ignored. Due dates use `functions/src/cadence.ts` (calendar months for monthly/quarterly).

Goals that existed before the Functions were running get their derived fields on their next write; re-running `npm run seed` backfills the seeded ones.

```ts
// functions/src/rollup.ts (pure, unit-tested)
export const worst = (s: Status[]): Status => /* max severity, default on_track */;
export const metricProgress = (m: Metric): number =>
  clamp(0, 100, ((m.current - m.baseline) / (m.target - m.baseline)) * 100);
// Works for 'decrease' too: baseline 900ms → target 300ms gives a negative denominator.
// Guard target === baseline: return current reaches target ? 100 : 0.
```

### Scheduled jobs (timeZone `Europe/London`)

| Job              | Schedule    | Logic                                                                                                                                                                                                |
| ---------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `remindersDaily` | `0 8 * * *` | Goals with `nextUpdateDue <= now`, status not in done/paused/cancelled, and `reminderSentAt` null or older than 3 days → write `mail` doc to the owner (if `notify.reminders`), set `reminderSentAt` |
| `digestWeekly`   | `0 8 * * 1` | Collection-group query of updates in the last 7 days, grouped by goal → for each follower with `notify.digest`, one email summarising their followed goals. Skip empty digests                       |

### Scripts (`scripts/`, run with `tsx` and `firebase-admin`)

| Script                 | Purpose                                                              |
| ---------------------- | -------------------------------------------------------------------- |
| `seed.ts <file.yaml>`  | Upsert a cycle from YAML, keyed by `slug`, resolving owners by email |
| `export.ts <cycle>`    | Write the cycle back out to YAML (round-trips with seed)             |
| `set-admin.ts <email>` | Set the `admin: true` custom claim                                   |

## Security rules (draft)

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function member() {
      return request.auth != null
        && request.auth.token.email_verified
        && request.auth.token.email.matches('.*@COMPANY[.]com$');   // TODO domain
    }
    function admin() { return member() && request.auth.token.admin == true; }
    function goal(id) { return get(/databases/$(db)/documents/goals/$(id)).data; }
    function editor(g) { return admin() || request.auth.uid == g.ownerId || request.auth.uid in g.contributorIds; }
    function serverKeys() {
      return ['status','rolledUpStatus','progress','lastUpdateAt','nextUpdateDue','reminderSentAt','createdAt'];
    }

    match /users/{uid} {
      allow read: if member();
      allow write: if member() && request.auth.uid == uid;
    }

    match /goals/{goalId} {
      allow read: if member();
      allow create: if admin()
        || (request.resource.data.kind in ['key_result','initiative']
            && editor(goal(request.resource.data.parentId)));
      // Server fields are written by Functions (Admin SDK bypasses rules).
      // TODO validCreate(): status == rolledUpStatus == 'on_track', createdAt == request.time,
      // other server keys null, kind/parent combo valid (GOAL-1).
      allow update: if editor(resource.data)
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(serverKeys());
      allow delete: if false;                                  // cancel, never delete

      match /updates/{updateId} {
        allow read: if member();
        allow create: if editor(goal(goalId))
          && request.resource.data.authorId == request.auth.uid
          && request.resource.data.createdAt == request.time;
        allow update: if request.auth.uid == resource.data.authorId
          && request.time < resource.data.createdAt + duration.value(24, 'h')
          && request.resource.data.diff(resource.data).affectedKeys()
               .hasOnly(['summary','risks','decisions','learnings']);
        allow delete: if false;
      }

      match /followers/{uid} {
        allow read: if member();
        allow write: if member() && request.auth.uid == uid;
      }
    }
    // mail/*: no client access (default deny)
  }
}
```

Every rule above gets a test in `tests/rules.test.ts`.

## Frontend structure

Follows the template conventions in `gemini.md` (setup stores, `*.service.ts`, logger, no `console.log`).

```text
src/
  services/
    firebase.ts              init app/auth/db; connectEmulators() when import.meta.env.DEV
    goals.service.ts         cycle listener, create/edit, follow/unfollow
    updates.service.ts       post update, timeline listener
  stores/
    auth.store.ts            user, claims, profile, signIn/signOut
    goals.store.ts           flat goals for cycle, filters (synced to route query)
  composables/
    useGoalTree.ts           flat list → tree, filtered
  types/goal.ts
  views/
    LoginView.vue  TreeView.vue  GoalView.vue  AttentionView.vue  MyGoalsView.vue  ProfileView.vue
  components/goal/
    GoalNode.vue  StatusChip.vue  ProgressBar.vue  GoalForm.vue
    UpdateForm.vue  UpdateTimeline.vue  MetricSparkline.vue
functions/src/
  index.ts  admin.ts  rollup.ts  cadence.ts  updates.ts  goals.ts  notifications.ts  email.ts  types.ts
scripts/   seed.ts  export.ts  set-admin.ts
seed/      strategy-2027.yaml
tests/     rules.test.ts  rollup.test.ts
firebase.json  firestore.rules  firestore.indexes.json  .firebaserc
```

Router guard: every route except `/login` requires a signed-in user; `/admin/*` (later) requires the admin claim.

### CSP (template `vite.config.ts`)

The template's CSP blocks Firebase. Add:

```ts
'script-src':  ["'self'", 'https://apis.google.com'],
'connect-src': ["'self'", 'https://*.googleapis.com', 'https://securetoken.googleapis.com',
                'https://identitytoolkit.googleapis.com', 'https://firestore.googleapis.com'],
'frame-src':   ['https://<project-id>.firebaseapp.com', 'https://accounts.google.com'],
'img-src':     ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com'],   // Google avatars
```

## Decisions (ADR-lite)

| #   | Decision                                   | Why                                                     | Revisit if                                                   |
| --- | ------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------ |
| 1   | One `goals` collection with `kind`         | One query per cycle, one generic tree component         | More than ~2,000 goals per cycle                             |
| 2   | Status changes only via updates            | Every status change carries a reason; history for free  | Users find it too heavy for trivial changes                  |
| 3   | Roll-ups computed in Functions             | Clients can't fake them; trivial cost at this scale     | Trigger latency becomes noticeable                           |
| 4   | Followers as a subcollection               | Rules become one line                                   | Need "followed by me" in the tree view (add `followerIds[]`) |
| 5   | Trigger Email extension                    | No email-sending code to maintain                       | Need templated/branded emails (use a provider SDK)           |
| 6   | No chart, Markdown or UI-kit libs in MVP   | Inline-SVG sparkline and plain text are enough          | Descriptions need rich formatting                            |
| 7   | Types duplicated between app and functions | Avoids a shared package and build tooling for ~40 lines | Shared logic grows beyond types                              |

## Environments and deploy

| Env     | Source                                     | Firebase                                                |
| ------- | ------------------------------------------ | ------------------------------------------------------- |
| Local   | `npm run dev` + `firebase emulators:start` | Emulators (auth, firestore, functions) with seeded data |
| Preview | PR                                         | Hosting preview channel (template CI)                   |
| Staging | `dev` branch                               | `staging` channel                                       |
| Live    | `main`                                     | `live` channel                                          |

The template CI only deploys **Hosting**. Rules, indexes and Functions deploy with `firebase deploy --only firestore,functions`: run it manually at first, then add a CI step (see BACKLOG M3).

Required secrets (from the template): `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_PROJECT_ID`.
