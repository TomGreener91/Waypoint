import type { Timestamp } from 'firebase/firestore';
import type { Goal } from '@/types/goal';

// All dates show in Europe/London (NFR-9), whatever the viewer's machine says.
const dateFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  dateStyle: 'medium',
});
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  dateStyle: 'medium',
  timeStyle: 'short',
});

const DAY_MS = 86_400_000;

/** e.g. "16 Oct 2026". */
export const formatDate = (ts: Timestamp | null | undefined): string =>
  ts ? dateFmt.format(ts.toDate()) : '—';

/** e.g. "16 Oct 2026, 13:05". */
export const formatDateTime = (ts: Timestamp | null | undefined): string =>
  ts ? dateTimeFmt.format(ts.toDate()) : '—';

/** True within `hours` of `ts` (the 24h edit and withdraw windows). */
export const within = (ts: Timestamp | null | undefined, hours: number): boolean =>
  !!ts && Date.now() - ts.toMillis() < hours * 3_600_000;

/** Statuses that no longer expect updates. */
const QUIET = new Set(['done', 'paused', 'cancelled']);

/** Days after `nextUpdateDue` before an update is flagged as overdue. */
export const UPDATE_GRACE_DAYS = 5;

/** Whole days an active goal's update is overdue past the 5-day grace period (0 otherwise). */
export function daysOverdue(goal: Goal): number {
  if (!goal.nextUpdateDue || QUIET.has(goal.status)) return 0;
  const late = Date.now() - goal.nextUpdateDue.toMillis();
  if (late <= UPDATE_GRACE_DAYS * DAY_MS) return 0;
  return Math.max(1, Math.floor(late / DAY_MS));
}

/** "Due 30 Oct 2026", "Overdue by 3 days", "Rolls up" or "No updates expected". */
export function dueText(goal: Goal): string {
  if (QUIET.has(goal.status)) return 'No updates expected';
  if (goal.cadence === 'none') return 'Rolls up from below';
  const late = daysOverdue(goal);
  if (late) return `Overdue by ${late} day${late === 1 ? '' : 's'}`;
  return goal.nextUpdateDue ? `Due ${formatDate(goal.nextUpdateDue)}` : 'Due soon';
}
