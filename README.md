# Waypoint

Strategy, goals and progress tracking for the Dev and UX teams: a goal tree (pillar → objective → key result → action, with tasks on actions), roadmaps laid out by quarter, regular updates with comments, and automatic status and progress roll-up. Vue 3 + TypeScript + Vite + Pinia + Tailwind 4 on Firebase.

- Purpose, requirements and open work: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Agent instructions and conventions: [AGENTS.md](AGENTS.md) (`CLAUDE.md` imports it) and [.supporting_docs/RELEASE_PROCESS.md](.supporting_docs/RELEASE_PROCESS.md)

> **Local only for now.** Everything runs against the Firebase Emulator Suite using the offline demo project `demo-waypoint`. No Firebase account, `firebase login` or real project is needed.

## Local setup

Prerequisites:

- Node.js 20+ (22 recommended, matching the Functions runtime)
- JDK 21+ on `PATH` (the Firestore emulator needs Java)

```sh
npm install
npm install --prefix functions
```

The Firebase CLI is a dev dependency. Use `npx firebase …` (or the npm scripts below), never a global install.

## Running

| Command                                     | What it does                                                                                                                     |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev:all`                           | Builds Functions, starts the emulators and the Vite dev server together. Ctrl+C stops both and exports emulator data.            |
| `npm run emulators`                         | Builds Functions and starts the emulators only (Auth, Firestore, Functions, Hosting, UI), importing/exporting `.emulator-data/`. |
| `npm run dev`                               | Vite dev server only (start the emulators separately).                                                                           |
| `npm run test`                              | Vitest: Security Rules and roll-up tests. Needs the emulators running; uses its own project ID, so dev data is untouched.        |
| `npm run test:ci`                           | Same tests, starting and stopping the Firestore and Auth emulators itself (what CI runs; stop `npm run emulators` first).        |
| `npm run seed -- seed/strategy-sample.yaml` | Upserts a cycle from YAML, keyed by `slug` (safe to re-run). Creates fake Google accounts for unknown emails on the emulators.   |
| `npm run set-admin -- <email> [--remove]`   | Grants or removes the `admin` claim.                                                                                             |
| `npm run export -- <cycle> [out.yaml]`      | Exports a cycle in the seed format; stdout without a file. Round-trips with `seed`.                                              |
| `npm run build`                             | Type-check and production build to `dist/`.                                                                                      |

`seed` and `set-admin` target the emulators unless `FIREBASE_PROJECT=<project-id>` is set (then they need Application Default Credentials, e.g. `gcloud auth application-default login`).

### Quick start

```sh
npm run emulators                              # terminal 1
npm run seed -- seed/strategy-sample.yaml      # terminal 2: sample 2027 tree + 4 fake accounts
npm run set-admin -- head.of.dev@company.com   # optional: the admin claim gates nothing today
npm run dev                                    # then open http://localhost:26353
```

| Service     | URL                                                                                    |
| ----------- | -------------------------------------------------------------------------------------- |
| App (Vite)  | http://localhost:26353 (fixed per project by the template's deterministic-port plugin) |
| Emulator UI | http://127.0.0.1:4000                                                                  |
| Auth        | 127.0.0.1:9099                                                                         |
| Firestore   | 127.0.0.1:8080                                                                         |
| Functions   | 127.0.0.1:5001                                                                         |
| Hosting     | http://127.0.0.1:5000 (serves `dist/`)                                                 |

In development mode (`npm run dev`, or `vite build --mode development`) [src/services/firebase.ts](src/services/firebase.ts) always connects to the emulators. Config comes from `VITE_FIREBASE_*` in [.env.development](.env.development).

To try the built app on the Hosting emulator, build in development mode so it still points at the emulators and its CSP allows them:

```sh
npx vite build --mode development
```

Emulator data is saved to `.emulator-data/` (gitignored) when the emulators exit cleanly with Ctrl+C. Delete the folder to start fresh.

On Windows the export can fail with `EPERM: operation not permitted, rename …` because the Firestore emulator still has the files open. The data is left in a `firebase-export-*` folder in the project root: once the emulators have stopped, delete the old `.emulator-data/` and rename that folder to `.emulator-data`.

### Signing in with a fake account

The Auth emulator accepts made-up Google accounts. No real Google sign-in happens.

Quickest: in development mode the login page has **Development only: sign in as** buttons for the seeded accounts and an outsider (to see Access denied). One click, no popup. They use the Auth emulator and are left out of production builds.

Or click **Sign in with Google**. The emulator's popup lists existing fake accounts: the seed creates `head.of.dev` and `head.of.ux` `@company.com` (pillar owners) and an `unassigned@company.com` placeholder that owns everything else until the review assigns owners. The dev-only buttons on the sign-in page also create `dev.lead` and `ux.lead`. Pick one, or choose **Add new account** and enter an email on the allowed domain (currently the placeholder `company.com`).

Security Rules only let in verified emails on the company domain. Anyone else sees **Access denied**: try **Add new account** with a `@gmail.com` address.

Everyone signed in on the domain can do everything: add, edit, move, tick tasks, post updates, and delete mistakes (items with nothing below them and no updates). Owners show who is accountable; they don't restrict anyone.

### The admin claim (not used today)

`npm run set-admin -- someone@company.com`, or in the Emulator UI:

1. Open **Authentication**.
2. On the user's row open the menu (⋮) → **Edit user**.
3. Under **Custom claims** enter `{"admin": true}` and save.

Either way, the user must sign out and back in so the new claim is picked up.

### Years

Pick the year in the header. Every strategy page carries it in the address (`/2027/d/dev`), and Waypoint remembers your choice. Each year has its own pillars, starting with 2026 for the Q4 planning work. An item can be due in any year (a year, a quarter or a day), so work due next year can go on a roadmap now; roadmaps show the year's quarters, with earlier unfinished work and later years either side. Link a continued plan to last year's item under **Related**: search by title or by number with the year, e.g. `2027 DEV 2.1`.

### Keeping goals alive (M2)

- **Goal page** (`/goals/:id`, Enter on a tree row, or **Open**): details, metric with sparkline, links, children, and the update timeline.
- **Post update**: status, metric value (key results), summary, and optional risks, decisions and learnings. This is the only way status changes, so every change has a reason. Authors can reword their update for 24 hours.
- **Comments**: anyone on the domain can comment on an update; authors can delete their own within 24 hours.
- **Roll-up**: the Functions apply each update and roll status and progress up to the root, usually within a second on the emulators.
- **Cancel** (an update with status Cancelled) hides a goal from the default views; **Move** re-parents a goal. Both open in a modal on the goal page.
- **Editing**: there's no edit page. On the goal page, the pencil next to a part (title, description, criteria, tasks, measure, links, or a row in Details) opens it in a modal; discipline, roadmap and update rhythm save as soon as you pick them. New items start in a modal from the tree, then open on their page.
- **Views**: filters on the tree (team, quarter, owner, status, tag, show cancelled) stay in the URL, so filtered views can be shared. **Attention** lists at-risk, off-track and overdue goals by owner; **My goals** lists yours by next due date.

If you seeded before the Functions were running, run `npm run seed -- seed/strategy-sample.yaml` again to backfill progress and due dates.

Waypoint sends no notifications or email. It's the source of truth: check **Attention** and **My goals** for what's due.

## Project layout

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#frontend-structure). Firebase files at the root:

- `firebase.json`: Hosting (`dist`, SPA rewrite), Firestore, Functions and emulator config
- `.firebaserc`: default project `demo-waypoint`
- `firestore.rules`, `firestore.indexes.json`
- `functions/`: Cloud Functions v2, TypeScript, Node 22, region `europe-west2`

## Quality

```sh
npm run lint:eslint
npm run lint:styles
npm run lint:prettier
npm run lint:types
npm run health-check
```

Commits follow Conventional Commits (enforced by commitlint and husky) and reference requirement IDs, e.g. `feat(goals): automatic status (STAT-2)`. See [.supporting_docs/RELEASE_PROCESS.md](.supporting_docs/RELEASE_PROCESS.md).

## Moving to a real Firebase project

1. Create the Firebase project, with Firestore in `europe-west2`. Upgrade to Blaze (needed to deploy Cloud Functions) and set a £10 budget alert.
2. Enable **Google** in Authentication → Sign-in method, and add the hosting domain to the authorised domains.
3. Register a Web app and copy its config into `.env.production.local` (gitignored) using [.env.example](.env.example), or set the same `VITE_FIREBASE_*` names as GitHub repository variables (Settings → Secrets and variables → Actions → Variables) for CI builds.
4. Point the CLI at it: `npx firebase login`, then `npx firebase use --add <project-id>` (or replace `demo-waypoint` in `.firebaserc`).
5. Replace the placeholder domain `company[.]com` in `firestore.rules` and create your own strategy YAML based on `seed/strategy-sample.yaml`.
6. Deploy rules, indexes and Functions: `npm run build && npx firebase deploy --only firestore,functions`.
7. For CI deploys, add the `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_PROJECT_ID` repo secrets (used by `.github/workflows/ci-cd.yml`). Hosting deploys on every release. To also deploy rules, indexes and Functions on releases from `main`, set the repository variable `FIREBASE_BACKEND_DEPLOY` to `true`. The service account needs the Firebase Admin role (or Firebase Rules Admin, Cloud Functions Admin, Service Account User and Cloud Datastore Index Admin).

Local development keeps using the emulators: development mode always connects to them, and the `emulators`/`dev:all` scripts pin `--project demo-waypoint`.

### Deploying without forking (config-only instance repo)

Instead of forking the whole codebase, you can keep a minimal repo containing only your `.firebaserc`, `seed/` files, and a workflow that calls `.github/workflows/deploy-instance.yml` pinned to a release tag (e.g. `@v1.6.0`) or `@main`:

```yaml
name: Deploy Waypoint
on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    uses: TomGreener91/Waypoint/.github/workflows/deploy-instance.yml@v1.6.0
    with:
      project_id: ${{ secrets.FIREBASE_PROJECT_ID }}
      firebase_api_key: ${{ vars.VITE_FIREBASE_API_KEY }}
      firebase_auth_domain: ${{ vars.VITE_FIREBASE_AUTH_DOMAIN }}
      firebase_app_id: ${{ vars.VITE_FIREBASE_APP_ID }}
      guest_signin: ${{ vars.VITE_GUEST_SIGNIN }}
      deploy_backend: ${{ vars.FIREBASE_BACKEND_DEPLOY == 'true' }}
    secrets:
      firebase_service_account: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
```

### Branding an instance

Add a `branding/` folder to the instance repo to change the name, icon, colours, fonts or corner radius. It can hold `branding.json`, `icon.svg` and `favicon.svg`, all optional. The settings are listed in [`@greener-games/vite-branding`](https://github.com/TomGreener91/vite-branding#the-branding-folder). To preview locally, put the folder at the repo root or point `BRANDING_DIR` at it.
