# 2027 Master List: Development and UX

Draft for review. Dev strategy: 6 pillars, 18 objectives, 65 key results, 204 actions. Generated from `seed/strategy-2027.yaml` (the Dev pillars), which was generated from the strategy document. The UX and Vis strategies in the seed are not included here.

## How to edit this and feed it back

- Hierarchy: Pillar > Objective > Key result (KR) > Action. The ID is the path: `2.3.1.4` = pillar 2, objective 3, KR 1, action 4.
- Action line: `- [ ] ID Action text — *what the business sees* · Due quarter`
- KR line: `**ID KR text** — Type · Due quarter · ~days (projects and research) — *How we know: ...*`. Type is one of:
  - `Project`: multi-week, named owner, protected days, fortnightly updates.
  - `Research`: time-boxed experiment with a hypothesis and exit criteria, ending in a go or no-go; fortnightly updates.
  - `Quick wins`: actions under 3 days each, picked up in gaps.
  - `Measure`: a number to baseline and track; monthly updates.
  - `Ongoing practice`: something the team keeps doing all year, such as the quarterly team playbacks.
- To change something, edit the text in place. To add, use the next free ID. To remove, delete the line or prefix `DELETE:`. To flag a question, add `??` at the end.
- Optional per action: `@owner` after the due quarter.
- Open decisions are at the end (14).

---

# Pillar 1: Specialist partner

**Outcome by December:** Dev and UX are in every high-value pitch, with proof ready to show

## 1.1 Win work with proof, not promises

**Measure:** pitch library refreshed every quarter; demo environment at 99% uptime or better from Q2; rapid-response kit used on 2 pursuits by Q3.

**1.1.1 Pitch library v1 live, then refreshed** — Project · Q4 · ~10 days — _How we know: 10 or more items by Q1 (from 0); 2 more added by Q4_

- [ ] 1.1.1.1 Audit existing demos, reels and case-study clips and list the gaps — _Inventory of what we have and what is missing_ · Q1
- [ ] 1.1.1.2 Agree the library structure and tagging with business development — _Agreed structure_ · Q1
- [ ] 1.1.1.3 Publish pitch library v1 with at least 10 items — _Library live and shared_ · Q1
- [ ] 1.1.1.4 Add two new case studies or demos to the library — _Library refreshed_ · Q4
- [ ] 1.1.1.5 Review library use with business development and retire stale items — _Usage review notes_ · Q4

**1.1.2 Demo environment live on its own infrastructure** — Project · Q2 · ~4 days — _How we know: Live in Q1; uptime reported monthly from Q2_

- [ ] 1.1.2.1 Set up the demo environment on dedicated infrastructure, separate from client staging — _Demos run from a stable place_ · Q1
- [ ] 1.1.2.2 Add uptime monitoring and alerts to the demo environment — _Uptime figure reported monthly_ · Q2

**1.1.3 Rapid-response pitch kit used on live pursuits** — Project · Q3 · ~12 days — _How we know: Kit used on 2 live pursuits (from 0)_

- [ ] 1.1.3.1 Write the rapid-response pitch kit playbook: roles and a 5-day proof-of-concept plan — _One-page playbook agreed with business development_ · Q2
- [ ] 1.1.3.2 Build a reusable web proof-of-concept scaffold for pitches — _Scaffold ready to clone_ · Q2
- [ ] 1.1.3.3 Use the kit on a first live pursuit and capture lessons — _Pitch demo delivered, lessons note_ · Q3
- [ ] 1.1.3.4 Use the kit on a second pursuit and update the playbook — _Second demo, playbook v2_ · Q3

## 1.2 R&D that leads to something usable

**Measure:** 100% of R&D has a hypothesis and exit criteria; at least one team playback of R&D per quarter.

**1.2.1 Every research piece starts with a hypothesis and exit criteria** — Ongoing practice · Q1 — _How we know: 100% of R&D, from Q1_

- [ ] 1.2.1.1 Create the one-page R&D template: hypothesis, exit criteria, time-box — _Template in use_ · Q1
- [ ] 1.2.1.2 Set up a shared R&D sandbox: repository template, asset pipeline, benchmark log — _Sandbox ready for new research_ · Q1
- [ ] 1.2.1.3 Score the research backlog and agree the top four for 2027 — _Ranked list signed off_ · Q1

**1.2.2 R1 Cesium and Gaussian splatting decided** — Research · Q1 · ~10 days — _How we know: Go/no-go note signed off_

- [ ] 1.2.2.1 Close out R1 with a go/no-go note — _Decision and findings summary_ · Q1

**1.2.3 R2 WebGPU and WebGL showcase published** — Research · Q2 · ~10 days — _How we know: Demo plus benchmark table_

- [ ] 1.2.3.1 Complete R2 and publish benchmarks — _Demo plus benchmark table_ · Q2

**1.2.4 R3 Web AR decided** — Research · Q3 · ~12 days — _How we know: Prototype and go/no-go note_

- [ ] 1.2.4.1 Write the hypothesis and exit criteria for R3 — _Signed-off research plan_ · Q2
- [ ] 1.2.4.2 Prototype R3 and write the go/no-go note — _Prototype and decision_ · Q3

