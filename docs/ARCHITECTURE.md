# Architecture: Waypoint

## Overview

```text
Vue 3 SPA (Firebase Hosting)
  │  Firebase JS SDK (Auth + Firestore, realtime listeners)
  ▼
Firestore ──triggers──▶ Cloud Functions (v2, Node 22, europe-west2)
                          ├─ onUpdateCreated  → apply update to goal
                          └─ onGoalWritten    → status/progress roll-up
```

No notifications or email: Waypoint is the source of truth, and overdue updates show in the Attention and My goals views.

| Concern      | Choice                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------- |
| Frontend     | Team template: Vue 3, TS strict, Vite, Pinia, vue-router, Tailwind 4                      |
| Auth         | Firebase Auth, Google provider, domain check in Security Rules                            |
| Data         | Cloud Firestore (region `europe-west2`, London)                                           |
| Server logic | Cloud Functions v2 (TypeScript), Firestore triggers                                       |
| Hosting/CI   | Firebase Hosting via the template's `deploy-firebase` action (PR previews, staging, live) |
| Tests        | Vitest + `@firebase/rules-unit-testing` against the emulator                              |

## Data model

One `goals` collection holds every node of the tree. A cycle is a year (STR-3): the year being viewed loads in **one query** (NFR-2) together with the years either side (`where('cycle','in',['2026','2027','2028'])`), and each year's tree is built and numbered client-side. The neighbours are there so links across years (STR-5), roadmaps and goal pages see last and next year without more reads; opening an item from further away reads its `cycle` once and moves the window.

### The hierarchy

The levels are defined once, in `src/utils/hierarchy.ts` (`LEVELS`), and everything else (forms, labels, child kinds, the seed checks, sorting) derives from that config. `firestore.rules` mirrors the parents and types in `parentKindOk` and `typeOk`.

| Level      | Sits under            | Type                                                                                  | Criteria label       | Extras                                      |
| ---------- | --------------------- | ------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------- |
| Pillar     | (top)                 |                                                                                       | Outcome by December  |                                             |
| Objective  | pillar                |                                                                                       | Success criteria     |                                             |
| Key result | objective             | `project`, `quick_wins`, `research`, `measure`, `practice`                            | What done looks like | optional metric; effort (project, research) |
| Action     | key result, objective | optional: `deliverable`, `quick_win`, `strategic`, `decision`, `prototype`, `session` | Expected output      | task checklist (up to 30)                   |

Types change behaviour, not just the label: `project` and `research` carry effort and default to fortnightly updates and the "Projects and research" group on Attention; `measure` defaults to monthly updates and, like `quick_wins`, takes its progress from its measure when it has one; `practice` and `quick_wins` roll up from their actions. Action types are labels for planning.

Every node stores its `order` among its siblings, and the app derives the outline number from that (`withCodes`: 2.3.1.4 = pillar 2, objective 3, key result 1, action 4). Nothing stores or types a number, so there are no duplicates; links use the fixed document ID, so reordering or moving only changes the label. Cancelled items keep their number; deleting a mistake closes the gap. Projects carry rough `effortDays` (size: Small < 8, Medium 8–20, Major > 20). Types live in a `TYPES` registry (label, hint, whether they carry effort) and each level lists the ones it offers, with `typeRequired` saying whether one must be picked; the form shows them as a dropdown. Adding a level or a type is a change to `LEVELS`/`TYPES`, `typeOk()` in the rules and the `GoalType` union, not to the views. Each tree row shows its level as a tag (Obj, KR, Act) as well as its code.

