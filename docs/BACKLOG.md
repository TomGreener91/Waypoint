# Backlog: Waypoint

Estimates are rough focus-days for one developer with agent assistance. Each milestone ends deployable.

## M0: Bootstrap (½ day)

- [x] Copy the template into a new repo: `git clone` the template → `rm -rf .git` → `git init` (do **not** push to the template repo)
- [x] `npm install` → `node .templateScripts/setup.cjs --type=project --hosting=firebase --cleanup=y`
- [x] Remove demo code: `counter.store.ts`, `AboutView.vue`, `HomeView.vue` content, demo assets, about route
- [ ] Create Firebase project (region `europe-west2`), upgrade to Blaze, set a £10 budget alert: deferred (local-only)
- [x] `firebase init firestore functions hosting emulators` (TS functions, `dist` as public dir, SPA rewrite to `/index.html`): hand-written instead of `firebase init`, against the offline `demo-waypoint` project
- [ ] Enable Google sign-in in Firebase Auth; add the hosting domain to authorised domains: deferred (local-only)
- [ ] Add `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_PROJECT_ID` repo secrets: deferred (local-only)
- [x] Update CSP in `vite.config.ts` (see ARCHITECTURE.md)
- [x] Add `vitest`, `@firebase/rules-unit-testing`, `tsx`, `firebase-admin`, `yaml`, and `firebase` (app dependency)
- [x] Rewrite `README.md` for Waypoint (setup, emulators, seed, deploy)

## M1: Read the strategy (3–4 days) ✅

Outcome: sign in and browse the 2027 tree seeded from YAML.

| Story                                                                              | Reqs                   | Done |
| ---------------------------------------------------------------------------------- | ---------------------- | ---- |
| `services/firebase.ts` with emulator wiring in dev                                 | NFR-8                  | ✓    |
| Auth store, login view, router guard, domain-denied state                          | AUTH-1, AUTH-2         | ✓    |
| Create `users/{uid}` on first sign-in; profile view with team picker               | AUTH-3                 | ✓    |
| `set-admin.ts` script                                                              | AUTH-4                 | ✓    |
| Types + `goals.service` cycle listener + `goals.store`                             | GOAL-3                 | ✓    |
| `useGoalTree` + `TreeView` with `GoalNode`, `StatusChip`, `ProgressBar`            | VIEW-1                 | ✓    |
| Admin: create/edit pillar and objective (`GoalForm`); owner: create KR/action      | GOAL-1, GOAL-2, GOAL-5 | ✓    |
| Links editor on `GoalForm`                                                         | GOAL-6                 | ✓    |
| `firestore.rules` v1 + `tests/rules.test.ts` (read, create, server-key protection) | NFR-1                  | ✓    |
| Keyboard navigation for the tree (arrow keys, `aria-expanded`)                     | NFR-3                  | ✓    |
| `seed.ts` (pulled forward from M2 so the M1 outcome can be met)                    | GOAL-8                 | ✓    |

## M2: Keep it alive (4–5 days) ✅

Outcome: owners post updates; status and progress roll up automatically.

| Story                                                                           | Reqs           | Done |
| ------------------------------------------------------------------------------- | -------------- | ---- |
| `export.ts` (round-trips with `seed.ts`, which landed in M1)                    | NFR-6          | ✓    |
| `UpdateForm` + `updates.service`; cadence on `GoalForm`                         | UPD-1, UPD-5   | ✓    |
| `onUpdateCreated` Function                                                      | UPD-2          | ✓    |
| `rollup.ts` pure functions + `rollup.test.ts`                                   | ROLL-1, ROLL-2 | ✓    |
| `onGoalWritten` Function (loop-guarded)                                         | ROLL-1–3       | ✓    |
| `GoalView`: details, `MetricSparkline` (inline SVG), children, `UpdateTimeline` | VIEW-3, UPD-3  | ✓    |
| Update edit window (24h) in rules + UI                                          | UPD-4          | ✓    |
| Filters synced to route query                                                   | VIEW-2         | ✓    |
| `AttentionView` and `MyGoalsView`                                               | VIEW-4, VIEW-5 | ✓    |
| Re-parent and cancel goal                                                       | GOAL-7         | ✓    |
| Rules tests for updates and roll-up fields                                      | NFR-1          | ✓    |
| Comments on updates (pulled forward from Later)                                 | COM-1          | ✓    |