**1.2.5 R4 Electron and Capacitor packaging decided** — Research · Q4 · ~8 days — _How we know: Prototype and go/no-go note_

- [ ] 1.2.5.1 Complete R4 with a go/no-go note — _Prototype and decision_ · Q4

**1.2.6 R&D shared with the whole team every quarter** — Ongoing practice · Q4 — _How we know: 4 team playbacks held; findings library published_

- [ ] 1.2.6.1 Hold the Q1 team playback of R&D — _Team playback_ · Q1
- [ ] 1.2.6.2 Hold the Q2 team playback of R&D — _Team playback_ · Q2
- [ ] 1.2.6.3 Hold the Q3 team playback of R&D — _Team playback_ · Q3
- [ ] 1.2.6.4 Hold the Q4 team playback of R&D — _Team playback_ · Q4
- [ ] 1.2.6.5 Publish the R&D findings library: benchmarks and reusable components — _One searchable library_ · Q4

## 1.3 A clear immersive offer (Igloo, VR, AR)

**Measure:** platform guide published in Q1; Igloo showcase demo ready for pitches by Q4.

**1.3.1 "Which platform when" guide in use when scoping** — Quick wins · Q1 — _How we know: Guide v1 published and reviewed with Creative, Vis and business development_

- [ ] 1.3.1.1 Draft the "which platform when" matrix: Web, Unity, Unreal, Igloo, VR, AR — _Draft for review_ · Q1
- [ ] 1.3.1.2 Review the matrix with Creative, Vis and business development; publish v1 — _Guide used when scoping_ · Q1

**1.3.2 Igloo guidance pack published and checked on the real rig** — Project · Q3 · ~10 days — _How we know: 3 documents published; test report with defects logged_

- [ ] 1.3.2.1 Document Igloo wall setups and calibration steps — _Published doc_ · Q2
- [ ] 1.3.2.2 Document the Igloo content pipeline and performance targets — _Published doc_ · Q2
- [ ] 1.3.2.3 Write the Igloo install and test checklist — _Published checklist_ · Q2
- [ ] 1.3.2.4 Validate the guidance on a real rig and log defects — _Test report_ · Q3

**1.3.3 Igloo showcase demo in the pitch library** — Project · Q4 · ~15 days — _How we know: Demo built and walked through with business development_

- [ ] 1.3.3.1 Storyboard the Igloo showcase demo with Vis and Motion — _Agreed storyboard_ · Q3
- [ ] 1.3.3.2 Build the Igloo showcase demo — _Demo ready to run_ · Q4
- [ ] 1.3.3.3 Add the demo to the pitch library and walk business development through it — _Demo in the library_ · Q4

---

# Pillar 2: Build once, reuse

**Outcome by December:** New web, Unity and Unreal projects start from a maintained framework

## 2.1 Web starter and design system

**Measure:** at least 80% of new web projects start from the web starter by Q4 (baseline set in Q1); design system v2 released with 10 components by Q4.

**2.1.1 Starter use measured** — Measure · Q1 — _How we know: Baseline recorded in Q1; 80% of new web projects start from the starter by Q4_

- [ ] 2.1.1.1 Add "starter used?" to the kickoff template and record the baseline — _Baseline adoption figure_ · Q1

**2.1.2 Web starter refreshed and released as v1.0** — Project · Q2 · ~8 days — _How we know: Clean audit, setup guide, changelog and bundle budget in CI_

- [ ] 2.1.2.1 Upgrade web starter dependencies and clear audit warnings — _Clean audit_ · Q1
- [ ] 2.1.2.2 Refresh the web starter README and setup guide — _Setup guide_ · Q1
- [ ] 2.1.2.3 Add a changelog and versioning policy to the web starter — _Policy and first changelog_ · Q1
- [ ] 2.1.2.4 Add a bundle-size budget check to the web starter CI — _Oversized builds fail the check_ · Q2

**2.1.3 Design tokens shared with Figma and wired into the web starter** — Project · Q3 · ~14 days — _How we know: Token file v1; starter themed from tokens_

- [ ] 2.1.3.1 Audit the design system: component inventory and gap list — _Audit report_ · Q2
- [ ] 2.1.3.2 Define design tokens shared with Figma — _Token file v1_ · Q2
- [ ] 2.1.3.3 Wire the tokens into the web starter — _Starter themed from tokens_ · Q3

**2.1.4 Design system v2 released** — Project · Q4 · ~26 days — _How we know: 10 components built and tested; docs site live_

- [ ] 2.1.4.1 Design system v2: build and test the first 5 components — _Five released components_ · Q3
- [ ] 2.1.4.2 Design system v2: build and test the next 5 components — _Ten released components_ · Q4
- [ ] 2.1.4.3 Publish the design-system documentation site — _Live docs site_ · Q4

## 2.2 Unity starters

**Measure:** four Unity starters (XR, AR, Igloo, digital twin) each released with a README, sample scene and tested build by Q4.

**2.2.1 Unity base template released** — Project · Q1 · ~5 days — _How we know: One agreed baseline; template repo with a sample scene_

- [ ] 2.2.1.1 Agree the shared Unity project baseline: version, render pipeline, packages, folder layout — _One-page baseline_ · Q1
- [ ] 2.2.1.2 Build the Unity base project template from that baseline — _Template repo_ · Q1

