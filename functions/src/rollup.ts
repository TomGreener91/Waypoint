// Pure roll-up logic (ROLL-1, ROLL-2). No Firebase imports; unit-tested in tests/rollup.test.ts.
import type { GoalKind, Metric, Status } from './types.js';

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

/** GOAL-5: (current − baseline) / (target − baseline), clamped 0–100; works for 'decrease' too. */
export function metricProgress(m: Metric): number {
  if (m.target === m.baseline) {
    const reached = m.direction === 'increase' ? m.current >= m.target : m.current <= m.target;
    return reached ? 100 : 0;
  }
  return round1(clamp(0, 100, ((m.current - m.baseline) / (m.target - m.baseline)) * 100));
}

export interface ProgressChild {
  kind: GoalKind;
  status: Status;
  progress: number | null;
}

/**
 * ROLL-2: KRs use their metric; objectives average their KRs; pillars average their objectives
 * (unweighted, ignoring cancelled children and children without progress). Initiatives have none.
 */
export function goalProgress(
  goal: { kind: GoalKind; metric: Metric | null },
  children: ProgressChild[],
): number | null {
  if (goal.kind === 'key_result') return goal.metric ? metricProgress(goal.metric) : null;
  if (goal.kind === 'initiative') return null;
  const counted = goal.kind === 'objective' ? 'key_result' : 'objective';
  const values = children
    .filter((c) => c.kind === counted && c.status !== 'cancelled' && c.progress !== null)
    .map((c) => c.progress as number);
  return values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null;
}