```ts
// src/types/goal.ts (functions/src/types.ts mirrors this; keep in sync)
export type GoalKind = 'pillar' | 'objective' | 'key_result' | 'action';
export type GoalType = 'project' | 'quick_wins';
export type Team = 'dev' | 'ux' | 'ui' | 'vis' | 'pm' | 'am' | 'motion';
export type Status = 'on_track' | 'at_risk' | 'off_track' | 'done' | 'paused' | 'cancelled';
export type Cadence = 'weekly' | 'fortnightly' | 'monthly' | 'quarterly' | 'due' | 'none';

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

export interface GoalTask {
  title: string;
  due: string | null; // 'YYYY-MM'
  done: boolean;
}

export interface Goal {
  id: string;
  slug: string; // stable key for seeding/export
  cycle: string; // '2027'
  kind: GoalKind;
  discipline: string | null; // disciplines/{id}; stored on pillars only, derived below
  type: GoalType | null; // key results only
  order: number; // position among siblings
  code: string; // derived in the app from order and parentage; never stored
  parentId: string | null;
  ancestorIds: string[]; // root → parent; for subtree queries
  title: string;
  description: string; // plain-English summary
  criteria: string; // success criteria; label depends on the level
  ownerIds: string[]; // 1–5
  contributorIds: string[];
  teams: Team[];
  due: string | null; // any year (GOAL-2): '2028', '2027-Q3' or '2027-05-14'; parsed by utils/due.ts
  effortDays: number | null; // projects
  tags: string[];
  links: GoalLink[];
  cadence: Cadence;
  metric: Metric | null; // optional, key results only
  tasks: GoalTask[]; // actions only
  roadmapId: string | null; // at most one roadmap; the column comes from due
  relatedIds: string[]; // up to 20, any discipline; shown on both sides
  // ── server-written only ──
  status: Status; // automatic (STAT-2) unless an update overrides it
  statusOverride: StatusOverride; // 'auto' | 'blocked' | 'paused' | 'cancelled'; set by updates
  rolledUpStatus: Status;
  progress: number | null; // 0–100
  lastUpdateAt: Timestamp | null;
  nextUpdateDue: Timestamp | null; // set by onGoalWritten on create
  createdAt: Timestamp;
  childCount: number; // kept by onGoalWritten; gates deletion
}
```

```text
users/{uid}                       name, email, photoURL, teams
goals/{goalId}                    Goal
roadmaps/{roadmapId}              slug, cycle, discipline, title, description, ownerIds   (ROAD-1; one query, all years; cycle = the year it started)
disciplines/{id}                  name, short (prefix such as VIS), order       (STR-2; one small query)
goals/{goalId}/updates/{id}       authorId, status, statusOverride, value?, summary, risks, decisions, learnings, createdAt
goals/{goalId}/comments/{id}      updateId, authorId, body, createdAt   (UPD-7; one listener per goal page)
```

### Indexes

None beyond Firestore's automatic single-field indexes: every query is one equality, one `in` or one `orderBy`.

## Server logic

### `onUpdateCreated`: `goals/{goalId}/updates/{updateId}`

In a transaction:

1. Skip if the goal already has a newer `lastUpdateAt` (triggers can arrive out of order)
2. `goal.statusOverride = update.statusOverride ?? 'auto'`, `goal.status = update.status` (STAT-3)
3. If `update.value` is set: `goal.metric.current = update.value`
4. `lastUpdateAt = update.createdAt`, `nextUpdateDue = createdAt + cadence`

### `onGoalWritten`: `goals/{goalId}` (`functions/src/goals.ts`)

On every write, `recompute(goal)` in a transaction (goal + one query for its children):

1. `progress` from `goalProgress` (STAT-5): an action's tasks, a key result's actions or metric, the mean of an objective's key results and of a pillar's objectives, ignoring cancelled children.
2. Own `status` from `autoStatus` (STAT-2): the override if one is set; otherwise `done` at 100%, `off_track` past its due date, `at_risk` within 14 days of it under 50%, else `on_track`. Time passing alone doesn't trigger a recompute; the browser's `scheduleHealth` (`src/utils/health.ts`) applies the same thresholds live.
3. `rolledUpStatus = worst(own status, active children's rolledUpStatus)`, or the own status if that is `done`/`paused`/`cancelled` (STAT-4).
4. Set `nextUpdateDue` from `lastUpdateAt ?? createdAt` and the cadence: `due` means the end of its due date, whether a day, a quarter or a year (London time, `dueEnd` in `cadence.ts`), `none` means no date.
5. Write only if something changed: this is the loop guard.