**2.2.2 XR starter v1 released** — Project · Q2 · ~10 days — _How we know: Tested on 2 headsets; README_

- [ ] 2.2.2.1 XR starter: set up the project with OpenXR and a rig prefab — _Project opens and runs in headset_ · Q1
- [ ] 2.2.2.2 XR starter: add locomotion and interaction samples — _Sample scene_ · Q2
- [ ] 2.2.2.3 XR starter: write the README and test on two headsets — _Tested build, setup doc_ · Q2

**2.2.3 AR starter v1 released** — Project · Q3 · ~10 days — _How we know: Tested on iOS and Android; README_

- [ ] 2.2.3.1 AR starter: set up the project with AR Foundation — _Project builds to a device_ · Q2
- [ ] 2.2.3.2 AR starter: add plane detection and placement samples — _Sample scene_ · Q2
- [ ] 2.2.3.3 AR starter: write the README and test on iOS and Android — _Tested build, setup doc_ · Q3

**2.2.4 Igloo starter v1 released** — Project · Q3 · ~12 days — _How we know: Calibration sample and install notes_

- [ ] 2.2.4.1 Igloo starter: set up the multi-display project and camera rig — _Project runs on the Igloo layout_ · Q2
- [ ] 2.2.4.2 Igloo starter: add calibration and warping settings — _Calibration sample_ · Q3
- [ ] 2.2.4.3 Igloo starter: write the README and install notes — _Setup doc_ · Q3

**2.2.5 Digital twin starter v1 released** — Project · Q4 · ~12 days — _How we know: Sample data adapter and Cesium sample; README_

- [ ] 2.2.5.1 Twin starter: set up the project with a data adapter interface — _Project with sample data adapter_ · Q3
- [ ] 2.2.5.2 Twin starter: add the Cesium terrain and map sample — _Sample scene_ · Q4
- [ ] 2.2.5.3 Twin starter: write the README and test — _Tested build, setup doc_ · Q4

## 2.3 Unreal framework

**Measure:** Unreal framework v1.0 released by Q3, v1.1 by Q4, and used to start one real project by Q4.

**2.3.1 Unreal framework v1.0 released (foundation)** — Project · Q3 · ~25 days — _How we know: Base project, camera system, layer system, master materials and lighting rigs_

- [ ] 2.3.1.1 Agree the Unreal framework scope and engine version policy — _One-page scope_ · Q2
- [ ] 2.3.1.2 Create the base Unreal project with plugins, folder layout and naming rules — _Template repo_ · Q2
- [ ] 2.3.1.3 Build the camera system — _Camera system sample_ · Q3
- [ ] 2.3.1.4 Build the layer system — _Layer system sample_ · Q3
- [ ] 2.3.1.5 Add master materials and a material instance library — _Material library_ · Q3
- [ ] 2.3.1.6 Add reusable lighting rigs — _Lighting presets_ · Q3
- [ ] 2.3.1.7 Release framework v1.0 with a README and changelog — _v1.0 tag_ · Q3

**2.3.2 Unreal framework v1.1 released (interface and budgets)** — Project · Q4 · ~12 days — _How we know: CommonUI starter, performance budgets and setup guide_

- [ ] 2.3.2.1 Add a CommonUI starter with input handling — _UI sample_ · Q4
- [ ] 2.3.2.2 Add performance budgets and a profiling checklist — _Budget doc_ · Q4
- [ ] 2.3.2.3 Write the full setup guide — _Setup guide_ · Q4
- [ ] 2.3.2.4 Release framework v1.1 with a changelog — _v1.1 tag_ · Q4

**2.3.3 Framework used to start one real project** — Project · Q4 · ~5 days — _How we know: Pilot project started; feedback logged_

- [ ] 2.3.3.1 Start one real project from the framework and log feedback — _Pilot project started_ · Q4

## 2.4 Automate the repeat work

**Measure:** hours saved logged monthly from Q1; scaffold command, CI templates and build server running by Q4. Decision needed: what share is reinvested in R&D and polish (proposal: half).

**2.4.1 Time saved by automation is measured** — Measure · Q4 — _How we know: Hours saved logged monthly from Q1; year-end report_

- [ ] 2.4.1.1 Log the top 10 repeat tasks and estimate hours spent on each — _Ranked list_ · Q1
- [ ] 2.4.1.2 Start the monthly hours-saved log — _First monthly figure_ · Q1
- [ ] 2.4.1.3 Report year-end hours saved and agree what is reinvested — _Savings report_ · Q4

**2.4.2 New projects scaffolded by one command with shared CI templates** — Project · Q2 · ~8 days — _How we know: Scaffold command and web CI templates in use_

- [ ] 2.4.2.1 Automate project scaffolding from the starters with a single command — _Scaffold command_ · Q2
- [ ] 2.4.2.2 Add shared CI templates for web builds and checks — _CI template_ · Q2

**2.4.3 Unity and Unreal builds run automatically** — Project · Q4 · ~15 days — _How we know: First automated Unity build in Q3; Unreal nightly builds in Q4_

