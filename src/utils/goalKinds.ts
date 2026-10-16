import type { Cadence, GoalKind, Status, Team } from '@/types/goal';

export const KIND_LABELS: Record<GoalKind, string> = {
  pillar: 'Pillar',
  objective: 'Objective',
  key_result: 'Key result',
  initiative: 'Initiative',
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

/** GOAL-1: which kinds may sit under a parent of each kind. */
export const CHILD_KINDS: Record<GoalKind, GoalKind[]> = {
  pillar: ['objective'],
  objective: ['key_result', 'initiative'],
  key_result: ['initiative'],
  initiative: [],
};

export const CADENCE_LABELS: Record<Cadence, string> = {
  weekly: 'Weekly',
  fortnightly: 'Fortnightly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
};

/** UPD-5 defaults (objective monthly, KR/initiative fortnightly); pillars default to quarterly. */
export const DEFAULT_CADENCE: Record<GoalKind, Cadence> = {
  pillar: 'quarterly',
  objective: 'monthly',
  key_result: 'fortnightly',
  initiative: 'fortnightly',
};

/** Sibling order in the tree: KRs before initiatives under an objective. */
export const KIND_ORDER: Record<GoalKind, number> = {
  pillar: 0,
  objective: 1,
  key_result: 2,
  initiative: 3,
};