When `status`, `rolledUpStatus`, `progress` or `parentId` changed (or the goal is new), also recompute the parent (and the old parent after a move). The parent's write re-triggers the function for the parent, so changes ripple up to the root. After a move, the function rewrites the descendants' `ancestorIds` (GOAL-8).

Severity: `blocked (4) > off_track (3) > at_risk (2) > on_track (1)`. `done`, `paused` and `cancelled` children are ignored. Due dates use `functions/src/cadence.ts` (calendar months for monthly/quarterly).

Goals that existed before the Functions were running get their derived fields on their next write; re-running `npm run seed` backfills the seeded ones.

```ts
// functions/src/rollup.ts (pure, unit-tested)
export const worst = (s: Status[]): Status => /* max severity, default on_track */;
export const metricProgress = (m: Metric): number =>
  clamp(0, 100, ((m.current - m.baseline) / (m.target - m.baseline)) * 100);
// Works for 'decrease' too: baseline 900ms → target 300ms gives a negative denominator.
// Guard target === baseline: return current reaches target ? 100 : 0.
```

### Scripts (`scripts/`, run with `tsx` and `firebase-admin`)

| Script                 | Purpose                                                                                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seed.ts <file.yaml>`  | Upsert a year's goals from YAML, keyed by `slug`, and its roadmaps (matched by slug across years), resolving people by email; ticked tasks survive a re-seed. Reads `due`, or the older `targetQuarter` relative to the file's year |
| `export.ts <cycle>`    | Write the cycle back out to YAML (round-trips with seed)                                                                                                                                                                            |
| `set-admin.ts <email>` | Set the `admin: true` custom claim                                                                                                                                                                                                  |

## Security rules

`firestore.rules` is the source of truth; every rule has a test in `tests/rules.test.ts` (NFR-1). In short:

- **Members** (verified email on the company domain) read everything; nobody else reads anything (ACC-2). Temporarily, anonymous guest accounts are members too (ACC-4); delete `guest()` and turn off Anonymous sign-in to close it.
- **Users** create and edit only their own profile; only `name`, `photoURL` and `teams` change after creation (ACC-3).
- **Goals**: any member creates, edits and moves anything; the rules check shape and structure, not who. Shape, parent kinds, types, owners (who must exist), teams, tasks, the year (four digits), the due date's format and the roadmap (which must exist) are validated (STR-1, STR-3, GOAL-1, GOAL-2, GOAL-3, GOAL-5, ROAD-2). Server fields start at fixed defaults and are never client-written afterwards, nor is `statusOverride` (STAT-6). `slug`, `cycle` and `kind` are fixed; moves follow the create rules under the new parent (GOAL-8). Any member deletes, but only a goal with `childCount == 0` and no applied update (GOAL-9).
- **Updates**: any member posts; status and value are fixed once posted; the author can reword for 24h; never deleted (UPD-1, UPD-4).
- **Comments**: any member comments on an existing update; authors can delete their own within 24h; no edits (UPD-7).
- **Disciplines**: any member adds or renames one (name, a prefix of up to 6 characters, order); never deleted (STR-2). A pillar must name a discipline that exists; nothing below a pillar may name one.
- **Related items**: `relatedIds` is a list of up to 20 strings. They are not checked for existence (too many reads); the app drops links to items that are gone (STR-5).
- **Roadmaps**: any member creates and edits; never deleted, because goals point at them (ROAD-1). They span years; `cycle` only records the year a roadmap started.
- Everything else is denied.

## Frontend structure

Follows the template conventions in `AGENTS.md` (setup stores, `*.service.ts`, logger, no `console.log`).

```text
src/
  services/
    firebase.ts              init app/auth/db; emulators in development mode
    auth.service.ts          Google popup sign-in, admin claim
    users.service.ts         profiles
    goals.service.ts         year-window listener, create/edit (whole or part)/move, task ticks
    updates.service.ts       post/reword updates, timeline and comment listeners
    roadmaps.service.ts      roadmap listener, create/edit
  stores/
    auth.store.ts  users.store.ts  goals.store.ts  roadmaps.store.ts
  utils/
    hierarchy.ts             LEVELS config, labels, sorting, withCodes (outline numbers)
    due.ts                   due dates (year, quarter, day), labels, buckets, year options
  composables/
    useGoalTree.ts           flat list → tree
    useGoalFilters.ts        filters synced to the route query (VIEW-3)
    useTreeNavigation.ts     WAI-ARIA tree keyboard model (NFR-3)
    useGoalFieldEditor.ts    grouped edit modals (overview, details, tasks, links); saves only its fields (GOAL-7)
    useGoalCreate.ts         new item in a modal, then its page (GOAL-6)
    …                        one composable per view/form with more than ~50 lines of logic
  types/goal.ts
  views/
    LoginView.vue  TreeView.vue  GoalView.vue  RoadmapsView.vue
    RoadmapEditView.vue  AttentionView.vue  MyGoalsView.vue  ProfileView.vue
  components/
    AppModal.vue  YearSwitcher.vue  DisciplineSwitcher.vue  …
  components/goal/
    GoalNode.vue  PillarOverview.vue  StatusChip.vue  ProgressBar.vue  GoalDetails.vue
    GoalFieldForm.vue  GoalCreateForm.vue  DuePicker.vue  GoalTasksEditor.vue
    UpdateForm.vue  UpdateTimeline.vue  CommentThread.vue  MetricSparkline.vue  …