- [ ] 2.4.3.1 Plan the Unity and Unreal build server: requirements and cost — _Costed proposal_ · Q2
- [ ] 2.4.3.2 Stand up the build server and run the first automated Unity build — _Build server live_ · Q3
- [ ] 2.4.3.3 Add automated Unreal builds and artefact storage — _Nightly builds_ · Q4

---

# Pillar 3: Visible quality

**Outcome by December:** Every project has a quality scorecard the business can read

## 3.1 A quality scorecard for every project

**Measure:** scorecard on 100% of projects reaching Beta by Q4; at least 90% of builds pass the release-candidate gate without a hotfix.

**3.1.1 Scorecard and gate checklists defined for all three platforms** — Quick wins · Q2 — _How we know: Scorecard format; checklists for web, Unity and Unreal_

- [ ] 3.1.1.1 Define the one-page quality scorecard: performance, accessibility, security, code review, gate results — _Agreed scorecard format_ · Q1
- [ ] 3.1.1.2 Name the data source and owner for each scorecard line — _Source list_ · Q1
- [ ] 3.1.1.3 Write Discovery and Alpha gate checklists for web — _Checklists in use_ · Q1
- [ ] 3.1.1.4 Write Beta and release-candidate gate checklists for web — _Checklists in use_ · Q1
- [ ] 3.1.1.5 Write gate checklists for Unity — _Unity checklists_ · Q2
- [ ] 3.1.1.6 Write gate checklists for Unreal — _Unreal checklists_ · Q2

**3.1.2 Scorecard piloted and revised** — Project · Q3 · ~10 days — _How we know: 2 live projects scored; scorecard v2_

- [ ] 3.1.2.1 Create the scorecard template in the project folder — _Template ready to copy_ · Q2
- [ ] 3.1.2.2 Pilot the scorecard on a first live project — _One completed scorecard_ · Q3
- [ ] 3.1.2.3 Pilot the scorecard on a second live project — _Second completed scorecard_ · Q3
- [ ] 3.1.2.4 Review pilot feedback and revise the scorecard — _Scorecard v2_ · Q3

**3.1.3 Scorecard on every project reaching Beta** — Quick wins · Q4 — _How we know: 100% of Beta projects; summary in the monthly team playback_

- [ ] 3.1.3.1 Include a scorecard summary in the monthly team playback — _Regular quality report_ · Q4
- [ ] 3.1.3.2 Complete a scorecard on every project reaching Beta — _100% coverage figure_ · Q4

## 3.2 Accessibility and performance by default

**Measure:** 100% of production web builds pass automated accessibility and performance checks by Q2; zero accessibility regressions past staging; spatial checklist used on every real-time build from Q3.

**3.2.1 Automated accessibility and performance checks on production web builds** — Project · Q1 · ~6 days — _How we know: 100% of builds checked in CI; failing checks block a pull request_

- [ ] 3.2.1.1 Add automated accessibility checks to the web starter CI — _Failing checks block a pull request_ · Q1
- [ ] 3.2.1.2 Add automated performance checks with a Lighthouse budget — _Budget enforced in CI_ · Q1

**3.2.2 Spatial accessibility checklist v1 published** — Quick wins · Q2 — _How we know: Unity and Unreal checklists_

- [ ] 3.2.2.1 Publish the spatial accessibility checklist v1 for Unity — _Unity checklist_ · Q2
- [ ] 3.2.2.2 Publish the spatial accessibility checklist v1 for Unreal — _Unreal checklist_ · Q2

**3.2.3 Shared accessible components audited and fixed** — Project · Q3 · ~12 days — _How we know: Audit report; fix list closed_

- [ ] 3.2.3.1 Audit shared accessible components: modals, tabs, forms, navigation — _Audit results and fix list_ · Q2
- [ ] 3.2.3.2 Fix the issues from the component audit — _Fix list closed_ · Q3

**3.2.4 Unreal keyboard and gamepad navigation prototyped** — Project · Q3 · ~8 days — _How we know: Working prototype and findings_

- [ ] 3.2.4.1 Prototype Unreal keyboard and gamepad navigation using CommonUI — _Working prototype_ · Q3
- [ ] 3.2.4.2 Write up the Unreal navigation findings and add them to the framework — _Findings note_ · Q3

**3.2.5 Assistive-technology session run on a live product** — Project · Q4 · ~8 days — _How we know: Session report; fixes closed_

- [ ] 3.2.5.1 Plan an assistive-technology usability session on one live product — _Session plan and recruits_ · Q3
- [ ] 3.2.5.2 Run the assistive-technology session and report — _Session report_ · Q4
- [ ] 3.2.5.3 Raise and close the fixes from the session — _Fixes closed_ · Q4

---

# Pillar 4: One delivery team

**Outcome by December:** Dev, UX, Vis and Creative run one process, from joint discovery to retro

## 4.1 Joint discovery and clear ownership

**Measure:** joint discovery on 100% of complex projects from Q2; UX lead retained through Beta on 100% of projects.

**4.1.1 Joint discovery on complex projects** — Ongoing practice · Q2 — _How we know: Kickoff template in use; 100% of complex projects from Q2_

- [ ] 4.1.1.1 Create a joint discovery kickoff template: runtime budgets, pre-mortem, starter used — _Template ready_ · Q1
- [ ] 4.1.1.2 Run joint discovery on the first complex project — _Discovery held, notes shared_ · Q2

