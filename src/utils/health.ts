import type { Goal } from '@/types/goal';
import { parseDue } from '@/utils/due';

const DAY_MS = 86_400_000;
const QUIET = new Set(['done', 'paused', 'cancelled']);

export interface ScheduleHealth {
  status: 'at_risk' | 'off_track';
  reason: string;
}

/**
 * Semi-automated status signal from due date + progress: flags active items that are past due
 * or within 14 days of their deadline with under 50% progress, without overwriting manual status.
 */
export function scheduleHealth(goal: Goal, now = Date.now()): ScheduleHealth | null {
  if (QUIET.has(goal.status)) return null;
  const parsed = parseDue(goal.due);
  if (!parsed) return null;
  const pct = goal.progress ?? 0;
  if (pct >= 100) return null;

  const endMs = new Date(`${parsed.endDay}T23:59:59Z`).getTime();
  if (now > endMs) {
    return { status: 'off_track', reason: `Past due date (${Math.round(pct)}% done)` };
  }
  const daysLeft = Math.ceil((endMs - now) / DAY_MS);
  if (daysLeft <= 14 && pct < 50) {
    return {
      status: 'at_risk',
      reason: `${daysLeft}d to due date, ${Math.round(pct)}% done`,
    };
  }
  return null;
}
