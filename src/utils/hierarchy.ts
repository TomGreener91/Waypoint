import type { Cadence, Goal, GoalKind, GoalType, Quarter, Status, Team } from '@/types/goal';

/**
 * The strategy tree, defined in one place. Each level says where it may sit, how it can be
 * classified, what its success criteria are called and how it is tracked. firestore.rules
 * mirrors `parents` and `types` (parentKindOk, typeOk); keep them in sync.
 */
export interface LevelConfig {
  kind: GoalKind;
  label: string;
  plural: string;
  /** Short tag for tight spaces, e.g. 'KR'. */
  abbr: string;
  /** Allowed parent kinds; null = top of the tree. */
  parents: (GoalKind | null)[];
  /** Classifications offered at this level, in display order (empty = none); see TYPES. */
  types: GoalType[];
  /** Whether a type must be chosen. */
  typeRequired: boolean;
  /** What `criteria` is called at this level, and a prompt for writing it. */
  criteriaLabel: string;
  criteriaHint: string;
  /** Whether a numeric metric can be tracked. */
  metric: boolean;
  /** Whether the level carries a task checklist. */
  tasks: boolean;
}

export const LEVELS: LevelConfig[] = [
  {
    kind: 'pillar',
    label: 'Pillar',
    plural: 'Pillars',
    abbr: 'Pillar',
    parents: [null],
    types: [],
    typeRequired: false,
    criteriaLabel: 'Outcome by December',
    criteriaHint: 'Where this pillar gets us by the end of the year',
    metric: false,
    tasks: false,
  },
  {
    kind: 'objective',
    label: 'Objective',
    plural: 'Objectives',
    abbr: 'Obj',
    parents: ['pillar'],
    types: [],
    typeRequired: false,
    criteriaLabel: 'Measure',
    criteriaHint: 'How leadership will judge this objective',
    metric: false,
    tasks: false,
  },
  {
    kind: 'key_result',
    label: 'Key result',
    plural: 'Key results',
    abbr: 'KR',
    parents: ['objective'],
    types: ['project', 'quick_wins', 'research', 'measure', 'practice'],
    typeRequired: true,
    criteriaLabel: 'How we know',
    criteriaHint: 'The KPI or release that proves it, e.g. "10 or more items by Q1 (from 0)"',
    metric: true,
    tasks: false,
  },
  {
    kind: 'action',
    label: 'Action',
    plural: 'Actions',
    abbr: 'Act',
    parents: ['key_result', 'objective'],
    types: ['deliverable', 'quick_win', 'strategic', 'decision', 'spike', 'session'],
    typeRequired: false,
    criteriaLabel: 'What the business sees',
    criteriaHint: 'The visible output: a document, a demo, a dashboard or a decision',
    metric: false,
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

/**
 * Classifications, offered per level through LEVELS[].types. To add one: add it here, to the
 * level's `types`, to GoalType in both type files, and to typeOk() in firestore.rules.
 */
export interface TypeConfig {
  id: GoalType;
  label: string;
  hint: string;
  /** Whether rough effort (days) is estimated for this type. */
  effort: boolean;
  /** Default update rhythm for a key result of this type (actions always update once, when due). */
  cadence?: Cadence;
}

export const TYPES: TypeConfig[] = [
  {
    id: 'project',
    label: 'Project',
    hint: 'Several weeks of effort with a named owner and protected days; updated fortnightly, progress from its actions',
    effort: true,
    cadence: 'fortnightly',
  },
  {
    id: 'quick_wins',
    label: 'Quick wins',
    hint: 'A group of small actions picked up in any gap; progress from its measure, or its actions',
    effort: false,
  },
  {
    id: 'research',
    label: 'Research',
    hint: 'A time-boxed experiment with a hypothesis and exit criteria, ending in a go or no-go note; carries effort like a project',
    effort: true,
    cadence: 'fortnightly',
  },
  {
    id: 'measure',
    label: 'Measure',
    hint: 'Set a baseline and track a number (adoption, time saved, quality) through the year; progress comes from the measure',
    effort: false,
    cadence: 'monthly',
  },
  {
    id: 'practice',
    label: 'Ongoing practice',
    hint: 'Something the team keeps doing all year, such as playbacks, show-and-tells or retros; progress from the sessions held',
    effort: false,
  },
  {
    id: 'quick_win',
    label: 'Quick win',
    hint: 'Small and self-contained; can be picked up in any gap between client work',
    effort: false,
  },
  {
    id: 'strategic',
    label: 'Strategic move',
    hint: 'Changes how we work or what we offer; usually needs a decision or buy-in first',
    effort: false,
  },
  {
    id: 'deliverable',
    label: 'Deliverable',
    hint: 'Produces something the business can see: a document, template, demo or release',
    effort: false,
  },
  {
    id: 'decision',
    label: 'Decision',
    hint: 'Agree or sign something off; done when the decision is written down and shared',
    effort: false,
  },
  {
    id: 'spike',
    label: 'Spike',
    hint: 'A short prototype or investigation that answers one question',
    effort: false,
  },
  {
    id: 'session',
    label: 'Session',
    hint: 'A workshop, playback, training or retro with the team or stakeholders',
    effort: false,
  },
];

export const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t])) as Record<GoalType, TypeConfig>;