**4.1.2 Decision owners and the UX-cut protocol agreed** — Quick wins · Q2 — _How we know: Responsibility matrix and signed-off protocol_

- [ ] 4.1.2.1 Draft a one-page responsibility matrix with a decision owner per project phase — _Draft matrix_ · Q1
- [ ] 4.1.2.2 Review and sign off the responsibility matrix — _Agreed matrix_ · Q1
- [ ] 4.1.2.3 Draft the protocol for when UX or accessibility can be cut, and who decides — _Draft protocol_ · Q2
- [ ] 4.1.2.4 Sign off the protocol with Dev, UX and Creative leads — _Signed-off protocol_ · Q2

**4.1.3 A retro after every major launch** — Ongoing practice · Q4 — _How we know: Retro template; first retro in Q3; actions reviewed in Q4_

- [ ] 4.1.3.1 Create the post-launch retro template and action log — _Template ready_ · Q2
- [ ] 4.1.3.2 Hold the first post-launch retro and log the actions — _Retro notes and action log_ · Q3
- [ ] 4.1.3.3 Review retro actions and report what changed — _Retro review_ · Q4

**4.1.4 Common lexicon in use** — Quick wins · Q3 — _How we know: Around 30 shared terms published_

- [ ] 4.1.4.1 Draft the common lexicon: around 30 shared terms — _Draft glossary_ · Q3
- [ ] 4.1.4.2 Publish common lexicon v1 — _Shared glossary_ · Q3

## 4.2 Leaner scoping and better handoffs

**Measure:** standard-brief scoping within 48 hours by Q3 (baseline set in Q1); delivered hours within 15% of quote by Q4 (baseline set in Q1).

**4.2.1 Scoping and estimate baselines recorded** — Measure · Q1 — _How we know: Scoping time and estimate versus actual for the last 10 projects_

- [ ] 4.2.1.1 Baseline scoping time on the last 10 projects — _Scoping baseline_ · Q1
- [ ] 4.2.1.2 Baseline estimate versus actual hours on the last 10 projects — _Estimate accuracy baseline_ · Q1

**4.2.2 Standard briefs scoped within 48 hours** — Measure · Q3 — _How we know: 48 hours by Q3 (baseline set in Q1)_

- [ ] 4.2.2.1 Define the complexity and risk score — _Scoring guide_ · Q2
- [ ] 4.2.2.2 Create the lean scoping template using the score — _Template ready_ · Q2
- [ ] 4.2.2.3 Create a standard requirements brief for Dev and UX intake — _Brief template_ · Q2
- [ ] 4.2.2.4 Pilot the scoping template and brief on three new briefs — _Pilot feedback_ · Q3

**4.2.3 Handoffs run live and delivered hours tracked against quotes** — Quick wins · Q4 — _How we know: Delivered hours within 15% of quote by Q4 (baseline set in Q1); 2 live handoffs_

- [ ] 4.2.3.1 Create the Dev and UX handoff checklist — _Checklist in use_ · Q3
- [ ] 4.2.3.2 Run a live handoff session on the first project — _Session held, notes shared_ · Q3
- [ ] 4.2.3.3 Run a live handoff session on the second project — _Session held, notes shared_ · Q4
- [ ] 4.2.3.4 Compare scoping time and estimate accuracy with the baselines and report — _Before and after report_ · Q4

## 4.3 Dev, UX and Vis as one connected core

**Measure:** a Vis lead joins joint discovery on 100% of real-time projects from Q2; shared asset spec v2 in use on every real-time project by Q4.

**4.3.1 Vis joins discovery and review** — Ongoing practice · Q2 — _How we know: Vis lead in joint discovery on 100% of real-time projects from Q2_

- [ ] 4.3.1.1 Map today's handoffs between Vis, UX and Dev: where designs, assets and builds change hands — _Handoff map_ · Q1
- [ ] 4.3.1.2 Add Vis to the kickoff template and the responsibility matrix — _Updated template and matrix_ · Q1
- [ ] 4.3.1.3 Have a Vis lead join joint discovery on complex projects — _Vis present at discovery_ · Q2
- [ ] 4.3.1.4 Set a shared review point where UX, Vis and Dev check designs and assets before build — _Review point in the project plan_ · Q2

**4.3.2 Shared asset spec and library in use** — Project · Q4 · ~20 days — _How we know: Spec v2 in use on every real-time project by Q4_

- [ ] 4.3.2.1 Agree a shared asset spec for Vis output into real-time builds: formats, naming, polygon and texture budgets — _Asset spec v1_ · Q1
- [ ] 4.3.2.2 Set up a shared asset library with versioning — _Library live_ · Q2
- [ ] 4.3.2.3 Pilot the asset spec on one real-time project — _Pilot project and feedback_ · Q3
- [ ] 4.3.2.4 Pair a Vis artist with a developer on one asset optimisation pass — _Before and after asset sizes_ · Q3
- [ ] 4.3.2.5 Review the pilot and publish asset spec v2 — _Asset spec v2_ · Q4