functions/src/
  index.ts  admin.ts  rollup.ts  cadence.ts  updates.ts  goals.ts  types.ts
scripts/   seed.ts  export.ts  set-admin.ts
seed/      strategy-sample.yaml
tests/     rules.test.ts  rollup.test.ts
firebase.json  firestore.rules  firestore.indexes.json  .firebaserc
```

Routes: `/:year?` lists the disciplines for a year; each discipline lives under `/:year/d/:discipline` (strategy, `roadmaps`, `attention`, `mine`), and the guard copies those params into the goals store (`cycle`) and the disciplines store, which the header and views follow. Goal pages stay at `/goals/:id` and set both stores from the goal; there is no edit page (`/goals/:id/edit` redirects to the goal). Old `/d/…`, `/roadmaps`, `/attention` and `/mine` links redirect into the last year and discipline used.

Router guard: every route except `/login` requires a signed-in user; `/admin/*` (later) requires the admin claim.

### CSP (template `vite.config.ts`)

The template's CSP blocks Firebase. Add:

```ts
'script-src':  ["'self'", 'https://apis.google.com'],
'connect-src': ["'self'", 'https://*.googleapis.com', 'https://securetoken.googleapis.com',
                'https://identitytoolkit.googleapis.com', 'https://firestore.googleapis.com',
                'https://europe-west2-<project-id>.cloudfunctions.net'],
'frame-src':   ['https://<project-id>.firebaseapp.com', 'https://accounts.google.com'],
'img-src':     ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com'],   // Google avatars
```

## Decisions (ADR-lite)

| #   | Decision                                          | Why                                                                                                                       | Revisit if                                                         |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | One `goals` collection with `kind`                | One query per cycle, one generic tree component                                                                           | More than ~2,000 goals per cycle                                   |
| 2   | Status is worked out; only overrides need updates | Status follows evidence (progress, due dates); every override (blocked, on hold, cancelled) carries a reason              | Teams need to set at risk or off track by hand                     |
| 3   | Roll-ups computed in Functions                    | Clients can't fake them; trivial cost at this scale                                                                       | Trigger latency becomes noticeable                                 |
| 4   | No notifications (email, digest, follow)          | The app is the source of truth; nothing to maintain or tune                                                               | Overdue updates pile up despite the Attention view                 |
| 5   | Comments live per goal, keyed by `updateId`       | One listener per goal page instead of one per update                                                                      | Comments need to exist without an update                           |
| 6   | No chart, Markdown or UI-kit libs in MVP          | Inline-SVG sparkline and plain text are enough                                                                            | Descriptions need rich formatting                                  |
| 7   | Types duplicated between app and functions        | Avoids a shared package and build tooling for ~40 lines                                                                   | Shared logic grows beyond types                                    |
| 8   | Levels defined in one config (`LEVELS`)           | Deeper or differently classified levels are a config change                                                               | Levels need per-team or per-cycle variations                       |
| 9   | Tasks are a checklist, not a level                | Steps inside an action don't need owners, status or updates                                                               | Tasks need their own owners or history                             |
| 10  | Self-hosted fonts (`@fontsource`)                 | A crafted look without a CDN; the CSP allows only `'self'`                                                                | Bundle size matters more than the type                             |
| 11  | Everyone edits everything                         | A shared team roadmap; ownership is a label, not a lock                                                                   | Mistakes or vandalism need an audit trail (GOAL-10)                |
| 12  | Discipline stored on pillars only                 | Moving a pillar between disciplines is one field; items below follow without a rewrite                                    | A query needs one discipline's items without the rest              |
| 13  | Related links stored once, shown both ways        | One write per link and no two-sided consistency to keep; the app unions both directions                                   | Links need a kind (e.g. depends on) or a note                      |
| 14  | A year loads with its neighbours (one `in` query) | Cross-year links, roadmaps and Q4 planning need last and next year; three small years are still one cheap query           | A year grows past ~1,000 goals, or links reach further than a year |
| 15  | Due is one absolute string at three precisions    | `2028`, `2027-Q3` or `2027-05-14` sorts, validates in rules with one regex and says as much as the owner knows            | Items need start dates or durations (a Gantt view)                 |
| 16  | Roadmaps span years                               | A plan such as the Unreal framework runs past December; the column comes from each item's due date                        | A roadmap needs a fixed start and end                              |
| 17  | Edit in place, with modals; no edit page          | One page per item; each modal saves only its own fields, so two people editing different parts don't overwrite each other | Parts need to change together in one save                          |

## Visual language

A survey chart on a drafting table: warm paper (`background`, `surface`), ink (`content`, `content-muted`), hairline `rule`s, and outline codes in IBM Plex Mono. One vermilion `primary` marks the route: roadmap links, the roadmap view and focus rings; buttons and progress stay ink so status colours stand out. Headings use Bricolage Grotesque, UI text Instrument Sans. Tokens live in `src/assets/main.css` (`@theme`, with a `.dark` "night chart" variant that mixes `primary-ink` and `primary-wash` from `primary`, so a branded colour stays readable); shared classes are `page`, `page-head`, `card`, `tag`, `tag-route`, `code`, `btn-action`, `btn-quiet`, `btn-icon`, `field-*`, `form-section`, `choice-card`, `toggle-chip`. Status always pairs colour with an icon and text (NFR-3).

Instances override these from `branding/` (NFR-9) through `@greener-games/vite-branding`; `branding.config.ts` maps each brand colour to the theme. Token names are shared with the other apps in the suite.

## Environments and deploy

| Env     | Source                                     | Firebase                                                |
| ------- | ------------------------------------------ | ------------------------------------------------------- |
| Local   | `npm run dev` + `firebase emulators:start` | Emulators (auth, firestore, functions) with seeded data |
| Preview | PR                                         | Hosting preview channel (template CI)                   |
| Staging | `dev` branch                               | `staging` channel                                       |
| Live    | `main`                                     | `live` channel                                          |

The template CI deploys **Hosting**. The `deploy-firebase-backend` job in `.github/workflows/ci-cd.yml` deploys rules, indexes and Functions after a release on `main`, once the repository variable `FIREBASE_BACKEND_DEPLOY` is `true`. CI runs the tests against the Firestore and Auth emulators (`npm run test:ci`, JDK 21).

Required secrets (from the template): `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_PROJECT_ID`.
