# Requirements: Waypoint

IDs are referenced from `BACKLOG.md` and commit messages. **M** = MVP milestone (1–3), **L** = later.

## Functional requirements

### Auth and access (AUTH)

| ID     | Requirement                | Acceptance criteria                                                                                                                                                 | M/L |
| ------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| AUTH-1 | Sign in with Google        | Unauthenticated users are redirected to `/login`; Google popup sign-in returns them to the page they requested                                                      | M1  |
| AUTH-2 | Restrict to company domain | Users outside the allowed domain(s) see "Access denied" and can read nothing (enforced in Security Rules, not only UI)                                              | M1  |
| AUTH-3 | User profile               | On first sign-in a `users/{uid}` doc is created with name, email, photo and `teams: []`; users pick any of their teams                                              | M1  |
| AUTH-4 | Roles                      | Every member on the company domain can do everything (it's a shared team roadmap). The `admin` custom claim still exists (set-admin script) but gates nothing today | M1  |

### Goals (GOAL)

| ID      | Requirement     | Acceptance criteria                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | M/L |
| ------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| GOAL-1  | Levels          | `pillar` → `objective` → `key_result` → `action`, defined once in `src/utils/hierarchy.ts` (mirrored in the rules). Parents: objective → pillar; key_result → objective; action → key_result or objective. Tasks are a checklist on an action, not a level                                                                                                                                                                                                                                                                                | M1  |
| GOAL-2  | Create/edit     | Any member creates, edits and moves anything: pillars, objectives, key results and actions. Required: title, kind, 1 to 5 owners, at least one team, cycle                                                                                                                                                                                                                                                                                                                                                                                |
| GOAL-3  | Fields          | title, outline `code` (e.g. 2.3.1.4), `type` from the `TYPES` registry, offered per level (key results must pick `project` or `quick_wins`; actions may pick `quick_win` or `strategic`), chosen from a dropdown, `criteria` (named per level: Outcome by December, Measure, How we know, What the business sees), notes, owners, contributors, teams (any of Dev, UX, UI, Visualisation, PM, AM, Motion), cycle, target quarter, `effortDays` (types that carry effort, today projects; Small < 8, Medium 8–20, Major > 20), tags, links | M1  |
| GOAL-4  | Status          | One of `on_track`, `at_risk`, `off_track`, `done`, `paused`, `cancelled`; default `on_track`. After creation, status changes **only** via an update (UPD-1), so every change has a reason attached                                                                                                                                                                                                                                                                                                                                        | M1  |
| GOAL-5  | Measures        | A key result may track a metric: unit, direction (`increase`/`decrease`), baseline, target, current. Metric progress = (current − baseline)/(target − baseline), clamped 0–100. Optional, because many baselines are only set in Q1                                                                                                                                                                                                                                                                                                       | M1  |
| GOAL-6  | Links           | Add/remove links of type `devops`, `figma`, `doc`, `other` with a label; open in a new tab                                                                                                                                                                                                                                                                                                                                                                                                                                                | M1  |
| GOAL-7  | Move/archive    | Re-parent a goal (respecting GOAL-1). Cancelled goals are hidden from the default views but never deleted                                                                                                                                                                                                                                                                                                                                                                                                                                 | M2  |
| GOAL-8  | Bulk seed       | `npm run seed -- seed/strategy-2027.yaml` creates the full tree and roadmaps; it is idempotent via a `slug` per goal and roadmap, and keeps ticked tasks                                                                                                                                                                                                                                                                                                                                                                                  | M2  |
| GOAL-9  | Tasks           | An action holds up to 30 tasks (title, due month, done). Any member ticks them on the goal page; the action's progress is the share done                                                                                                                                                                                                                                                                                                                                                                                                  | M2  |
| GOAL-10 | Delete mistakes | Any member can delete a goal that has nothing below it and has never had an update (Security Rules, using the server-kept `childCount`). Anything else is cancelled (GOAL-7), never deleted                                                                                                                                                                                                                                                                                                                                               | M3  |

### Updates (UPD)

| ID    | Requirement  | Acceptance criteria                                                                                                                                                                                                          | M/L |
| ----- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| UPD-1 | Post update  | Any member posts: status (required), metric value (goals with a metric), summary (required, ≤ 500 chars), risks, decisions, learnings                                                                                        | M2  |
| UPD-2 | Side effects | A Function, on update create, sets the goal's `status`, `metric.current` (if given), `lastUpdateAt`, and moves `nextUpdateDue` forward by the cadence                                                                        | M2  |
| UPD-3 | Timeline     | Goal page shows updates newest first, with a status chip, value delta and author                                                                                                                                             | M2  |
| UPD-4 | Immutability | Updates cannot be edited after 24h or deleted (Security Rules)                                                                                                                                                               | M2  |
| UPD-5 | Cadence      | Per goal: `weekly`, `fortnightly`, `monthly`, `quarterly`, `due` (once, by the end of its target quarter) or `none` (rolls up). Defaults: action = due; project KR = fortnightly; quick-wins KR, objective and pillar = none | M2  |

### Roll-up (ROLL)

| ID     | Requirement        | Acceptance criteria                                                                                                                                                                                                                                                                                            | M/L |
| ------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| ROLL-1 | Status roll-up     | `rolledUpStatus` = the worst of its own status and its active children's rolled-up statuses (`off_track` > `at_risk` > `on_track`; `done`, `paused` and `cancelled` are ignored). A goal that is itself `done`, `paused` or `cancelled` keeps that status. Recomputed server-side up to the root on any change | M2  |
| ROLL-2 | Progress roll-up   | Action: 100 when done, else the share of tasks done. Key result: its metric for quick wins with a metric, otherwise the mean of its actions (falling back to the metric). Objective: mean of its key results (else its actions). Pillar: mean of its objectives. Unweighted; cancelled children are excluded   | M2  |
| ROLL-3 | Client can't write | Roll-up fields are only writable by Functions                                                                                                                                                                                                                                                                  | M2  |

### Views (VIEW)

| ID     | Requirement    | Acceptance criteria                                                                                                                                                                          | M/L |
| ------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| VIEW-1 | Strategy tree  | Collapsible outline for the cycle, sorted by code: code, title, type and effort, roadmap mark, owners, rolled-up status and progress. Opens to pillars and objectives; pillar overview above | M1  |
| VIEW-2 | Filters        | Team, quarter, owner, status, type, tag, and "on a roadmap" focus. Filter state is kept in the URL query so views are shareable                                                              | M2  |
| VIEW-3 | Goal page      | Criteria, notes, its roadmap and due column, tasks, metric chart, children, links, details and the update timeline                                                                           |
| VIEW-4 | Attention view | Goals that are `at_risk`/`off_track` or have an overdue update, grouped as projects, quick wins, actions, then objectives and pillars                                                        | M2  |
| VIEW-6 | Roadmaps       | Each roadmap is a board with a column per quarter of the cycle plus one for next year (e.g. Q1 2027 … Q4 2027, 2028); items sit in the column of their Due quarter                           |
| VIEW-5 | My goals       | Goals I own or contribute to, with due update dates                                                                                                                                          | M2  |

### Roadmaps (ROAD)

| ID     | Requirement | Acceptance criteria                                                                                                                                     | M/L |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| ROAD-1 | Roadmaps    | The team's own roadmaps (title, description, owners). Any member creates and edits; never deleted                                                       |
| ROAD-2 | Membership  | A strategy item sits on at most one roadmap (`roadmapId`), chosen next to Due in its form. Due offers Q1–Q4 of the cycle or the following year (`next`) |

### Comments (COM)

| ID    | Requirement         | Acceptance criteria                                                                                                                                                    | M/L |
| ----- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| COM-1 | Comments on updates | Any member can comment on an update (≤ 1000 chars); comments show under the update, oldest first; authors can delete their own within 24h; no editing (Security Rules) | M2  |

Notifications (NOTIF-1 to NOTIF-4: follow, email reminders, weekly digest, opt-out) were removed from scope: Waypoint is the source of truth and the team checks it. Overdue updates surface in VIEW-4 and VIEW-5 instead.

### Later (L)

| ID     | Requirement                                                                                                                                                           |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HIST-1 | Field-level edit history per goal, written by a Function                                                                                                              |
| INT-1  | Metric sources: a KR can declare `metricSource` (GitHub DORA, Lighthouse CI, Jira JQL count); a scheduled Function updates `metric.current` and posts a system update |
| EXP-1  | Export the cycle as Markdown (Obsidian-ready) for the year-end review                                                                                                 |

## Non-functional requirements

| ID    | Requirement                                                                                                           |
| ----- | --------------------------------------------------------------------------------------------------------------------- |
| NFR-1 | **Security**: all access control is enforced in Firestore Security Rules, with rules unit-tested against the emulator |
| NFR-2 | **Performance**: tree view renders within 1s for 300 goals; one Firestore query per cycle (no per-node reads)         |
| NFR-3 | **Accessibility**: WCAG 2.2 AA: keyboard-navigable tree, status never conveyed by colour alone, visible focus         |
| NFR-4 | **Responsive**: usable on mobile for reading and posting updates (360px+)                                             |
| NFR-5 | **Cost**: under £10/month at expected usage                                                                           |
| NFR-6 | **Data portability**: full JSON export via an admin script; the seed YAML format doubles as the export format         |
| NFR-7 | **Observability**: Functions log via `firebase-functions/logger`                                                      |
| NFR-8 | **Environments**: local emulator suite; `dev` branch → staging channel; `main` → live (per the template CI)           |
| NFR-9 | **Time zone**: due dates and displayed dates use Europe/London                                                        |