**4.3.3 Asset budgets on the quality scorecard** — Quick wins · Q4 — _How we know: Scorecard line live for real-time projects_

- [ ] 4.3.3.1 Add asset budget checks to the quality scorecard for real-time projects — _Scorecard line added_ · Q4

---

# Pillar 5: Capability and growth

**Outcome by December:** No core stack depends on one person

## 5.1 Skills coverage with no single points of failure

**Measure:** every core stack (Vue, Unity, Unreal, cloud and GIS) has at least two people able to deliver it by Q4.

**5.1.1 Skills matrix baselined and re-run** — Measure · Q4 — _How we know: Baseline in Q1; before and after report in Q4_

- [ ] 5.1.1.1 Build the skills matrix across the core stacks and accessibility — _Matrix with a clear baseline_ · Q1
- [ ] 5.1.1.2 Re-run the skills matrix — _New matrix_ · Q4
- [ ] 5.1.1.3 Report the movement since the baseline — _Before and after comparison_ · Q4

**5.1.2 No single points of failure in the core stacks** — Measure · Q4 — _How we know: Every core stack has 2 or more people able to deliver it by Q4_

- [ ] 5.1.2.1 List every single-person dependency — _Dependency list_ · Q1
- [ ] 5.1.2.2 Agree a cover plan for each dependency — _One-page plan_ · Q1
- [ ] 5.1.2.3 Start a monthly cross-stack pairing rota — _Rota running_ · Q2
- [ ] 5.1.2.4 Check mid-year progress against the cover plan — _Progress note_ · Q3

**5.1.3 Internal Unreal guide published** — Project · Q2 · ~6 days — _How we know: Guide v1_

- [ ] 5.1.3.1 Write the internal Unreal guide v1 — _Guide published_ · Q2

**5.1.4 Three lunch-and-learns delivered** — Quick wins · Q3 — _How we know: Unreal basics; cloud and GIS; Unity for web developers_

- [ ] 5.1.4.1 Run lunch-and-learn 1: Unreal basics — _Session held_ · Q2
- [ ] 5.1.4.2 Run lunch-and-learn 2: cloud and GIS basics — _Session held_ · Q3
- [ ] 5.1.4.3 Run lunch-and-learn 3: Unity for web developers — _Session held_ · Q3

## 5.2 Shared knowledge across disciplines

**Measure:** knowledge hub live in Q1; one cross-team session each quarter from Q2.

**5.2.1 Knowledge hub live** — Quick wins · Q1 — _How we know: Live in Q1 with the first 10 entries_

- [ ] 5.2.1.1 Agree the knowledge hub structure — _Agreed structure_ · Q1
- [ ] 5.2.1.2 Add the first 10 entries to the hub — _Hub live_ · Q1

**5.2.2 Cross-team sessions each quarter** — Ongoing practice · Q4 — _How we know: One session each quarter from Q2_

- [ ] 5.2.2.1 Run a "how dev works" session for Creative, Vis, Motion and PM — _Session held, slides shared_ · Q2
- [ ] 5.2.2.2 Write a one-page guide on why estimates take the time they do — _Shared guide_ · Q2
- [ ] 5.2.2.3 Run a "how Vis and Motion work" session for Dev — _Session held, slides shared_ · Q3
- [ ] 5.2.2.4 Run the Q4 cross-team session — _Session held_ · Q4

**5.2.3 Standards and onboarding built on the starters** — Quick wins · Q4 — _How we know: Blueprint standard published; onboarding checklist tested_

- [ ] 5.2.3.1 Draft standards for logic built by non-developers: Blueprint naming and review — _Draft standard_ · Q3
- [ ] 5.2.3.2 Publish the Blueprint standard — _One-page standard_ · Q4
- [ ] 5.2.3.3 Draft the new-joiner onboarding checklist built on the starters — _Draft checklist_ · Q4
- [ ] 5.2.3.4 Test the checklist by setting up each starter from scratch — _Checklist ready for the next hire_ · Q4

---

# Pillar 6: AI-enabled development

**Outcome by December:** AI is a safe, measured part of how we build, cutting the time spent writing code by hand

## 6.1 Skills for building with AI

**Measure:** every developer and UX specialist trained by Q3; self-rated confidence up from the Q1 survey baseline by Q4.

**6.1.1 AI skills baseline and approved tools agreed** — Quick wins · Q2 — _How we know: Survey done; approved tool list; skills target per person_

- [ ] 6.1.1.1 Survey the team on current AI tool use, confidence and blockers — _Survey results_ · Q1
- [ ] 6.1.1.2 Agree the approved tools and what each is for — _Approved tool list_ · Q1
- [ ] 6.1.1.3 Set a skills target per person and a training plan — _Training plan_ · Q2

**6.1.2 Every developer trained on a hands-on AI workflow** — Quick wins · Q3 — _How we know: 4 workshops delivered; each developer attends at least 3_

- [ ] 6.1.2.1 Run workshop 1: prompting and context for code — _Session held, notes shared_ · Q2
- [ ] 6.1.2.2 Run workshop 2: agentic coding, reviewing AI output and debugging with AI — _Session held, notes shared_ · Q2
- [ ] 6.1.2.3 Run workshop 3: AI for Unity and Unreal projects — _Session held, notes shared_ · Q3
- [ ] 6.1.2.4 Run workshop 4: AI for UX research, handoff and accessibility checks — _Session held, notes shared_ · Q3

