# PRD: Waypoint (working title)

> Strategy, goals and progress tracking for the Development and UX teams.
> Status: Draft v0.1 · Owner: Tom Greener · Target: MVP live before 2027 planning sign-off

## 1. Problem

Team strategy currently lives in Google Docs. Docs work well for writing the strategy, but once written they go static:

- Goals are disconnected from the work that delivers them (DevOps work items, Figma files).
- Progress is only visible at review time; nobody can see "where are we?" mid-year.
- No consistent update rhythm; status is opinion, not evidence.
- History is lost: re-scoped or dropped goals leave no trail for the year-end review.

Microsoft Loop was considered and rejected due to uncertainty over its long-term future and lock-in. Atlassian Goals has the right model but ties us to Atlassian.

## 2. Goal

A lightweight internal web app that turns the yearly strategy into **structured, living data**: a goal tree with owners, measurable key results, a regular update cadence, and links to delivery work.

## 3. Users

| Persona                               | Needs                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Head of Dev/UX**                    | Define pillars and objectives, see the whole picture, spot risk early, run quarterly/yearly reviews |
| **Goal owner** (lead/senior)          | Post short regular updates, link work, keep KRs current with minimal effort                         |
| **Team member**                       | Understand what matters this year and how their work contributes                                    |
| **Stakeholder** (product, leadership) | Check where the goals they care about stand, in one place, whenever they need to                    |

## 4. Scope

### MVP (Milestone 1–3)

- Google sign-in restricted to the company domain
- Disciplines: each discipline (Dev, UX, Vis to start; more added in the app) has its own strategy, picked from a switcher; items can be related across disciplines
- Goal tree: **Pillar → Objective → Key result → Action**, with tasks as a checklist on each action. Key results are typed as projects (several weeks, named owner, protected days, rough effort) or quick wins. Every node has an outline code (2.3.1.4) and success criteria named for its level
- Years: one strategy per year, from Q4 2026 (planning the 2027 strategy and the platform) onward, picked in the header; items link across years where a plan continues
- Owners (up to five), contributors, teams (Dev, UX, UI, Visualisation, PM, AM, Motion), a due date (a year, quarter or day, in any year), tags
- Optional measures on key results: unit, baseline, target, current value, progress %
- Roadmaps: the team's own roadmaps, spanning years and shown by quarter for the year being viewed, with unfinished earlier work and later years alongside; each strategy item can sit on one, in the column of its due date
- Status: On track / At risk / Off track / Done / Paused / Cancelled
- Updates on a cadence (status, value, summary, risks, decisions, learnings), stored as an append-only timeline
- Automatic status roll-up from children to parents (worst-case)
- Links to DevOps work items and repos, Figma files and docs
- Comments on updates
- Editing on each item's own page, part by part, with modals for anything bigger than a single choice; no separate edit page
- Views: strategy outline with filters (team, quarter, owner, status, type, tag, on a roadmap), roadmaps, "needs attention" (at risk / overdue, projects first) and "my goals"
- Bulk seed of the 2027 strategy from a YAML file

### Later (Milestone 4+)

- Edit history / audit trail per goal
- Automated KR metrics (GitHub DORA metrics, Lighthouse/a11y scores from CI, Jira cycle time)
- Year-end review export (Markdown/PDF)
- Reactions on updates

### Non-goals

- Task or sprint management beyond a short checklist per action (Jira/GitHub own this)
- Notifications of any kind (email reminders, digests, Slack/Teams, following goals): Waypoint is the source of truth and the team checks it
- Performance reviews or individual objectives
- Multi-organisation / SaaS distribution
- Offline mode

## 5. Success metrics

| Metric                                  | Target                         |
| --------------------------------------- | ------------------------------ |
| 2027 strategy fully entered in Waypoint | 100% by end of Jan 2027        |
| Updates posted on time                  | ≥ 80% of due updates per month |
| Key results with a named owner          | 100% by end of Jan 2027        |
| Google Doc retired as source of truth   | By end of Q1 2027              |

## 6. Assumptions and constraints

- Hosted on **Firebase** (Hosting, Auth, Firestore, Functions); Blaze plan required to deploy Cloud Functions.
- Built from the team Vue 3 + TS + Vite + Pinia + Tailwind template.
- User count is small (under 100), so cost and scale are not drivers; simplicity and maintainability are.
- All company users can read and edit everything: it is a shared team roadmap. Owners are a label for who is accountable, not a lock.

## 7. Risks

| Risk                                           | Mitigation                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Building the tool delays the strategy          | Draft 2027 content in `seed/strategy-2027.yaml` now; seed it when MVP ships                                                                 |
| Low adoption, so it becomes another static doc | Update cadence with visible due dates; overdue goals surface in the Attention and My goals views; leads review them in regular team rituals |
| Scope creep into a Jira clone                  | Non-goals above; link to work, never duplicate it                                                                                           |
| Single maintainer                              | Conventional structure, docs in repo, AGENTS.md for agent-assisted work                                                                     |

## 8. Open questions

- Company email domain(s) to allow?
- Default update cadence: actions once by their due quarter, project key results fortnightly, the rest roll up. Right for the team?
- Owners for every action and key result (seeded as "Unassigned" until the review, decision 1).
