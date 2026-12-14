// Pure due-date maths for update cadences (UPD-2, UPD-5). Tested in tests/rollup.test.ts.
// Due dates follow Europe/London (NFR-8).
import type { Cadence, Due } from './types.js';

const DAY_MS = 86_400_000;

/** Minutes London is ahead of UTC at a given instant (0 in GMT, 60 in BST). */
function londonOffsetMinutes(at: Date): number {
  const name = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    timeZoneName: 'shortOffset',
  })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value;
  const m = name?.match(/GMT([+-]\d+)?/);
  return m?.[1] ? Number(m[1]) * 60 : 0;
}

/** Midnight at the start of a day in London, as a UTC instant. */
function londonMidnight(year: number, month: number, day: number): Date {
  const utc = Date.UTC(year, month, day);
  return new Date(utc - londonOffsetMinutes(new Date(utc)) * 60_000);
}

/**
 * The last moment of a quarter in London, e.g. Q2 2027 → 30 Jun 2027 23:59:59.999 BST.
 */
export function quarterEnd(year: number, quarter: 1 | 2 | 3 | 4): Date {
  return new Date(londonMidnight(year, quarter * 3, 1).getTime() - 1);
}

// Mirrors parseDue in src/utils/due.ts: '2028', '2027-Q3' or '2027-05-14'.
const DUE_RE = /^(\d{4})(?:-Q([1-4])|-(\d{2})-(\d{2}))?$/;

/**
 * The last moment a due date covers, in London (GOAL-2): the end of the day, quarter or year.
 * Null when there is none or it isn't a valid due date.
 */
export function dueEnd(due: Due | null | undefined): Date | null {
  const m = due ? DUE_RE.exec(due) : null;
  if (!m) return null;
  const year = Number(m[1]);
  if (m[2]) return quarterEnd(year, Number(m[2]) as 1 | 2 | 3 | 4);
  if (m[3]) {
    const month = Number(m[3]) - 1;
    const day = Number(m[4]);
    const check = new Date(Date.UTC(year, month, day));
    if (check.getUTCMonth() !== month || check.getUTCDate() !== day) return null;
    return new Date(londonMidnight(year, month, day + 1).getTime() - 1);
  }
  return quarterEnd(year, 4);
}

export interface DueContext {
  due: Due | null;
}

/**
 * When the next update is due. Regular cadences count from `from` (the last update, or
 * creation); 'due' is the end of its due date; 'none' expects no updates.
 */
export function nextDue(from: Date, cadence: Cadence, ctx: DueContext): Date | null {
  if (cadence === 'none') return null;
  if (cadence === 'due') return dueEnd(ctx.due);
  if (cadence === 'weekly') return new Date(from.getTime() + 7 * DAY_MS);
  if (cadence === 'fortnightly') return new Date(from.getTime() + 14 * DAY_MS);
  const months = cadence === 'monthly' ? 1 : 3;
  const next = new Date(from.getTime());
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + months);
  // 31 Jan + 1 month → 28/29 Feb, not 3 Mar.
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next;
}