**6.1.3 Shared prompt and skills library in use** — Project · Q4 · ~6 days — _How we know: First 10 proven prompts and skills; pruned each quarter_

- [ ] 6.1.3.1 Set up a shared library for prompts, project instructions and agent skills — _Library live_ · Q2
- [ ] 6.1.3.2 Add the first 10 proven prompts and skills for Vue, Unity and Unreal — _Ten entries_ · Q3
- [ ] 6.1.3.3 Name an owner and prune the library each quarter — _Review routine in place_ · Q4

**6.1.4 AI practice shared every month** — Ongoing practice · Q4 — _How we know: Monthly show-and-tell; skills reassessed in Q4_

- [ ] 6.1.4.1 Start a monthly AI show-and-tell that covers failures as well as wins — _First session held_ · Q2
- [ ] 6.1.4.2 Publish a "what worked and what failed" digest — _Shared digest_ · Q3
- [ ] 6.1.4.3 Reassess skills against the Q2 targets — _Before and after comparison_ · Q4
- [ ] 6.1.4.4 Set AI skills targets for next year — _Targets agreed_ · Q4

## 6.2 Rapid prototyping and better decisions

**Measure:** the rapid prototype method used on at least 2 live pursuits or discovery phases by Q4, with time to first prototype measured against the usual route.

**6.2.1 Rapid prototype method used on pitches and discovery** — Project · Q4 · ~12 days — _How we know: Playbook and kit ready; used on live work; time saved measured_

- [ ] 6.2.1.1 Write the one-day and one-week AI prototype playbook: scope, tools, throwaway rules — _Playbook agreed_ · Q1
- [ ] 6.2.1.2 Add AI agent setup and starter prompts to the pitch proof-of-concept scaffold (1.1.3.2) — _Scaffold ready to clone_ · Q2
- [ ] 6.2.1.3 Run a rapid prototype sprint on a live pursuit or discovery phase — _Prototype shown to the client or team_ · Q2
- [ ] 6.2.1.4 Review the sprint and measure time saved against the usual route — _Review note_ · Q3
- [ ] 6.2.1.5 Add the prototyping method to the joint discovery kickoff template — _Updated template_ · Q4

**6.2.2 AI-assisted research and decisions recorded on projects** — Quick wins · Q4 — _How we know: Decision log and research routine used on 2 live projects_

- [ ] 6.2.2.1 Create a decision log template: options, AI input, human decision, reason — _Template ready_ · Q2
- [ ] 6.2.2.2 Set up an AI-assisted research routine: sources, citation check, summary — _Routine documented_ · Q3
- [ ] 6.2.2.3 Agree how AI is used in user research and synthesis, including consent and data rules — _Agreed approach with UX_ · Q3
- [ ] 6.2.2.4 Use the routine and the decision log on two live projects and record time saved — _Two projects, time saved_ · Q4

## 6.3 Guidelines, gotchas and human in the loop

**Measure:** guidelines published in Q1; from Q2, 100% of AI-assisted pull requests marked and reviewed by a person; no secrets or licence problems found in release candidates.

**6.3.1 AI use guidelines v1 published** — Quick wins · Q1 — _How we know: Approved tools, data rules and allowed tasks signed off and briefed to the whole team_

- [ ] 6.3.1.1 Draft the AI use guidelines: approved tools, allowed tasks, tasks that need approval — _Draft guidelines_ · Q1
- [ ] 6.3.1.2 Agree what client and project data may go into which AI tools, checking client contracts — _Data rules_ · Q1
- [ ] 6.3.1.3 Review the draft with leadership and IT — _Review notes_ · Q1
- [ ] 6.3.1.4 Publish guidelines v1 and brief the whole team — _Guidelines live_ · Q1

**6.3.2 Human-in-the-loop review rules applied** — Project · Q4 · ~10 days — _How we know: Rules in the pull request template and gate checklists; piloted on 2 projects; v2 published_

- [ ] 6.3.2.1 Define the review rules: what AI can do alone, what needs a person's review, what needs senior sign-off — _Rules v1_ · Q1
- [ ] 6.3.2.2 Add an AI-assisted marker and checklist to the pull request template — _Template updated_ · Q2
- [ ] 6.3.2.3 Add AI checks to the gate checklists: licences, secrets, tests, accessibility — _Gate checklists updated_ · Q2
- [ ] 6.3.2.4 Pilot the review rules on two live projects and adjust — _Pilot feedback_ · Q3
- [ ] 6.3.2.5 Publish review rules v2 — _Rules v2_ · Q4

**6.3.3 Gotchas library maintained** — Ongoing practice · Q4 — _How we know: Log covers web, Unity, Unreal, UX and accessibility_

- [ ] 6.3.3.1 Start the gotchas log: invented APIs, outdated patterns, licence and secrets risks — _Log live_ · Q1
- [ ] 6.3.3.2 Add Unity and Unreal gotchas — _Log updated_ · Q2
- [ ] 6.3.3.3 Add UX and accessibility gotchas — _Log updated_ · Q4

