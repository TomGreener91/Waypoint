import type { IconName } from '@/utils/icons';
import type { Cadence, Goal, GoalKind, GoalType, Status, Team } from '@/types/goal';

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
  icon: IconName;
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

export const TASK_ICON: IconName = 'list-checks';

export const LEVELS: LevelConfig[] = [
  {
    kind: 'pillar',
    label: 'Pillar',
    plural: 'Pillars',
    abbr: 'Pillar',
    icon: 'landmark',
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
    icon: 'target',
    parents: ['pillar'],
    types: [],
    typeRequired: false,
    criteriaLabel: 'Success criteria',
    criteriaHint: 'How leadership will judge this objective',
    metric: false,
    tasks: false,
  },
  {
    kind: 'key_result',
    label: 'Key result',
    plural: 'Key results',
    abbr: 'KR',
    icon: 'key-round',
    parents: ['objective'],
    types: ['project', 'quick_wins', 'research', 'measure', 'practice'],
    typeRequired: true,
    criteriaLabel: 'What done looks like',
    criteriaHint: 'The KPI or release that proves it, e.g. "10 or more items by Q1 (from 0)"',
    metric: true,
    tasks: false,
  },
  {
    kind: 'action',
    label: 'Action',
    plural: 'Actions',
    abbr: 'Act',
    icon: 'check-square',
    parents: ['key_result', 'objective'],
    types: ['deliverable', 'quick_win', 'strategic', 'decision', 'prototype', 'session'],
    typeRequired: false,
    criteriaLabel: 'Expected output',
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

/** Which kinds may sit under a parent of each kind, derived from LEVELS. */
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
  icon: IconName;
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
    icon: 'briefcase',
    hint: 'Use for a multi-week build with a named owner and protected days, e.g. Unreal framework v1.0. Carries effort; updated fortnightly; progress from its actions.',
    effort: true,
    cadence: 'fortnightly',
  },
  {
    id: 'quick_wins',
    label: 'Quick wins',
    icon: 'zap',
    hint: 'Use for a group of small actions anyone can pick up in a gap, e.g. the common lexicon. Progress from its measure, or from its actions.',
    effort: false,
  },
  {
    id: 'research',
    label: 'Research',
    icon: 'flask-conical',
    hint: 'Use for a time-boxed experiment with a hypothesis and exit criteria that ends in a go or no-go, e.g. R2 WebGPU showcase. Carries effort; updated fortnightly.',
    effort: true,
    cadence: 'fortnightly',
  },
  {
    id: 'measure',
    label: 'Measure',
    icon: 'trending-up',
    hint: 'Use when the result is a number to baseline and track, e.g. starter adoption or hours saved. Updated monthly; progress from the measure.',
    effort: false,
    cadence: 'monthly',
  },
  {
    id: 'practice',
    label: 'Ongoing practice',
    icon: 'repeat',
    hint: 'Use for something the team keeps doing all year, e.g. quarterly R&D playbacks or a retro after every launch. Progress from the sessions held.',
    effort: false,
  },
  {
    id: 'quick_win',
    label: 'Quick win',
    icon: 'zap',
    hint: 'Use for a small, self-contained task anyone can pick up between client work, e.g. add a field to the kickoff template.',
    effort: false,
  },
  {
    id: 'strategic',
    label: 'Strategic move',
    icon: 'compass',
    hint: 'Use for a change to how we work or what we offer that needs buy-in first, e.g. specialist partner positioning.',
    effort: false,
  },
  {
    id: 'deliverable',
    label: 'Deliverable',
    icon: 'package',
    hint: 'Use when the output is something people can open or use: a document, template, demo or release, e.g. publish the common lexicon.',
    effort: false,
  },
  {
    id: 'decision',
    label: 'Decision',
    icon: 'scale',
    hint: 'Use when the output is an agreement or sign-off, written down and shared, e.g. agree the approved AI tools.',
    effort: false,
  },
  {
    id: 'prototype',
    label: 'Prototype',
    icon: 'wrench',
    hint: 'Use for a quick prototype, pilot or proof of concept that answers one question, e.g. prototype Unreal gamepad navigation.',
    effort: false,
  },
  {
    id: 'session',
    label: 'Session',
    icon: 'users',
    hint: 'Use for a workshop, playback, training or retro with the team or stakeholders, e.g. lunch-and-learn 1: Unreal basics.',
    effort: false,
  },
];

export const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t])) as Record<GoalType, TypeConfig>;

export const TYPE_LABELS = Object.fromEntries(TYPES.map((t) => [t.id, t.label])) as Record<
  GoalType,
  string
>;

/** Default update cadence: actions update once when due; key results follow their type; the rest roll up. */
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
  due: 'Once, by its due date',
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
  blocked: 'Blocked',
  done: 'Done',
  paused: 'Paused',
  cancelled: 'Cancelled',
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

/** Sibling order: by position, then level and title for ties. */
export function compareGoals(a: Pick<Goal, 'order' | 'kind' | 'title'>, b: typeof a): number {
  if (a.order !== b.order) return a.order - b.order;
  return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || compareTitles(a.title, b.title);
}

/**
 * Numbers the outline from position, per discipline: pillar 2's third objective is 2.3, its
 * first key result 2.3.1, and so on. Every goal also takes its pillar's discipline. Cancelled
 * items keep their number so cancelling never renumbers siblings. A goal whose parent isn't in
 * the list gets no number and no discipline.
 */
export function withCodes(goals: Goal[]): Goal[] {
  const children = new Map<string | null, Goal[]>();
  for (const g of goals) children.set(g.parentId, [...(children.get(g.parentId) ?? []), g]);
  const codes = new Map<string, string>();
  const disciplines = new Map<string, string | null>();
  const walk = (parentId: string, prefix: string, discipline: string | null) =>
    (children.get(parentId) ?? []).sort(compareGoals).forEach((g, i) => {
      const code = `${prefix}${i + 1}`;
      codes.set(g.id, code);
      disciplines.set(g.id, discipline);
      walk(g.id, `${code}.`, discipline);
    });
  const pillarsByDiscipline = new Map<string | null, Goal[]>();
  for (const p of children.get(null) ?? []) {
    pillarsByDiscipline.set(p.discipline, [...(pillarsByDiscipline.get(p.discipline) ?? []), p]);
  }
  for (const [discipline, pillars] of pillarsByDiscipline) {
    pillars.sort(compareGoals).forEach((p, i) => {
      codes.set(p.id, String(i + 1));
      disciplines.set(p.id, discipline);
      walk(p.id, `${i + 1}.`, discipline);
    });
  }
  return goals.map((g) => ({
    ...g,
    code: codes.get(g.id) ?? '',
    discipline: disciplines.get(g.id) ?? null,
  }));
}

/** Related items on both sides: a link stored on either goal shows on each (missing ones drop out). */
export function relatedMap(goals: Goal[]): Map<string, string[]> {
  const ids = new Set(goals.map((g) => g.id));
  const out = new Map<string, Set<string>>();
  const add = (a: string, b: string) => out.set(a, (out.get(a) ?? new Set()).add(b));
  for (const g of goals) {
    for (const r of g.relatedIds ?? []) {
      if (r === g.id || !ids.has(r)) continue;
      add(g.id, r);
      add(r, g.id);
    }
  }
  return new Map([...out].map(([k, v]) => [k, [...v]]));
}

/** The position for a new last child of `parentId` (moves and additions go to the end). */
export const nextOrder = (goals: Goal[], parentId: string | null): number =>
  Math.max(0, ...goals.filter((g) => g.parentId === parentId).map((g) => g.order)) + 1;
