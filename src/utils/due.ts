/**
 * Years and due dates (YEAR-1, YEAR-2). A due date is absolute and as precise as the owner
 * knows it: a year ('2028'), a quarter ('2027-Q3') or a day ('2027-05-14'). It is due by the
 * end of that period, in Europe/London (NFR-9). functions/src/cadence.ts mirrors the parsing.
 */

export type DuePrecision = 'year' | 'quarter' | 'date';

export interface ParsedDue {
  year: number;
  /** 1–4; for a date, the quarter it falls in; null for a whole year. */
  quarter: number | null;
  precision: DuePrecision;
  /** The last day it covers, 'YYYY-MM-DD' (sortable). */
  endDay: string;
}

/** The first year Waypoint holds (Q4 2026: planning the 2027 strategy and the platform). */
export const FIRST_YEAR = 2026;

const DUE_RE = /^(\d{4})(?:-Q([1-4])|-(\d{2})-(\d{2}))?$/;
const pad = (n: number) => String(n).padStart(2, '0');
const lastDayOfMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Reads a stored due value; null when empty or malformed. */
export function parseDue(due: string | null | undefined): ParsedDue | null {
  const m = due ? DUE_RE.exec(due) : null;
  if (!m) return null;
  const year = Number(m[1]);
  if (m[2]) {
    const quarter = Number(m[2]);
    const month = quarter * 3;
    return {
      year,
      quarter,
      precision: 'quarter',
      endDay: `${year}-${pad(month)}-${lastDayOfMonth(year, month)}`,
    };
  }
  if (m[3]) {
    const month = Number(m[3]);
    const day = Number(m[4]);
    if (month < 1 || month > 12 || day < 1 || day > lastDayOfMonth(year, month)) return null;
    return { year, quarter: Math.ceil(month / 3), precision: 'date', endDay: due! };
  }
  return { year, quarter: null, precision: 'year', endDay: `${year}-12-31` };
}

/** Builds the stored value for a quarter, e.g. (2027, 3) → '2027-Q3'. */
export const quarterDue = (year: number | string, quarter: number): string => `${year}-Q${quarter}`;

const dayFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dayNoYearFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});

/**
 * "Q3 2027", "2028" or "14 May 2027". Inside `year` (the year being viewed) the year is
 * dropped where it adds nothing: "Q3", "14 May".
 */
export function dueLabel(due: string | null | undefined, year?: string): string {
  const p = parseDue(due);
  if (!p) return 'No due date';
  const same = year !== undefined && String(p.year) === year;
  if (p.precision === 'year') return String(p.year);
  if (p.precision === 'quarter') return same ? `Q${p.quarter}` : `Q${p.quarter} ${p.year}`;
  const d = new Date(`${due}T00:00:00Z`);
  return same ? dayNoYearFmt.format(d) : dayFmt.format(d);
}

/** Earlier-due first; on the same day, the more precise one first; no date last. */
export function compareDue(a: string | null | undefined, b: string | null | undefined): number {
  const pa = parseDue(a);
  const pb = parseDue(b);
  if (!pa || !pb) return pa ? -1 : pb ? 1 : 0;
  const rank: Record<DuePrecision, number> = { date: 0, quarter: 1, year: 2 };
  return pa.endDay.localeCompare(pb.endDay) || rank[pa.precision] - rank[pb.precision];
}

/** Converts the old relative quarter (Q1–Q4 of the cycle, or next for the following year). */
export function fromLegacyQuarter(
  quarter: string | null | undefined,
  cycle: string,
): string | null {
  if (!quarter) return null;
  if (quarter === 'next') return String(Number(cycle) + 1);
  return /^Q[1-4]$/.test(quarter) ? `${cycle}-${quarter}` : null;
}

/** Today's year and month (1–12) in London. */
export function londonToday(): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month') };
}

/** The year to open on first visit: this year, or next year once Q4 planning has started. */
export function defaultYear(): string {
  const { year, month } = londonToday();
  return String(Math.max(FIRST_YEAR, month >= 10 ? year + 1 : year));
}

/** Years to offer: from FIRST_YEAR to two years ahead, plus any others in use. */
export function yearOptions(extra: string[] = []): string[] {
  const last = londonToday().year + 2;
  const years = new Set(extra.filter((y) => /^\d{4}$/.test(y)));
  for (let y = FIRST_YEAR; y <= last; y++) years.add(String(y));
  return [...years].sort();
}

/**
 * The years loaded together with `year`: it and its neighbours, so items continued from last
 * year or due next year show up in links and on roadmaps (one query, YEAR-3).
 */
export const yearWindow = (year: string): string[] =>
  [-1, 0, 1].map((d) => String(Number(year) + d));

/** Where an item falls, seen from one year: a quarter of it, an earlier or later year, or no date. */
export type DueBucket = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'earlier' | 'later' | 'none';

export const DUE_BUCKETS: DueBucket[] = ['earlier', 'Q1', 'Q2', 'Q3', 'Q4', 'later', 'none'];

/** The bucket for a due date seen from `year`; due "some time in" that year falls due in Q4. */
export function dueBucket(due: string | null | undefined, year: string): DueBucket {
  const p = parseDue(due);
  if (!p) return 'none';
  if (p.year < Number(year)) return 'earlier';
  if (p.year > Number(year)) return 'later';
  return `Q${p.quarter ?? 4}` as DueBucket;
}

/** "Q3 2027", "Before 2027", "After 2027" or "No due date". */
export function bucketLabel(bucket: DueBucket, year: string): string {
  if (bucket === 'earlier') return `Before ${year}`;
  if (bucket === 'later') return `After ${year}`;
  if (bucket === 'none') return 'No due date';
  return `${bucket} ${year}`;
}
