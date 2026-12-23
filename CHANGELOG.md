## [1.10.2](https://github.com/TomGreener91/Waypoint/compare/v1.10.1...v1.10.2) (2026-12-23)

### Bug Fixes

- keep branded roadmap tags readable in dark mode ([527c94d](https://github.com/TomGreener91/Waypoint/commit/527c94d63791e3e3d487eb383384c2fa395fb182))

## [1.10.1](https://github.com/TomGreener91/Waypoint/compare/v1.10.0...v1.10.1) (2026-12-23)

### Bug Fixes

- show the instance name in the footer ([666f4f4](https://github.com/TomGreener91/Waypoint/commit/666f4f4fd9fd7e875bb5bdf238f9d18db8398dfb))

# [1.10.0](https://github.com/TomGreener91/Waypoint/compare/v1.9.0...v1.10.0) (2026-12-22)

### Features

- per-instance branding with shared suite tokens (NFR-9) ([5e8c8d2](https://github.com/TomGreener91/Waypoint/commit/5e8c8d233f4a093b932810cfbf3ab851614a5569))

# [1.9.0](https://github.com/TomGreener91/Waypoint/compare/v1.8.1...v1.9.0) (2026-12-21)

### Features

- **shell:** align header, profile, and admin panel with Lumina ([30bf157](https://github.com/TomGreener91/Waypoint/commit/30bf1573642dd41d60668d64dc40b1c831243765))

## [1.8.1](https://github.com/TomGreener91/Waypoint/compare/v1.8.0...v1.8.1) (2026-12-18)

### Bug Fixes

- **ci:** default waypoint_ref to main instead of caller workflow_ref ([2298fc4](https://github.com/TomGreener91/Waypoint/commit/2298fc44decc44d13aa00096696a8c57b2c7cfe4))
- **ci:** resolve workflow_ref via github.workflow_ref in deploy-instance ([6456b4e](https://github.com/TomGreener91/Waypoint/commit/6456b4e5793e65a839f8a06c9631e3fbaaf30f3c))

# [1.8.0](https://github.com/TomGreener91/Waypoint/compare/v1.7.0...v1.8.0) (2026-12-18)

### Features

- **ui:** add footer version and update notification (VIEW-9) ([fc3447d](https://github.com/TomGreener91/Waypoint/commit/fc3447debc3abab3152b9aa71fa7020c568ffb6d))

# [1.7.0](https://github.com/TomGreener91/Waypoint/compare/v1.6.1...v1.7.0) (2026-12-18)

### Features

- **ci:** add reusable instance deploy workflow ([cd02286](https://github.com/TomGreener91/Waypoint/commit/cd022862b3006ace25691213b615346249592e29))

## [1.6.1](https://github.com/TomGreener91/Waypoint/compare/v1.6.0...v1.6.1) (2026-12-18)

### Bug Fixes

- **goals:** restore full page width on goal view to match navbar (VIEW-4) ([a2246d0](https://github.com/TomGreener91/Waypoint/commit/a2246d077a2dc520c2d6f634b9a71b3863a093c1))

# [1.6.0](https://github.com/TomGreener91/Waypoint/compare/v1.5.0...v1.6.0) (2026-12-18)

### Features

- **goals:** consolidate goal edit modals and refine inner page layout (GOAL-1, GOAL-7, VIEW-4) ([77d7b05](https://github.com/TomGreener91/Waypoint/commit/77d7b050407f9f3efb3091d190ab365306b3794b))

# [1.5.0](https://github.com/TomGreener91/Waypoint/compare/v1.4.2...v1.5.0) (2026-12-17)

### Features

- **goals:** promote description above criteria and refine criteria labels (GOAL-1, GOAL-7, VIEW-4) ([2e16586](https://github.com/TomGreener91/Waypoint/commit/2e16586980357f5bdf9b0955b3c3497551ecb704))

## [1.4.2](https://github.com/TomGreener91/Waypoint/compare/v1.4.1...v1.4.2) (2026-12-16)

### Bug Fixes

- **csp:** allow Cloud Functions origin in connect-src ([ac65b8f](https://github.com/TomGreener91/Waypoint/commit/ac65b8f40960908edfe5c3c579f4b1ace633a740))

## [1.4.1](https://github.com/TomGreener91/Waypoint/compare/v1.4.0...v1.4.1) (2026-12-16)

### Bug Fixes

- **seed:** use valid TEAMS values in strategy-sample.yaml ([e4f9d3a](https://github.com/TomGreener91/Waypoint/commit/e4f9d3af79e614071c9a90af315e0b2f6f16ab8f))

# [1.4.0](https://github.com/TomGreener91/Waypoint/compare/v1.3.0...v1.4.0) (2026-12-16)

### Features

- **auth:** use users/{uid}.isAdmin for admin access (ACC-5) ([bd17231](https://github.com/TomGreener91/Waypoint/commit/bd17231d697e3316a7382a160e00d06d7f1d0bfb))

# [1.3.0](https://github.com/TomGreener91/Waypoint/compare/v1.2.0...v1.3.0) (2026-12-16)

### Features

- **auth:** support admins/{uid} Firestore docs for admin access (ACC-5) ([6174ca3](https://github.com/TomGreener91/Waypoint/commit/6174ca376b127b15480ed05b633018ce74c04be1))

# [1.2.0](https://github.com/TomGreener91/Waypoint/compare/v1.1.1...v1.2.0) (2026-12-16)

### Features

- **auth,goals:** single owner picker, email sign-in, and admin users (ACC-1..5, GOAL-1) ([aa5c7dc](https://github.com/TomGreener91/Waypoint/commit/aa5c7dc1e426da3cfa86822bf6c5c9da6a7944ac))

## [1.1.1](https://github.com/TomGreener91/Waypoint/compare/v1.1.0...v1.1.1) (2026-12-16)

### Bug Fixes

- **release:** publish latest main changes ([41c954a](https://github.com/TomGreener91/Waypoint/commit/41c954a699791122f56c01c42228626d39bf706d))

# [1.1.0](https://github.com/TomGreener91/Waypoint/compare/v1.0.0...v1.1.0) (2026-11-27)

### Features

- **goals:** add 2026 Q4 seed, focused roadmaps, and inline editing UX (YEAR-1, EDIT-1, ROAD-1) ([550de52](https://github.com/TomGreener91/Waypoint/commit/550de52b6d7ec4591c70076f8c5f1aebbe4951a9))
- **goals:** add auto status, blocked flag, progress view, and user guide (ROLL-1, UPD-1, GOAL-9) ([82d9409](https://github.com/TomGreener91/Waypoint/commit/82d94098e19f646776aca66d52ad7911adb3159c))
- merge years, inline editing, progress view, and user guide ([98c8b40](https://github.com/TomGreener91/Waypoint/commit/98c8b40ec251a845a12bb2b26ecdc0d5163f88da))

# 1.0.0 (2026-11-03)

### Bug Fixes

- **ci:** install Functions deps before the health check lints them ([222173c](https://github.com/TomGreener91/Waypoint/commit/222173c0e98ac58a390b45b6085406af2d357d63))
- **ci:** sync package-lock with package.json ([41f3c52](https://github.com/TomGreener91/Waypoint/commit/41f3c527d33e54e92095a77821da94e7b8ec4db9))
- **hosting:** never cache index.html so deploys show at once (NFR-8) ([4bb8bb9](https://github.com/TomGreener91/Waypoint/commit/4bb8bb90c778e2bdebe1b421c533656259090cdd))
- **seed:** keep ticked tasks when re-seeding (GOAL-8) ([226dc96](https://github.com/TomGreener91/Waypoint/commit/226dc96226a94b79737a2b640e1cd4721dfdc47e))

### Features

- **auth:** dev-only sign-in-as buttons for emulator testing ([6bb3a2b](https://github.com/TomGreener91/Waypoint/commit/6bb3a2bd7b61c400ee06c88a438ee6fcc97139aa))
- **auth:** temporary guest sign-in for the live site (AUTH-5) ([414f5f8](https://github.com/TomGreener91/Waypoint/commit/414f5f8fd3165ab0a8a6522fce31acfe16c25800))
- **disciplines:** home page of disciplines; each discipline gets its own space (DISC-2, ROAD-1) ([140507d](https://github.com/TomGreener91/Waypoint/commit/140507d7ebdaf328d60535d52719f0a8210a824e))
- **disciplines:** related items on roadmaps and the tree (DISC-3) ([e004c5b](https://github.com/TomGreener91/Waypoint/commit/e004c5b0bd1d2339328295a73138ed260e431acf))
- **disciplines:** related items open under their row; link from the edit page (DISC-3) ([6b0851b](https://github.com/TomGreener91/Waypoint/commit/6b0851b627106dc2d63a8a053d020b9598ed1b5b))
- **disciplines:** six-pillar UX strategy draft; easier linking (DISC-1, DISC-3) ([340127c](https://github.com/TomGreener91/Waypoint/commit/340127c925309e97b5143a8a471578edc26cda66))
- **disciplines:** strategies per discipline with related items across them (DISC-1, DISC-2, DISC-3) ([8d6abfa](https://github.com/TomGreener91/Waypoint/commit/8d6abfa6a85fa2fa9e65e9b17e201701f09c6f77))
- **goals:** admins can delete mistakes with nothing below and no updates (GOAL-10) ([99a2a74](https://github.com/TomGreener91/Waypoint/commit/99a2a74afc1510fe5969de8dcfaa1f5c08f121e1))
- **goals:** config-driven hierarchy, roadmaps and the 2027 strategy seed ([32103b9](https://github.com/TomGreener91/Waypoint/commit/32103b9689ba460bc4bdeafa4ea203611f24a886))
- **goals:** every member can edit everything; wider pages (GOAL-2, AUTH-4) ([6219cbb](https://github.com/TomGreener91/Waypoint/commit/6219cbb986eb36548405372ad0859d3a7e85765a))
- **goals:** explain each type and apply types to the 2027 seed (GOAL-3) ([d193990](https://github.com/TomGreener91/Waypoint/commit/d193990322f87f59d2ccfe67f80950921e27de55))
- **goals:** link types devops and figma replace jira and github (GOAL-6) ([d5a3861](https://github.com/TomGreener91/Waypoint/commit/d5a3861622361a7988bf1f1be34262686beed1f2))
- **goals:** more key result and action types (GOAL-3) ([2273862](https://github.com/TomGreener91/Waypoint/commit/22738622fca1272e9b8bdd5460a5377c4de29dc3))
- **goals:** multiple owners and teams; double-click to open; aligned tree columns ([56f4736](https://github.com/TomGreener91/Waypoint/commit/56f473669e63652380e48c2dca944244137b4f8c))
- **goals:** outline numbers worked out from position; reorder (GOAL-3, GOAL-11) ([906af01](https://github.com/TomGreener91/Waypoint/commit/906af01d14707c36f609ab7e6d434d483d0155c7))
- **goals:** rename the spike action type to rapid prototype (GOAL-3) ([ff93b47](https://github.com/TomGreener91/Waypoint/commit/ff93b47272f9fcaad6d0380d75c69d064b8d3a32))
- **goals:** sign-in, strategy tree and goal editing (M1) ([9c9b717](https://github.com/TomGreener91/Waypoint/commit/9c9b717279f6d1efe8aa10f3917ce1c539a613bb))
- **goals:** type registry with a dropdown, level tags and readable controls (GOAL-3) ([dc0d0af](https://github.com/TomGreener91/Waypoint/commit/dc0d0af920acdacb7fd2feb52734869cbba1e85f))
- **goals:** updates, comments and automatic roll-up (M2) ([494ce81](https://github.com/TomGreener91/Waypoint/commit/494ce813ead8004125258835c71979e2d9fd3a9e))
- **roadmaps:** lay roadmaps out by quarter; one roadmap per item (ROAD-1, ROAD-2, VIEW-6) ([d652966](https://github.com/TomGreener91/Waypoint/commit/d652966a49e75b65029cf0392a3f689c34a0c98b))
- **seed:** placeholder owner profiles for a live project (GOAL-8) ([7994cbf](https://github.com/TomGreener91/Waypoint/commit/7994cbfe55dbb40ecdb00e5c8bbb5748f99463da))
- **ui:** survey-chart redesign with roadmap route and pillar overview ([5a03960](https://github.com/TomGreener91/Waypoint/commit/5a0396074efc2d1d71fae096d296739838c036fd))
