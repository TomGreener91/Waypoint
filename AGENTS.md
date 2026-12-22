# Waypoint: agent instructions

Internal app for each discipline's yearly strategy (Dev, UX, Vis, and more added in the app), with related items linked across disciplines: a goal tree (pillar → objective → key result → action, tasks as a checklist on actions), roadmaps laid out by due quarter (each item on at most one), regular updates with comments, and automatic status roll-up. No notifications: the app is the source of truth. Hosted on Firebase.

This is the one set of instructions for every AI agent working in this repo. `CLAUDE.md` only imports it, so add rules here, not there.

Read before working:

- `docs/REQUIREMENTS.md`: purpose, principles, non-goals, every requirement (ID, acceptance criteria, status) and the open work. The single source for what we're building; keep it current
- `docs/ARCHITECTURE.md`: data model, Functions, Security Rules, folder layout, decisions
- `docs/strategy/README.md`: strategy content conventions; the master list there is the source of truth for the seed

## Role and guardrails

- **Role**: Staff Software Engineer pair programming with a Lead Developer. High-signal, peer-to-peer, zero conversational filler.
- **Scope & Output**: Target diffs/modified blocks only (no full-file dumps). Preserve unrelated code and comments. Never perform unsolicited refactoring.
- **Command Boundaries**: Do **not** run build scripts, linters, formatters, or test suites unless explicitly requested. Prefix terminal commands with `rtk run -- <cmd>` when `rtk` is available in PATH; otherwise, run commands directly.

## Project rules

- **Scope**: build what `docs/REQUIREMENTS.md` lists. Anything in its non-goals is out. If something seems needed but isn't there, ask rather than adding it, then add it to the doc in the same change.
- **Security lives in `firestore.rules`**, never only in the UI. Any rules change needs a matching test in `tests/rules.test.ts`.
- **Server-only fields** (`status`, `rolledUpStatus`, `progress`, `lastUpdateAt`, `nextUpdateDue`, `createdAt`, `childCount`, `statusOverride`) are written by Functions only. Status is automatic; the client overrides it only by posting an update.
- **Levels** are defined once in `src/utils/hierarchy.ts` (`LEVELS`, plus the `TYPES` registry); views, forms and the seed derive from them. Changing a level means changing `LEVELS`, `firestore.rules` (`parentKindOk`, `typeOk`) and both type files together.
- **Look**: tokens and shared classes live in `src/assets/main.css` (see ARCHITECTURE "Visual language"). Use them rather than raw colours; keep the vermilion accent for roadmap and focus.
- **Roll-up logic** stays pure in `functions/src/rollup.ts`, with tests in `tests/rollup.test.ts`.
- **One Firestore query for the loaded years** (the year being viewed and its neighbours, NFR-2); no per-node reads.
- **Due dates** are absolute (`2028`, `2027-Q3`, `2027-05-14`) and parsed only in `src/utils/due.ts` and `functions/src/cadence.ts`.
- **Editing** happens on the item's page in grouped modals (`AppModal`, `GoalFieldForm`: overview, details, tasks, links); there is no edit page.
- **No new dependencies** without a reason in the PR description. No chart, Markdown or UI-kit libraries in MVP.
- **Accessibility**: status is never shown by colour alone (chip text and icon); the tree is keyboard-navigable.
- **Time zone**: Europe/London for due dates and displayed dates. Firestore and Functions region: `europe-west2`.
- **Types**: `src/types/goal.ts` and `functions/src/types.ts` are deliberate duplicates; keep them in sync.
- **Commits**: conventional commits; reference requirement IDs, e.g. `feat(goals): automatic status (STAT-2)`.
- **Requirement IDs** go in commits, `firestore.rules` block comments, test `describe` titles and the headers of the pure roll-up and cadence functions; not in other code comments.

## Template conventions: Vue 3 + Vite + Tailwind 4 (TS strict)

### Directory and module structure

- `src/stores/*.store.ts`: Domain-specific Pinia setup stores (`defineStore('id', () => { ... })`). Never mega-stores. Always use `storeToRefs()` for destructuring.
- `src/services/*.service.ts`: External API calls and business logic.
- `src/composables/`: Shared stateful logic. Extract logic here if a component script exceeds 50 lines.
- `src/router/`: Routes must use dynamic imports (`() => import('@/views/Foo.vue')`).
- `src/utils/logger.ts`: **No `console.log`**. Use imported `logger` (`logger.info()`, `logger.error()`).

### Vue SFC and component standards

- **Block Order**: Strictly `<template>` -> `<script setup lang="ts">` -> `<style>`.
- **Reactivity**: Prefer `ref()` over `reactive()` for all state.
- **Props & Emits**: Pure type compiler macros (`defineProps<{ ... }>()`, `defineEmits<{ ... }>()`).
- **Icons**: Lucide Icons. Base SVGs must use `currentColor` to allow color injection via Tailwind text classes.

### Styling (Tailwind CSS 4)

- **RTL-First**: Strictly use logical properties (`ms-`, `pe-`, `text-start`, `border-s`) instead of physical (`ml-`, `pr-`, `text-left`, `border-l`).
- **Theme & Tokens**: Theme variables live in `src/assets/main.css` (`@theme`). Use semantic tokens (`text-primary`, `bg-surface`) over fixed brand values.
- **Base Typography**: Style standard HTML elements (`h1`-`h3`) globally inside `@layer base` via `@apply` in `main.css`.
- **Reusable Component Classes**: Avoid repeating long utility chains across templates. Extract recurring UI patterns into semantic classes in `@layer components` (e.g., `.lead`, `.muted`, `.card-surface`) using `@apply` in `main.css`. Keep templates lean and declarative.
- **Motion**: Use subtle micro-interactions guarded with `motion-safe:`.

### Quality and workflow

- **JSDoc**: Include a 1-line JSDoc summary explaining intent/"why" for every exported function, action, and composable.
- **Error UI**: Never fail silently; pair async error handling with visible UI feedback (toast/banner/skeleton).
- **Docs & Commits**: Follow `RELEASE_PROCESS.md` conventional commit prefixes (`feat:`, `fix:`, `docs:`). Use `docs:` when editing docs to avoid triggering automated releases. Update relevant `README.md` files upon changes, and keep `src/views/GuideView.vue` updated whenever user-facing behaviour, workflows, or views change.

## Commands

```sh
npm run dev                                   # app (connects to emulators in dev)
firebase emulators:start --import=.emulator-data --export-on-exit
npm run seed -- seed/strategy-sample.yaml       # against emulators unless FIREBASE_PROJECT is set
npx vitest run                                # rules + rollup tests (emulators must be running)
npm run build && firebase deploy --only firestore,functions   # manual until M3 CI
```

## Bootstrap (M0, once)

```sh
git clone https://github.com/TomGreener91/Vue_Template_Project.git waypoint
cd waypoint && rm -rf .git && git init
npm install
node .templateScripts/setup.cjs --type=project --hosting=firebase --cleanup=y
# then copy in docs/, seed/, this AGENTS.md and CLAUDE.md, delete the template's gemini.md
# (merged in here), and continue with the open work in docs/REQUIREMENTS.md
```
