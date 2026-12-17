# Waypoint requirements

The one place for what Waypoint is for, what it must do, and what's left. It replaces the PRD and the backlog. How it's built lives in [ARCHITECTURE.md](ARCHITECTURE.md); strategy content conventions in [strategy/README.md](strategy/README.md).

## Purpose

Each discipline's yearly strategy used to live in Google Docs: easy to write, then static. Goals were disconnected from the work that delivers them, progress was only visible at review time, status was opinion rather than evidence, and dropped goals left no trail. Microsoft Loop (uncertain future) and Atlassian Goals (lock-in) were considered and rejected.

Waypoint turns the strategy into living data: a goal tree per discipline and year, with owners, measurable key results, roadmaps by quarter, regular updates, and status that rolls up on its own.

| Who                               | Needs                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| Head of discipline                | Set pillars and objectives, see the whole picture, spot risk early, run quarterly reviews |
| Owner (lead or senior)            | Post short updates, tick tasks, link work, keep measures current with minimal effort      |
| Team member                       | Understand what matters this year and how their work contributes                          |
| Stakeholder (product, leadership) | See where the goals they care about stand, whenever they need to                          |

## Principles

- **Shared team strategy.** Every member on the company domain can read and change everything. Owners are a label for who is accountable, not a lock. (The `admin` custom claim and `npm run set-admin` still exist but gate nothing.)
- **The app is the source of truth.** No notifications; overdue and slipping work surfaces in the views, and leads review them in team rituals.
- **Status is earned.** It is worked out from progress and due dates; people only override it (Blocked, On hold, Cancelled) through an update that says why.
- **Link to delivery work, never duplicate it.** Jira, DevOps, GitHub and Figma own the detail.
- **Security lives in Firestore Security Rules**, never only in the UI.
- **Small and simple.** Under 100 users, so maintainability beats scale. Firebase (Hosting, Auth, Firestore, Functions) in `europe-west2`, built from the team Vue template.

## Non-goals

- Task or sprint management beyond a short checklist per action
- Notifications of any kind: email reminders, digests, Slack/Teams, following items
- Performance reviews or individual objectives
- Multi-organisation or SaaS distribution
- Offline mode

## Success metrics

