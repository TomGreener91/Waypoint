// Pure roll-up logic (STAT-2, STAT-4, STAT-5). No Firebase imports; unit-tested in tests/rollup.test.ts.
import type { GoalKind, GoalTask, GoalType, Metric, Status, StatusOverride } from './types.js';

const SEVERITY: Partial<Record<Status, number>> = {
  on_track: 1,
  at_risk: 2,
  off_track: 3,
  blocked: 4,
};

/** done, paused and cancelled don't take part in roll-up. */
export const isActive = (status: Status): boolean => status in SEVERITY;

/** The most severe active status (blocked > off_track > at_risk > on_track), else on_track. */
export const worst = (statuses: Status[]): Status =>
  statuses.reduce<Status>(
    (acc, s) => ((SEVERITY[s] ?? 0) > (SEVERITY[acc] ?? 0) ? s : acc),
    'on_track',
  );

/**
 * STAT-4: the worst of a goal's own status and its active children's rolled-up statuses.
 * A goal that is itself done, paused or cancelled keeps that status.
 */
export const rolledUpStatus = (own: Status, childRolledUp: Status[]): Status =>
  isActive(own) ? worst([own, ...childRolledUp]) : own;

const DAY_MS = 86_400_000;

/**
 * STAT-2, STAT-3: computes a goal's own status automatically from progress and due date unless
 * an explicit override ('blocked' | 'paused' | 'cancelled') is active.
 */
export function autoStatus(
  goal: ProgressGoal & { statusOverride?: StatusOverride; dueEndMs?: number | null },
  progress: number | null,
  now = Date.now(),
): Status {
  const ov = goal.statusOverride;
  if (ov === 'blocked') return 'blocked';
  if (ov === 'paused') return 'paused';
  if (ov === 'cancelled') return 'cancelled';

  const hasTasks = goal.kind === 'action' && goal.tasks.length > 0;
  if (hasTasks && progress === 100) return 'done';
  if (!hasTasks && goal.kind === 'action' && goal.status === 'done') return 'done';
  if (goal.kind !== 'action' && progress === 100) return 'done';

  const pct = progress ?? 0;
  if (goal.dueEndMs && pct < 100) {
    if (now > goal.dueEndMs) return 'off_track';
    const daysLeft = Math.ceil((goal.dueEndMs - now) / DAY_MS);
    if (daysLeft <= 14 && pct < 50) return 'at_risk';
  }
  return 'on_track';
}

const clamp = (min: number, max: number, n: number) => Math.min(max, Math.max(min, n));
const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (values: number[]) =>
  values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null;

/** GOAL-3: (current − baseline) / (target − baseline), clamped 0–100; works for 'decrease' too. */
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
 * STAT-5, following the strategy doc:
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
      if (goal.tasks.length) {
        return round1((goal.tasks.filter((t) => t.done).length / goal.tasks.length) * 100);
      }
      return goal.status === 'done' ? 100 : 0;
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
