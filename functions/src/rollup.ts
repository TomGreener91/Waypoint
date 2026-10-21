// Pure roll-up logic (ROLL-1, ROLL-2). No Firebase imports; unit-tested in tests/rollup.test.ts.
import type { GoalKind, GoalTask, GoalType, Metric, Status } from './types.js';

const SEVERITY: Partial<Record<Status, number>> = { on_track: 1, at_risk: 2, off_track: 3 };

/** done, paused and cancelled don't take part in roll-up. */
export const isActive = (status: Status): boolean => status in SEVERITY;

/** The most severe active status (off_track > at_risk > on_track); on_track when none are active. */
export const worst = (statuses: Status[]): Status =>
  statuses.reduce<Status>(
    (acc, s) => ((SEVERITY[s] ?? 0) > (SEVERITY[acc] ?? 0) ? s : acc),
    'on_track',
  );

/**
 * ROLL-1: the worst of a goal's own status and its active children's rolled-up statuses.
 * A goal that is itself done, paused or cancelled keeps that status.
 */
export const rolledUpStatus = (own: Status, childRolledUp: Status[]): Status =>
  isActive(own) ? worst([own, ...childRolledUp]) : own;

const clamp = (min: number, max: number, n: number) => Math.min(max, Math.max(min, n));
const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (values: number[]) =>
  values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null;

/** GOAL-5: (current − baseline) / (target − baseline), clamped 0–100; works for 'decrease' too. */
export function metricProgress(m: Metric): number {
  if (m.target === m.baseline) {
    const reached = m.direction === 'increase' ? m.current >= m.target : m.current <= m.target;
    return reached ? 100 : 0;
  }
  return round1(clamp(0, 100, ((m.current - m.baseline) / (m.target - m.baseline)) * 100));
}

export interface ProgressGoal {
  kind: GoalKind;
  type: GoalType | null;
  status: Status;
  metric: Metric | null;
  tasks: GoalTask[];
}

export interface ProgressChild {
  kind: GoalKind;
  status: Status;
  progress: number | null;
}

/** Children that count: not cancelled, with progress. */
const counted = (children: ProgressChild[], kind: GoalKind) =>
  children
    .filter((c) => c.kind === kind && c.status !== 'cancelled' && c.progress !== null)
    .map((c) => c.progress as number);

/**
 * ROLL-2, following the strategy doc:
 * - action: 100 when done, else the share of its tasks done (0 with no tasks);
 * - key result: a quick-wins or measure type with a measure uses it; otherwise the
 *   mean of its actions, which is the share done when actions have no tasks;
 * - objective: mean of its key results (or of its actions when it has no key results);
 * - pillar: mean of its objectives. Cancelled children never count.
 */
// Key result types whose progress is their measure when they have one (TYPES in hierarchy.ts).
const METRIC_FIRST: string[] = ['quick_wins', 'measure'];

export function goalProgress(goal: ProgressGoal, children: ProgressChild[]): number | null {
  switch (goal.kind) {
    case 'action':
      if (goal.status === 'done') return 100;
      return goal.tasks.length
        ? round1((goal.tasks.filter((t) => t.done).length / goal.tasks.length) * 100)
        : 0;
    case 'key_result': {
      if (goal.metric && METRIC_FIRST.includes(goal.type ?? '')) return metricProgress(goal.metric);
      const fromActions = mean(counted(children, 'action'));
      return fromActions ?? (goal.metric ? metricProgress(goal.metric) : null);
    }
    case 'objective':
      return mean(counted(children, 'key_result')) ?? mean(counted(children, 'action'));
    case 'pillar':
      return mean(counted(children, 'objective'));
  }
}