## M3: Go live (1–2 days)

Outcome: the team uses Waypoint as the source of truth for the 2027 strategy. Notifications (follow, reminders, digest, email) were dropped from scope; see the PRD non-goals.

| Story                                                                      | Reqs            | Done                      |
| -------------------------------------------------------------------------- | --------------- | ------------------------- |
| Drop notifications from docs, rules and code (`reminderSentAt`, followers) | PRD non-goals   | ✓                         |
| CI: run rules and roll-up tests against the emulators                      | NFR-1, NFR-8    | ✓                         |
| CI: deploy rules, indexes and Functions on releases from `main` (gated)    | NFR-8           | ✓ (unverified until live) |
| Create the real Firebase project, secrets and Blaze plan (see M0)          | NFR-8           | deferred (local-only)     |
| Hierarchy rethink: `LEVELS` config, actions, types, codes, tasks, effort   | GOAL-1, 3, 9    | ✓                         |
| Roadmaps by quarter; each item sits on at most one                         | ROAD-1, ROAD-2  | ✓                         |
| Seed the 2027 strategy document (6 pillars to 204 actions, 3 roadmaps)     | GOAL-8          | ✓                         |
| Visual redesign: survey-chart look, roadmap route, pillar overview         | NFR-3, VIEW-6   | ✓                         |
| Assign owners in review; onboard Dev and UX leads                          | Success metrics | needs the team            |

## M4: Disciplines

Outcome: Dev, UX, Vis (and any discipline added later) each run their own strategy in Waypoint, with related work linked across them.

| Story                                                                                                                          | Reqs           | Done                   |
| ------------------------------------------------------------------------------------------------------------------------------ | -------------- | ---------------------- |
| Disciplines collection, pillar discipline, numbering per discipline                                                            | DISC-1         | ✓                      |
| Home page of disciplines; each discipline under /d/:discipline; switcher                                                       | DISC-2         | ✓                      |
| Roadmaps belong to a discipline; items from any discipline can join                                                            | ROAD-1         | ✓                      |
| Related items across disciplines on the goal page and tree                                                                     | DISC-3         | ✓                      |
| Dev keeps the six pillars of the 2027 document; UX gets a drafted six-pillar strategy that mirrors them, with 17 related links | DISC-1, DISC-3 | ✓ (UX draft to review) |
| Vis loads its own strategy                                                                                                     | DISC-1         | needs the Vis team     |

## M5: Years and editing in place

Outcome: Q4 2026, 2027 and later years each hold a strategy, items can be due and planned onto roadmaps in any year, and every item is edited on its own page.

| Story                                                                                 | Reqs                   | Done                  |
| ------------------------------------------------------------------------------------- | ---------------------- | --------------------- |
| Absolute due dates (year, quarter or day) in types, rules, Functions, seed and export | YEAR-2, UPD-5, GOAL-8  | ✓ (tests not yet run) |
| Year window listener; year picker in the header; year in the address                  | YEAR-1, YEAR-3         | ✓ (not yet run)       |
| Roadmaps across years: quarter columns for the year viewed, earlier and later years   | ROAD-1, ROAD-2, VIEW-6 | ✓ (not yet run)       |
| Related items across years, with the year shown                                       | YEAR-3, DISC-3         | ✓ (not yet run)       |
| Modal component; update, cancel and move in modals                                    | EDIT-3, NFR-3          | ✓ (not yet run)       |
| Edit each part on the goal page; drop the edit page and form                          | EDIT-1, VIEW-3         | ✓ (not yet run)       |
| New items in a modal                                                                  | EDIT-2                 | ✓ (not yet run)       |
| Content for Q4 2026 (planning the strategy and the platform)                          | YEAR-1                 | needs the team        |

## M6+: Later

- HIST-1: edit history via `onGoalWritten` diff → `goals/{id}/history`
- INT-1: GitHub DORA metrics → KR (scheduled Function, GitHub App token in Secret Manager)
- INT-1: Lighthouse/a11y score from CI → KR (CI posts via a callable Function)
- EXP-1: Markdown export of a cycle for Obsidian/year-end review
- Reactions on updates
- Markdown descriptions (`marked` + `DOMPurify`)