export const TYPE_LABELS = Object.fromEntries(TYPES.map((t) => [t.id, t.label])) as Record<
  GoalType,
  string
>;

/** UPD-5 defaults: actions update once when due; key results follow their type; the rest roll up. */
export function defaultCadence(kind: GoalKind, type: GoalType | null): Cadence {
  if (kind === 'action') return 'due';
  if (kind === 'key_result' && type) return TYPE[type].cadence ?? 'none';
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

/** Due options: the cycle's quarters, then 'next' for the following year. Also the roadmap columns. */
export const QUARTERS: Quarter[] = ['Q1', 'Q2', 'Q3', 'Q4', 'next'];

/** e.g. 'Q3' → "Q3 2027", 'next' → "2028". */
export const quarterLabel = (q: Quarter, cycle: string): string =>
  q === 'next' ? String(Number(cycle) + 1) : `${q} ${cycle}`;

/** Project size from rough effort: Small < 8 days, Medium 8–20, Major > 20. */
export function sizeOf(days: number | null): 'Small' | 'Medium' | 'Major' | null {
  if (days === null) return null;
  if (days < 8) return 'Small';
  return days <= 20 ? 'Medium' : 'Major';
}

/** Natural order for numbered titles and codes ("1.1.2" before "1.1.10"). */
export const compareTitles = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { numeric: true });

/** Sibling order: by position, then level and title for ties. */
export function compareGoals(a: Pick<Goal, 'order' | 'kind' | 'title'>, b: typeof a): number {
  if (a.order !== b.order) return a.order - b.order;
  return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || compareTitles(a.title, b.title);
}

/**
 * Numbers the outline from position: pillar 2's third objective is 2.3, its first key result
 * 2.3.1, and so on. Cancelled items keep their number so cancelling never renumbers siblings.
 * A goal whose parent isn't in the list gets no number.
 */
export function withCodes(goals: Goal[]): Goal[] {
  const children = new Map<string | null, Goal[]>();
  for (const g of goals) children.set(g.parentId, [...(children.get(g.parentId) ?? []), g]);
  const codes = new Map<string, string>();
  const walk = (parentId: string | null, prefix: string) =>
    (children.get(parentId) ?? []).sort(compareGoals).forEach((g, i) => {
      const code = `${prefix}${i + 1}`;
      codes.set(g.id, code);
      walk(g.id, `${code}.`);
    });
  walk(null, '');
  return goals.map((g) => ({ ...g, code: codes.get(g.id) ?? '' }));
}

/** The position for a new last child of `parentId` (moves and additions go to the end). */
export const nextOrder = (goals: Goal[], parentId: string | null): number =>
  Math.max(0, ...goals.filter((g) => g.parentId === parentId).map((g) => g.order)) + 1;
