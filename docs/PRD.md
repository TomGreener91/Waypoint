# PRD: Waypoint (working title)

> Strategy, goals and progress tracking for the Development and UX teams.
> Status: Draft v0.1 · Owner: Tom Greener · Target: MVP live before 2027 planning sign-off

## 1. Problem

Team strategy currently lives in Google Docs. Docs work well for writing the strategy, but once written they go static:

- Goals are disconnected from the work that delivers them (Jira epics, GitHub repos).
- Progress is only visible at review time; nobody can see "where are we?" mid-year.
- No consistent update rhythm; status is opinion, not evidence.
- History is lost: re-scoped or dropped goals leave no trail for the year-end review.

Microsoft Loop was considered and rejected due to uncertainty over its long-term future and lock-in. Atlassian Goals has the right model but ties us to Atlassian.

## 2. Goal

A lightweight internal web app that turns the yearly strategy into **structured, living data**: a goal tree with owners, measurable key results, a regular update cadence, and links to delivery work.

## 3. Users

| Persona                               | Needs                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Head of Dev/UX (admin)**            | Define pillars and objectives, see the whole picture, spot risk early, run quarterly/yearly reviews |
| **Goal owner** (lead/senior)          | Post short regular updates, link work, keep KRs current with minimal effort                         |
| **Team member**                       | Understand what matters this year and how their work contributes                                    |
| **Stakeholder** (product, leadership) | Follow selected goals and receive a digest without logging in daily                                 |

## 4. Scope

### MVP (Milestone 1–3)

- Google sign-in restricted to the company domain
- Goal tree: **Pillar → Objective → Key Result → Initiative**
- Owners, contributors, team (Dev / UX / Both), target quarter, tags
- Measurable KRs: unit, baseline, target, current value, progress %
- Status: On track / At risk / Off track / Done / Paused / Cancelled
- Updates on a cadence (status, value, summary, risks, decisions, learnings), stored as an append-only timeline
- Automatic status roll-up from children to parents (worst-case)
- Links to Jira epics, GitHub repos/PRs and docs
- Follow goals; weekly email digest; overdue-update reminders to owners
- Views: strategy tree, team filter, quarter view, "at risk / overdue" view
- Bulk seed of the 2027 strategy from a YAML file

### Later (Milestone 4+)

- Edit history / audit trail per goal
- Automated KR metrics (GitHub DORA metrics, Lighthouse/a11y scores from CI, Jira cycle time)
- Year-end review export (Markdown/PDF)
- Comments and reactions on updates
- Slack/Teams digest

### Non-goals

- Task or sprint management (Jira/GitHub own this)
- Performance reviews or individual objectives
- Multi-organisation / SaaS distribution
- Offline mode

## 5. Success metrics

| Metric                                  | Target                         |
| --------------------------------------- | ------------------------------ |
| 2027 strategy fully entered in Waypoint | 100% by end of Jan 2027        |
| Updates posted on time                  | ≥ 80% of due updates per month |
| Objectives with ≥ 1 measurable KR       | 100%                           |
| Stakeholders following ≥ 1 goal         | ≥ 10                           |
| Google Doc retired as source of truth   | By end of Q1 2027              |

## 6. Assumptions and constraints

- Hosted on **Firebase** (Hosting, Auth, Firestore, Functions); Blaze plan required for scheduled Functions and outbound email.
- Built from the team Vue 3 + TS + Vite + Pinia + Tailwind template.
- User count is small (under 100), so cost and scale are not drivers; simplicity and maintainability are.
- All company users can read everything; editing is restricted.

## 7. Risks

| Risk                                           | Mitigation                                                                  |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| Building the tool delays the strategy          | Draft 2027 content in `seed/strategy-2027.yaml` now; seed it when MVP ships |
| Low adoption, so it becomes another static doc | Update cadence, reminders and digest are MVP, not "later"                   |
| Scope creep into a Jira clone                  | Non-goals above; link to work, never duplicate it                           |
| Single maintainer                              | Conventional structure, docs in repo, CLAUDE.md for agent-assisted work     |

## 8. Open questions

- Company email domain(s) to allow?
- Who besides the Heads of Dev/UX should be admin?
- Default update cadence: monthly for objectives, fortnightly for KRs and initiatives?
- Email sender: Firebase Trigger Email extension with company SMTP, or a provider (Resend/SendGrid)?