**6.3.4 Security checks on AI-generated code run automatically** — Project · Q4 · ~10 days — _How we know: Secret, dependency and static checks in the starter CI; one security review closed_

- [ ] 6.3.4.1 Add secret scanning and dependency checks to the starter CI — _Checks in CI_ · Q2
- [ ] 6.3.4.2 Add static security analysis to the starter CI — _Checks in CI_ · Q3
- [ ] 6.3.4.3 Run a security review of one AI-assisted project and record the findings — _Review report_ · Q3
- [ ] 6.3.4.4 Fix the findings and update the guidelines — _Findings closed_ · Q4

## 6.4 Faster, more polished delivery, measured

**Measure:** lead time, time to first prototype, review time and defects after release reported every quarter from Q2. The target for time saved is set after the Q1 baselines (decision 13).

**6.4.1 Efficiency measured every quarter** — Measure · Q4 — _How we know: Baseline in Q1; reports in Q2, Q3 and Q4_

- [ ] 6.4.1.1 Agree the measures: lead time, time to first prototype, review time, defects after release — _Measures agreed_ · Q1
- [ ] 6.4.1.2 Record the baseline for each measure from the last 10 projects — _Baseline report_ · Q1
- [ ] 6.4.1.3 Publish the Q2 efficiency report — _Report_ · Q2
- [ ] 6.4.1.4 Publish the Q3 efficiency report — _Report_ · Q3
- [ ] 6.4.1.5 Publish the year-end efficiency report and set next year's targets — _Report and targets_ · Q4

**6.4.2 AI tooling built into the starters and CI** — Project · Q4 · ~15 days — _How we know: Agent context files, AI test generation and first-pass review in place_

- [ ] 6.4.2.1 Add agent instructions and project context files to the web starter — _Starter updated_ · Q2
- [ ] 6.4.2.2 Add the same context files to the Unity base template and the Unreal framework — _Templates updated_ · Q3
- [ ] 6.4.2.3 Add AI-assisted test generation to the web starter CI — _Tests drafted automatically_ · Q3
- [ ] 6.4.2.4 Set up first-pass AI code review on pull requests, with human approval still required — _Review comments on pull requests_ · Q3
- [ ] 6.4.2.5 Add AI-drafted release notes to the CI templates — _Release notes drafted automatically_ · Q4

**6.4.3 AI spend tracked against time saved** — Measure · Q2 — _How we know: Budget agreed in Q1; tracked monthly from Q2_

- [ ] 6.4.3.1 Agree the AI tool budget and who owns the licences — _Budget and owner_ · Q1
- [ ] 6.4.3.2 Track spend and usage monthly against hours saved — _Monthly figure_ · Q2

---

# Decisions needed before sign-off

| #   | Decision                                                                                                    | Proposal                                                                                                               | Where            |
| --- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | Who owns each action                                                                                        | One owner per action, suggested by specialism and confirmed in review                                                  | All              |
| 2   | Q1 capacity: 51 actions across six pillars                                                                  | Keep if the team agrees; otherwise move up to ten to Q2, starting with Pillar 4 and 5 quick wins                       | Q1 actions       |
| 3   | What 2026 already delivered                                                                                 | Score the 2026 strategy as done, partial or not started; carry forward only what is open                               | All              |
| 4   | Share of saved hours reinvested in R&D and polish                                                           | Half                                                                                                                   | 2.4.1.2          |
| 5   | Who decides when UX or accessibility can be cut                                                             | Dev lead and UX lead, with the project's Creative lead; written into the protocol                                      | 4.1.2.3, 4.1.2.4 |
| 6   | Targets with no baseline yet: 48-hour scoping, 15% estimate accuracy, 80% starter use                       | Keep as drafts and confirm after the Q1 baselines                                                                      | 4.2.1, 2.1.1     |
| 7   | Status of the Cesium Gaussian splatting proposal                                                            | Confirm whether it is approved; if not, replace KR 1.2.2 with the next backlog item                                    | 1.2.2            |
| 8   | UX evidence is missing from 2027: journey mapping before development, early analytics, AI-assisted research | Add objective 4.4 "Design with evidence" with about 10 actions                                                         | New 4.4          |
| 9   | Which starters to build in 2027                                                                             | All five (base, XR, AR, Igloo, twin) plus Unreal; drop the twin starter first if capacity is short                     | 2.2.5            |
| 10  | Which four research pieces to schedule                                                                      | R1 to R4; confirm the ranking                                                                                          | 1.2.1.3          |
| 11  | Project sizing and protected time: 34 projects, roughly 375 days (rough sizing)                             | Confirm sizes and agree how many days a month each project owner can protect                                           | Projects         |
| 12  | What goes in each Unreal framework release                                                                  | Camera, layer, materials and lighting in v1.0; CommonUI, budgets and setup guide in v1.1; confirm with the Unreal lead | 2.3.1, 2.3.2     |
| 13  | The AI efficiency target: what counts as a significant cut in hand-written code and lead time               | Agree the numbers in Q2 once the Q1 baselines exist                                                                    | 6.4.1            |
| 14  | Which AI tools are approved and what client data may go into them                                           | Leadership and IT confirm before guidelines v1 is published; client contracts checked first                            | 6.3.1.2          |
