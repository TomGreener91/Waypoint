// Pure due-date maths for update cadences (UPD-2, UPD-5). Tested in tests/rollup.test.ts.
// Due dates follow Europe/London (NFR-9).
import type { Cadence, Quarter } from './types.js';

const DAY_MS = 86_400_000;
const QUARTER_START_MONTH = { Q1: 0, Q2: 3, Q3: 6, Q4: 9 };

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
 * next (the following year) ends on 31 Dec of that year.
 */
export function quarterEnd(cycle: string, quarter: Quarter): Date {
  if (quarter === 'next') return quarterEnd(String(Number(cycle) + 1), 'Q4');
  const start = QUARTER_START_MONTH[quarter];
  return new Date(londonMidnight(Number(cycle), start + 3, 1).getTime() - 1);
}

export interface DueContext {
  cycle: string;
  targetQuarter: Quarter | null;
}

/**
 * When the next update is due. Regular cadences count from `from` (the last update, or
 * creation); 'due' is the end of the target quarter; 'none' expects no updates.
 */
export function nextDue(from: Date, cadence: Cadence, ctx: DueContext): Date | null {
  if (cadence === 'none') return null;
  if (cadence === 'due') return ctx.targetQuarter ? quarterEnd(ctx.cycle, ctx.targetQuarter) : null;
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
