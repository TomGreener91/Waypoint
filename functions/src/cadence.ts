// Pure due-date maths for update cadences (UPD-2, UPD-5). Tested in tests/rollup.test.ts.
import type { Cadence } from './types.js';

const DAY_MS = 86_400_000;

/** The next update due date after `from` for a cadence; months are calendar months. */
export function nextDue(from: Date, cadence: Cadence): Date {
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
