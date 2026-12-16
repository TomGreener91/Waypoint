# Strategy content

`seed/strategy-sample.yaml` is the sample strategy cycle for local development and testing. Re-seeding is idempotent via `slug` and preserves ticked tasks (DATA-1).

## Conventions

- **Hierarchy**: pillar > objective > key result > action, with tasks as a checklist on actions. The ID is the outline path: `2.3.1.4` = pillar 2, objective 3, key result 1, action 4.
- **Traceability**: every action, task, prototype, framework and research item traces up to a pillar through its key result. Progress rolls up.
- **Visible progress every quarter**: every objective lands something each quarter. Split long work into small actions rather than letting anything run for two or three quarters unseen.
- **Key result types**:
  - _Quick wins_: under 3 days each, picked up in gaps, can slide within the quarter.
  - _Project_: multi-week, a named owner, protected days, fortnightly updates.
  - _Research_: a time-boxed experiment with a hypothesis and exit criteria, ending in a go or no-go. Carries days like a project; fortnightly updates.
  - _Measure_: a number to baseline and track; monthly updates.
  - _Ongoing practice_: something the team keeps doing all year, such as quarterly playbacks.
- **Sizes** (rough days, projects and research): small under 8, medium 8 to 20, major over 20.