Tracking starts once Waypoint is live (see [Open work](#open-work)).

| Metric                                  | Target                         |
| --------------------------------------- | ------------------------------ |
| 2027 strategy fully entered in Waypoint | 100% by end of Jan 2027        |
| Updates posted on time                  | ≥ 80% of due updates per month |
| Key results with a named owner          | 100% by end of Jan 2027        |
| Google Doc retired as source of truth   | By end of Q1 2027              |

## Requirements

**Status**: **Shipped** (built and tested or in use) · **To verify** (built, not yet tested or run end to end) · **Planned** (agreed, not built) · **Later** (wanted, not scheduled).

### Access (ACC)

| ID    | Requirement               | Acceptance criteria                                                                                                                                                      | Status  |
| ----- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| ACC-1 | Sign in with email        | Signed-out users go to `/login`; email & password sign-in (with "Forgot password?") returns them to the page they asked for                                              | Shipped |
| ACC-2 | Member access             | Any signed-in user gets in; signed-out visitors are redirected to `/login` and can read nothing, enforced in the rules                                                   | Shipped |
| ACC-3 | Profile & password        | First sign-in creates `users/{uid}` with name, email, photo and `teams: []`; `/profile` lets users change their password                                                 | Shipped |
| ACC-4 | Guest sign-in (temporary) | A build with `VITE_GUEST_SIGNIN=true` offers "Continue as guest": an anonymous account named by the visitor that counts as a member. Removed once team sign-in is set up | Shipped |
| ACC-5 | Admin user management     | Admins (`admin` custom claim) see `/admin` to list users, create Email/Password accounts, reset passwords, toggle admin access, and remove users                         | Shipped |

### Structure (STR)

| ID    | Requirement               | Acceptance criteria                                                                                                                                                                                                                                                                                                                      | Status    |
| ----- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| STR-1 | Levels                    | `pillar` → `objective` → `key_result` → `action`, defined once in `LEVELS` (`src/utils/hierarchy.ts`) and mirrored in the rules. Parents: objective → pillar; key result → objective; action → key result or objective. Children stay in their parent's year. Tasks are a checklist on an action (GOAL-5), not a level                   | Shipped   |
| STR-2 | Disciplines               | Each discipline (Dev, UX, Vis to start) has its own strategy. A pillar names its discipline and everything below inherits it; a pillar can move to another discipline. Members add and rename disciplines in the app; never deleted                                                                                                      | Shipped   |
| STR-3 | Years                     | Each year has its own strategy, from Q4 2026 (planning 2027 and the platform) onward; pillars may be new or continue last year's. The year leads the address (`/2027/d/dev`) and a header picker switches it on the same page. A first visit opens this year, or next year from October; the choice is remembered                        | To verify |
| STR-4 | Outline numbers and order | Items keep an `order` among their siblings; the outline number (2.3.1.4) is worked out from it, never typed or stored, and restarts per discipline and per year. Any member moves an item up or down (buttons on the selected row, Alt+↑/↓ in the tree). Items from another discipline or year carry a prefix: `VIS 2.1`, `2028 DEV 1.2` | Shipped   |
| STR-5 | Related items             | Any item relates to up to 20 others in any discipline or year, e.g. a 2028 pillar continuing a 2027 one. A link is stored once and shows on both items with the other's prefix, status and a link to it. Roadmap cards show them as chips, flagging one due in a later quarter; the tree shows a count and a Related button              | To verify |

### Items (GOAL)

| ID      | Requirement           | Acceptance criteria                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Status    |
| ------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| GOAL-1  | Fields                | Required: title, kind, 1 owner, at least one team, year. Also: `type` from the `TYPES` registry, offered per level (key results pick `project`, `quick_wins`, `research`, `measure` or `practice`; actions may pick `deliverable`, `quick_win`, `strategic`, `decision`, `prototype` or `session`); `description` (plain-English summary); `criteria` named per level (Outcome by December, Success criteria, What done looks like, Expected output); unlimited contributors; teams (Dev, UX, UI, Visualisation, PM, AM, Motion); `effortDays` on types that carry effort (`project`, `research`: Small < 8, Medium 8–20, Major > 20); tags | Shipped   |
| GOAL-2  | Due dates             | Due by a year (`2028`), a quarter (`2027-Q3`) or a day (`2027-05-14`), in any year, not only the item's own. The rules check the format. A due date ends at the end of that day, quarter or year, London time. The seed still reads the older relative `targetQuarter`                                                                                                                                                                                                                                                                                                                                                                      | To verify |
| GOAL-3  | Measures              | A key result may track a measure: unit, direction (`increase`/`decrease`), baseline, target, current. Progress = (current − baseline)/(target − baseline), clamped 0–100. Optional, because many baselines are only set in Q1                                                                                                                                                                                                                                                                                                                                                                                                               | Shipped   |
| GOAL-4  | Links                 | Add and remove links of type `devops`, `figma`, `doc` or `other` with a label; they open in a new tab                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Shipped   |
| GOAL-5  | Tasks                 | An action holds 1 to 30 tasks (title, due month, done); the first is asked for when the action is created. Any member ticks them on the item's page; the action's progress is the share done                                                                                                                                                                                                                                                                                                                                                                                                                                                | Shipped   |
| GOAL-6  | Create                | Adding an item asks in a modal for its title, type, due date, (for an action) its first task and (for a pillar) its discipline. It's created with you as owner and its parent's teams, then its page opens to fill in the rest                                                                                                                                                                                                                                                                                                                                                                                                              | To verify |
| GOAL-7  | Edit in place         | No edit page. Each part of an item's page edits on its own: title, description, criteria, tasks, measure and links from an edit button beside them; the sidebar details from an edit button per row, with single choices (discipline, roadmap, update rhythm) saved as soon as they're picked. Anything bigger opens in a modal that saves only its own fields. Modals trap focus, close with Esc, the close button or a click outside, and return focus to the button that opened them                                                                                                                                                     | To verify |
| GOAL-8  | Move                  | Re-parent an item under any parent STR-1 allows, never under itself or a descendant; pillars don't move (they change discipline). Everything below follows. A moved item goes last under its new parent                                                                                                                                                                                                                                                                                                                                                                                                                                     | Shipped   |
| GOAL-9  | Cancel or delete      | Work that stops is cancelled (STAT-3): hidden from the default views, never deleted. A mistake (nothing below it and never updated, checked in the rules with the server-kept `childCount`) can be deleted by any member. Both from the foot of the details sidebar                                                                                                                                                                                                                                                                                                                                                                         | Shipped   |
| GOAL-10 | Edit history          | Field-level history per item, written by a Function (`onGoalWritten` diff → `goals/{id}/history`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Later     |
| GOAL-11 | Formatted description | Markdown in descriptions (`marked` + `DOMPurify`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Later     |

### Status and progress (STAT)

| ID     | Requirement        | Acceptance criteria                                                                                                                                                                                                                                                                                                                          | Status    |
| ------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| STAT-1 | Statuses           | `on_track`, `at_risk`, `off_track`, `blocked`, `done`, `paused` (shown as On hold) and `cancelled`; always shown with text and an icon, never colour alone                                                                                                                                                                                   | Shipped   |
| STAT-2 | Automatic status   | Unless overridden, a Function works out an item's own status whenever it or its children change: Done at 100% progress; Off track once past its due date; At risk within 14 days of its due date with under 50% progress; otherwise On track                                                                                                 | To verify |
| STAT-3 | Overrides          | An update can set Blocked, On hold or Cancelled (`statusOverride`). The status stays put until a later update returns it to Automatic                                                                                                                                                                                                        | To verify |
| STAT-4 | Status roll-up     | `rolledUpStatus` is the worst of an item's own status and its active children's rolled-up statuses (`blocked` > `off_track` > `at_risk` > `on_track`; `done`, `paused` and `cancelled` are ignored). An item that is itself done, paused or cancelled keeps that status. Recomputed server-side up to the root on any change                 | Shipped   |
| STAT-5 | Progress roll-up   | Action: the share of its tasks done (100 when done). Key result: its measure for `quick_wins` and `measure` types that have one; otherwise the mean of its actions, falling back to the measure. Objective: the mean of its key results, else of its actions. Pillar: the mean of its objectives. Unweighted; cancelled children don't count | Shipped   |
| STAT-6 | Server-only fields | `status`, `rolledUpStatus`, `progress`, `lastUpdateAt`, `nextUpdateDue`, `createdAt`, `childCount` and `statusOverride` are written only by Functions; the rules reject client writes                                                                                                                                                        | Shipped   |
| STAT-7 | Automated measures | A key result declares a `metricSource` (GitHub DORA, Lighthouse/a11y from CI, Jira JQL count); a scheduled Function updates `metric.current` and posts a system update                                                                                                                                                                       | Later     |

### Updates (UPD)

| ID    | Requirement         | Acceptance criteria                                                                                                                                                                                                                                            | Status    |
| ----- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| UPD-1 | Post an update      | Any member posts: status (Automatic, Blocked or On hold), a value (items with a measure), a summary (required, ≤ 500 chars), and risks, decisions and learnings (≤ 2000 chars each)                                                                            | Shipped   |
| UPD-2 | Applied to the item | A Function, on create, sets the item's `statusOverride`, `status`, `metric.current` (if given) and `lastUpdateAt`, and moves `nextUpdateDue` on by the cadence. An older update never overwrites a newer one                                                   | Shipped   |
| UPD-3 | Timeline            | The item's page shows updates newest first, with a status chip, value change and author                                                                                                                                                                        | Shipped   |
| UPD-4 | Fixed once posted   | Status and value never change; the author can reword within 24h; never deleted (rules)                                                                                                                                                                         | Shipped   |
| UPD-5 | Cadence             | Per item: `weekly`, `fortnightly`, `monthly`, `quarterly`, `due` (once, by the end of its due date) or `none` (rolls up). Defaults: actions `due`; `project` and `research` key results `fortnightly`; `measure` key results `monthly`; everything else `none` | Shipped   |
| UPD-6 | Overdue updates     | An update is overdue 5 days after `nextUpdateDue`. Overdue items show "Update due" on the tree, appear in Attention and My goals, and can be filtered. Done, on-hold and cancelled items are never overdue                                                     | To verify |
| UPD-7 | Comments            | Any member comments on an update (≤ 1000 chars); comments show under it, oldest first; authors can delete their own within 24h; no editing (rules)                                                                                                             | Shipped   |
| UPD-8 | Reactions           | React to an update without writing a comment                                                                                                                                                                                                                   | Later     |

### Roadmaps (ROAD)

| ID     | Requirement | Acceptance criteria                                                                                                                                                                                                                            | Status    |
| ------ | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| ROAD-1 | Roadmaps    | The team's own roadmaps (title, description, owners), each belonging to a discipline and spanning years. Any member creates and edits them; never deleted                                                                                      | To verify |
| ROAD-2 | Membership  | An item from any discipline or year sits on at most one roadmap (`roadmapId`), chosen on its page. Its due date (GOAL-2) decides the column                                                                                                    | To verify |
| ROAD-3 | Board       | A column per quarter of the year being viewed, plus, only when something needs them, one for unfinished work due before it, one per later year (e.g. 2028) and one for items with no due date. A whole-year due date counts as Q4 of that year | To verify |

### Views (VIEW)

| ID     | Requirement         | Acceptance criteria                                                                                                                                                                                                                                                                                                          | Status    |
| ------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| VIEW-1 | Home and navigation | Home lists every discipline (size, status, progress, what needs attention, related disciplines). Each discipline has its own space at `/:year/d/:discipline` with Strategy, Roadmaps, Progress, Attention and My goals; the discipline and year switchers keep you on the same page. Item pages show their discipline's tabs | Shipped   |
| VIEW-2 | Strategy tree       | Collapsible outline of the year being viewed, in order: outline number, title, type and effort, roadmap mark, owners, rolled-up status, progress and overdue flag. Opens to pillars and objectives, with a pillar overview above. Fully keyboard-navigable (WAI-ARIA tree)                                                   | Shipped   |
| VIEW-3 | Filters             | Team, due (a quarter of the year being viewed, before it, after it or none), owner, status, type, tag, on a roadmap, overdue update, and show cancelled (hidden by default). Kept in the URL query so filtered views can be shared                                                                                           | Shipped   |
| VIEW-4 | Item page           | Year, description, criteria, roadmap and due date, tasks, measure chart, children, related items, links, details and the update timeline; every part editable in place (GOAL-7)                                                                                                                                              | To verify |
| VIEW-5 | Attention           | Items that are blocked, at risk or off track, overdue an update, or slipping by due date and progress (the STAT-2 thresholds, checked live in the browser), worst first, grouped: projects and research, other key results, actions, then objectives and pillars                                                             | To verify |
| VIEW-6 | Progress            | Per discipline and year: overall progress, status breakdown, a quarterly burndown against an ideal pace, key results, assignment by owner, and outstanding or behind-schedule work                                                                                                                                           | To verify |
| VIEW-7 | My goals            | Items I own or contribute to, soonest update first; cancelled items drop out, items with no due date sort last                                                                                                                                                                                                               | Shipped   |
| VIEW-8 | Guide               | `/guide` explains structure, years and disciplines; automatic status and updates; roadmaps and progress; and tree shortcuts. Updated with every user-facing change                                                                                                                                                           | Shipped   |

### Data (DATA)

| ID     | Requirement     | Acceptance criteria                                                                                                                                             | Status  |
| ------ | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| DATA-1 | Seed            | `npm run seed -- seed/strategy-sample.yaml` creates the tree and roadmaps from YAML; it is idempotent via a `slug` per item and roadmap, and keeps ticked tasks | Shipped |
| DATA-2 | Export          | `npm run export -- <year> [out.yaml]` writes a year in the seed format, so export and seed round-trip                                                           | Shipped |
| DATA-3 | Markdown export | A year as Markdown (Obsidian-ready) for the year-end review                                                                                                     | Later   |

### Non-functional (NFR)

| ID    | Requirement                                                                                                                                                                                               |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-1 | **Security**: all access control is enforced in Firestore Security Rules, and every rule is unit-tested against the emulator (`tests/rules.test.ts`)                                                      |
| NFR-2 | **Performance**: the tree renders within 1s for 300 items. One Firestore query loads the year being viewed and the years either side; no per-node reads. Opening an item from further away loads its year |
| NFR-3 | **Accessibility**: WCAG 2.2 AA: keyboard-navigable tree, status never conveyed by colour alone, visible focus                                                                                             |
| NFR-4 | **Responsive**: usable on mobile for reading and posting updates (360px+)                                                                                                                                 |
| NFR-5 | **Cost**: under £10/month at expected usage                                                                                                                                                               |
| NFR-6 | **Observability**: Functions log via `firebase-functions/logger`                                                                                                                                          |
| NFR-7 | **Environments**: local emulator suite; `dev` branch → staging channel; `main` → live, with rules, indexes and Functions deployed on releases                                                             |
| NFR-8 | **Time zone**: due dates and displayed dates use Europe/London                                                                                                                                            |

## Open work

Go live:

- [ ] Create the Firebase project (`europe-west2`) on the Blaze plan with a £10 budget alert; enable Google sign-in and add the hosting domain; add the `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_PROJECT_ID` repo secrets (NFR-7)
- [ ] Confirm the CI deploy on the first release from `main` (NFR-7)
- [ ] Set the allowed company domain(s) (ACC-2), then remove guest sign-in (ACC-4)

Content and the team:

- [ ] Assign owners in review; onboard the Dev and UX leads (success metrics)
- [ ] Review the drafted UX strategy and its related links (STR-2, STR-5)
- [ ] Vis loads its own strategy (STR-2)
- [ ] Q4 2026 content: planning the strategy and the platform (STR-3)

Verify:

- [ ] Run the tests and the app through everything marked **To verify**, then mark it Shipped
- [ ] Unit tests for `autoStatus` in `tests/rollup.test.ts` (STAT-2, STAT-3)
- [ ] `scheduleHealth` (`src/utils/health.ts`) repeats `autoStatus`'s 14-day and 50% thresholds for the browser; keep them in step or share them (STAT-2, VIEW-5)

## Risks

| Risk                                           | Mitigation                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Low adoption, so it becomes another static doc | Cadence with visible due dates; overdue and slipping items surface in Attention and My goals; leads review them in team rituals |
| Scope creep into a Jira clone                  | Non-goals above; link to work, never duplicate it                                                                               |
| Single maintainer                              | Conventional structure, docs in the repo, `AGENTS.md` for agent-assisted work                                                   |

## Open questions

- Which company email domain(s) to allow (ACC-2)?
- Are the default cadences (UPD-5) right for the team?
- Owners for every action and key result: seeded as "Unassigned" until the review.

## Working with this doc

- **Change it with the behaviour**, in the same PR. User-facing changes also update `src/views/GuideView.vue`.
- **IDs are permanent.** A new requirement takes the next number in its group; a dropped one is removed and its number never reused. IDs were renumbered on 27 Nov 2026, so earlier commits and the CHANGELOG use the old scheme.
- **Where IDs go**: commit messages (`feat(goals): automatic status (STAT-2)`), block comments in `firestore.rules`, `describe` titles in the tests, and the headers of the pure roll-up and cadence functions. Not in other code comments.
- **New scope** that isn't here, or that touches a non-goal, is agreed before it's built.
