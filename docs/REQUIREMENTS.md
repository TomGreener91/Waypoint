# Requirements: Waypoint

IDs are referenced from `BACKLOG.md` and commit messages. **M** = MVP milestone (1–3), **L** = later.

## Functional requirements

### Auth and access (AUTH)

| ID     | Requirement                | Acceptance criteria                                                                                                    | M/L |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --- |
| AUTH-1 | Sign in with Google        | Unauthenticated users are redirected to `/login`; Google popup sign-in returns them to the page they requested         | M1  |
| AUTH-2 | Restrict to company domain | Users outside the allowed domain(s) see "Access denied" and can read nothing (enforced in Security Rules, not only UI) | M1  |
| AUTH-3 | User profile               | On first sign-in a `users/{uid}` doc is created with name, email, photo, `team: null`; user can set their team         | M1  |
| AUTH-4 | Roles                      | `admin` is a custom claim, set via an admin-only script or callable; everyone else is `member`                         | M1  |

### Goals (GOAL)

| ID     | Requirement    | Acceptance criteria                                                                                                                                                                                | M/L |
| ------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| GOAL-1 | Goal kinds     | `pillar`, `objective`, `key_result`, `initiative`. Allowed parents: pillar → none; objective → pillar; key_result → objective; initiative → objective or key_result                                | M1  |
| GOAL-2 | Create/edit    | Admins create pillars and objectives. Owners and admins create children under goals they own. Required fields: title, kind, owner, team, cycle                                                     | M1  |
| GOAL-3 | Fields         | title, description (plain text in MVP; Markdown later), owner, contributors, team (`dev`/`ux`/`both`), cycle (e.g. `2027`), target quarter, tags, links                                            | M1  |
| GOAL-4 | Status         | One of `on_track`, `at_risk`, `off_track`, `done`, `paused`, `cancelled`; default `on_track`. After creation, status changes **only** via an update (UPD-1), so every change has a reason attached | M1  |
| GOAL-5 | Measurable KRs | `key_result` requires a metric: unit, direction (`increase`/`decrease`), baseline, target, current. Progress % = (current − baseline)/(target − baseline), clamped 0–100                           | M1  |
| GOAL-6 | Links          | Add/remove links of type `jira`, `github`, `doc`, `other` with a label; open in a new tab                                                                                                          | M1  |
| GOAL-7 | Move/archive   | Re-parent a goal (respecting GOAL-1). Cancelled goals are hidden from the default views but never deleted                                                                                          | M2  |
| GOAL-8 | Bulk seed      | `npm run seed -- seed/strategy-2027.yaml` creates the full tree; it is idempotent via a `slug` per goal                                                                                            | M2  |

### Updates (UPD)

| ID    | Requirement  | Acceptance criteria                                                                                                                                   | M/L |
| ----- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| UPD-1 | Post update  | Owner/contributor/admin posts: status (required), metric value (KRs), summary (required, ≤ 500 chars), risks, decisions, learnings                    | M2  |
| UPD-2 | Side effects | A Function, on update create, sets the goal's `status`, `metric.current` (if given), `lastUpdateAt`, and moves `nextUpdateDue` forward by the cadence | M2  |
| UPD-3 | Timeline     | Goal page shows updates newest first, with a status chip, value delta and author                                                                      | M2  |
| UPD-4 | Immutability | Updates cannot be edited after 24h or deleted (Security Rules)                                                                                        | M2  |
| UPD-5 | Cadence      | Per goal: `weekly`, `fortnightly`, `monthly`, `quarterly`. Defaults: objective = monthly; KR and initiative = fortnightly                             | M2  |

### Roll-up (ROLL)

| ID     | Requirement        | Acceptance criteria                                                                                                                                                                                                                                                                                            | M/L |
| ------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| ROLL-1 | Status roll-up     | `rolledUpStatus` = the worst of its own status and its active children's rolled-up statuses (`off_track` > `at_risk` > `on_track`; `done`, `paused` and `cancelled` are ignored). A goal that is itself `done`, `paused` or `cancelled` keeps that status. Recomputed server-side up to the root on any change | M2  |
| ROLL-2 | Progress roll-up   | An objective's `progress` = mean of its KRs' progress (unweighted); a pillar's = mean of its objectives'. Cancelled children are excluded                                                                                                                                                                      | M2  |
| ROLL-3 | Client can't write | Roll-up fields are only writable by Functions                                                                                                                                                                                                                                                                  | M2  |

### Views (VIEW)

| ID     | Requirement    | Acceptance criteria                                                                                                      | M/L |
| ------ | -------------- | ------------------------------------------------------------------------------------------------------------------------ | --- |
| VIEW-1 | Strategy tree  | Collapsible tree for the selected cycle, each node showing kind, title, owner avatar, rolled-up status and progress bar  | M1  |
| VIEW-2 | Filters        | Team, quarter, owner, status, tag. Filter state is kept in the URL query so views are shareable                          | M2  |
| VIEW-3 | Goal page      | Details, metric chart (value over time from updates), links, children, update timeline, follow button (M3, with NOTIF-1) | M2  |
| VIEW-4 | Attention view | Goals that are `at_risk`/`off_track` or have an overdue update, grouped by owner                                         | M2  |
| VIEW-5 | My goals       | Goals I own or contribute to, with due update dates                                                                      | M2  |

### Comments (COM)

| ID    | Requirement         | Acceptance criteria                                                                                                                                                    | M/L |
| ----- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| COM-1 | Comments on updates | Any member can comment on an update (≤ 1000 chars); comments show under the update, oldest first; authors can delete their own within 24h; no editing (Security Rules) | M2  |

### Notifications (NOTIF)

| ID      | Requirement   | Acceptance criteria                                                                                                                                                            | M/L |
| ------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- |
| NOTIF-1 | Follow        | Any user can follow or unfollow a goal; owners and contributors follow automatically                                                                                           | M3  |
| NOTIF-2 | Reminder      | A daily job emails owners whose `nextUpdateDue` has passed (once on the day it becomes due, then every 3 days while overdue)                                                   | M3  |
| NOTIF-3 | Weekly digest | Monday 08:00 Europe/London: each follower gets one email listing updates on followed goals from the last 7 days and any status changes. No email if there is nothing to report | M3  |
| NOTIF-4 | Opt-out       | A user can disable digest and/or reminders in their profile                                                                                                                    | M3  |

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
| NFR-7 | **Observability**: Functions log via `firebase-functions/logger`; failed emails are visible in the `mail` collection  |
| NFR-8 | **Environments**: local emulator suite; `dev` branch → staging channel; `main` → live (per the template CI)           |
| NFR-9 | **Time zone**: all schedules and due dates use Europe/London                                                          |
