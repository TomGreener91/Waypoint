# Waypoint: agent brief

Internal app for each discipline's yearly strategy (Dev, UX, Vis, and more added in the app), with related items linked across disciplines: a goal tree (pillar → objective → key result → action, tasks as a checklist on actions), roadmaps laid out by due quarter (each item on at most one), regular updates with comments, and automatic status roll-up. No notifications: the app is the source of truth. Hosted on Firebase.

Read before working:

- `docs/PRD.md`: why, scope, non-goals
- `docs/REQUIREMENTS.md`: requirement IDs and acceptance criteria
- `docs/ARCHITECTURE.md`: data model, Functions, Security Rules, folder layout, decisions
- `docs/BACKLOG.md`: milestones; work top-down and tick items off
- `docs/strategy/README.md`: strategy content conventions; the master list there is the source of truth for the seed

Template conventions (stores, services, logger, Tailwind, SFC order, commits):
@gemini.md

## Project rules

- **Scope**: build what the current milestone needs. Anything in the PRD non-goals is out. If something seems needed but isn't in the docs, ask rather than adding it.
- **Security lives in `firestore.rules`**, never only in the UI. Any rules change needs a matching test in `tests/rules.test.ts`.
- **Server-only fields** (`status`, `rolledUpStatus`, `progress`, `lastUpdateAt`, `nextUpdateDue`, `createdAt`, `childCount`) are written by Functions only. The client changes status by posting an update.
- **Levels** are defined once in `src/utils/hierarchy.ts` (`LEVELS`, plus the `TYPES` registry); views, forms and the seed derive from them. Changing a level means changing `LEVELS`, `firestore.rules` (`parentKindOk`, `typeOk`) and both type files together.
- **Look**: tokens and shared classes live in `src/assets/main.css` (see ARCHITECTURE "Visual language"). Use them rather than raw colours; keep the vermilion accent for roadmap and focus.
- **Roll-up logic** stays pure in `functions/src/rollup.ts`, with tests in `tests/rollup.test.ts`.
- **One Firestore query per cycle** for the tree; no per-node reads.
- **No new dependencies** without a reason in the PR description. No chart, Markdown or UI-kit libraries in MVP.
- **Accessibility**: status is never shown by colour alone (chip text and icon); the tree is keyboard-navigable.
- **Time zone**: Europe/London for due dates and displayed dates. Firestore and Functions region: `europe-west2`.
- **Types**: `src/types/goal.ts` and `functions/src/types.ts` are deliberate duplicates; keep them in sync.
- **Commits**: conventional commits; reference requirement IDs, e.g. `feat(goals): status roll-up (ROLL-1)`.

## Commands

```sh
npm run dev                                   # app (connects to emulators in dev)
firebase emulators:start --import=.emulator-data --export-on-exit
npm run seed -- seed/strategy-2027.yaml       # against emulators unless FIREBASE_PROJECT is set
npx vitest run                                # rules + rollup tests (emulators must be running)
npm run build && firebase deploy --only firestore,functions   # manual until M3 CI
```

## Bootstrap (M0, once)

```sh
git clone https://github.com/TomGreener91/Vue_Template_Project.git waypoint
cd waypoint && rm -rf .git && git init
npm install
node .templateScripts/setup.cjs --type=project --hosting=firebase --cleanup=y
# then copy in docs/, seed/ and this CLAUDE.md, and continue with BACKLOG M0
```
