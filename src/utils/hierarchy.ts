import type { Cadence, Goal, GoalKind, GoalType, Horizon, Status, Team } from '@/types/goal';

/**
 * The strategy tree, defined in one place. Each level says where it may sit, how it can be
 * classified, what its success criteria are called and how it is tracked. firestore.rules
 * mirrors `parents` and `types` (parentKindOk, typeOk); keep them in sync.
 */
export interface LevelConfig {
  kind: GoalKind;
  label: string;
  plural: string;
  /** Allowed parent kinds; null = top of the tree. */
  parents: (GoalKind | null)[];
  /** Classifications at this level (empty = none). */
  types: GoalType[];
  /** What `criteria` is called at this level, and a prompt for writing it. */
  criteriaLabel: string;
  criteriaHint: string;
  /** Whether a numeric metric can be tracked. */
  metric: boolean;
  /** Whether effort (days) is estimated. */
  effort: boolean;
  /** Whether the level carries a task checklist. */
  tasks: boolean;
}

export const LEVELS: LevelConfig[] = [
  {
    kind: 'pillar',
    label: 'Pillar',
    plural: 'Pillars',
    parents: [null],
    types: [],
    criteriaLabel: 'Outcome by December',
    criteriaHint: 'Where this pillar gets us by the end of the year',
    metric: false,
    effort: false,
    tasks: false,
  },
  {
    kind: 'objective',
    label: 'Objective',
    plural: 'Objectives',
    parents: ['pillar'],
    types: [],
    criteriaLabel: 'Measure',
    criteriaHint: 'How leadership will judge this objective',
    metric: false,
    effort: false,
    tasks: false,
  },
  {
    kind: 'key_result',
    label: 'Key result',
    plural: 'Key results',
    parents: ['objective'],
    types: ['project', 'quick_wins'],
    criteriaLabel: 'How we know',
    criteriaHint: 'The KPI or release that proves it, e.g. "10 or more items by Q1 (from 0)"',
    metric: true,
    effort: true,
    tasks: false,
  },
  {
    kind: 'action',
    label: 'Action',
    plural: 'Actions',
    parents: ['key_result', 'objective'],
    types: [],
    criteriaLabel: 'What the business sees',
    criteriaHint: 'The visible output: a document, a demo, a dashboard or a decision',
    metric: false,
    effort: false,
    tasks: true,
  },
];

export const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.kind, l])) as Record<
  GoalKind,
  LevelConfig
>;

export const KIND_LABELS = Object.fromEntries(LEVELS.map((l) => [l.kind, l.label])) as Record<
  GoalKind,
  string
>;

/** GOAL-1: which kinds may sit under a parent of each kind, derived from LEVELS. */
export const CHILD_KINDS = Object.fromEntries(
  LEVELS.map((l) => [l.kind, LEVELS.filter((c) => c.parents.includes(l.kind)).map((c) => c.kind)]),
) as Record<GoalKind, GoalKind[]>;

/** Depth order, used for sibling sorting. */
export const KIND_ORDER = Object.fromEntries(LEVELS.map((l, i) => [l.kind, i])) as Record<
  GoalKind,
  number
>;

export const TYPE_LABELS: Record<GoalType, string> = {
  project: 'Project',
  quick_wins: 'Quick wins',
};

export const TYPE_HINTS: Record<GoalType, string> = {
  project:
    'Several weeks of effort with a named owner and protected days; updated fortnightly, progress from its actions',
  quick_wins: 'Small actions picked up in any gap; progress from its measure, or its actions',
};

/** UPD-5 defaults: the team updates actions; project key results fortnightly; the rest roll up. */
export function defaultCadence(kind: GoalKind, type: GoalType | null): Cadence {
  if (kind === 'action') return 'due';
  if (kind === 'key_result') return type === 'project' ? 'fortnightly' : 'none';
  return 'none';
}

export const CADENCE_LABELS: Record<Cadence, string> = {
  weekly: 'Weekly',
  fortnightly: 'Fortnightly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  due: 'Once, by its due quarter',
  none: 'No updates (rolls up)',
};

/** Teams a goal or person can belong to (any combination). Keep in sync with teamsOk() in firestore.rules. */
export const TEAM_LABELS: Record<Team, string> = {
  dev: 'Dev',
  ux: 'UX',
  ui: 'UI',
  vis: 'Visualisation',
  pm: 'PM',
  am: 'AM',
  motion: 'Motion',
};

/** Teams in display order. */
export const TEAMS = Object.keys(TEAM_LABELS) as Team[];

/** e.g. "Dev, Visualisation". */
export const teamNames = (teams: Team[]): string =>
  TEAMS.filter((t) => teams.includes(t))
    .map((t) => TEAM_LABELS[t])
    .join(', ') || 'None';

export const STATUS_LABELS: Record<Status, string> = {
  on_track: 'On track',
  at_risk: 'At risk',
  off_track: 'Off track',
  done: 'Done',
  paused: 'Paused',
  cancelled: 'Cancelled',
};

export const HORIZON_LABELS: Record<Horizon, string> = {
  now: 'Now',
  next: 'Next',
  later: 'Later',
};

/** Project size from rough effort: Small < 8 days, Medium 8–20, Major > 20. */
export function sizeOf(days: number | null): 'Small' | 'Medium' | 'Major' | null {
  if (days === null) return null;
  if (days < 8) return 'Small';
  return days <= 20 ? 'Medium' : 'Major';
}

/** Natural order for numbered titles and codes ("1.1.2" before "1.1.10"). */
export const compareTitles = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { numeric: true });

/** Sibling order: by outline code when both have one, then level, then title. */
export function compareGoals(a: Pick<Goal, 'code' | 'kind' | 'title'>, b: typeof a): number {
  if (a.code && b.code) return compareTitles(a.code, b.code);
  return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || compareTitles(a.title, b.title);
}

/** Next free outline code under a parent, e.g. '2.3.1' → '2.3.1.5'. */
export function nextCode(parentCode: string, siblingCodes: string[]): string {
  const prefix = parentCode ? `${parentCode}.` : '';
  const used = siblingCodes
    .filter((c) => c.startsWith(prefix))
    .map((c) => Number(c.slice(prefix.length).split('.')[0]))
    .filter((n) => Number.isInteger(n));
  return `${prefix}${used.length ? Math.max(...used) + 1 : 1}`;
}
