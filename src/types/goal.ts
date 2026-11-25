// functions/src/types.ts mirrors this file; keep them in sync.
import type { Timestamp } from 'firebase/firestore';

/** Levels of the strategy tree, top down. The rules per level live in src/utils/hierarchy.ts. */
export type GoalKind = 'pillar' | 'objective' | 'key_result' | 'action';
/** Classification within a level (key results: a project or a group of quick wins). */
/** Classifications; which levels offer which lives in LEVELS/TYPES (src/utils/hierarchy.ts). */
export type GoalType =
  // key results
  | 'project'
  | 'quick_wins'
  | 'research'
  | 'measure'
  | 'practice'
  // actions
  | 'quick_win'
  | 'strategic'
  | 'deliverable'
  | 'decision'
  | 'prototype'
  | 'session';
/** Keep in sync with TEAMS in src/utils/hierarchy.ts and teamsOk() in firestore.rules. */
export type Team = 'dev' | 'ux' | 'ui' | 'vis' | 'pm' | 'am' | 'motion';
export type Status =
  | 'on_track'
  | 'at_risk'
  | 'off_track'
  | 'blocked'
  | 'done'
  | 'paused'
  | 'cancelled';

export type StatusOverride = 'auto' | 'blocked' | 'paused' | 'cancelled';
/** 'due' = one update by its due date; 'none' = rolls up, no updates of its own. */
export type Cadence = 'weekly' | 'fortnightly' | 'monthly' | 'quarterly' | 'due' | 'none';
/**
 * When an item is due, in any year (YEAR-2): a year '2028', a quarter '2027-Q3' or a day
 * '2027-05-14'. Parsed by src/utils/due.ts in the app and cadence.ts in Functions.
 */
export type Due = string;

export interface Metric {
  unit: string; // '%', 'ms', 'count', 'score'
  direction: 'increase' | 'decrease';
  baseline: number;
  target: number;
  current: number;
}

/** A step inside an action, ticked off by its editors. */
export interface GoalTask {
  title: string;
  due: string | null; // 'YYYY-MM'
  done: boolean;
}

export interface GoalLink {
  type: 'devops' | 'figma' | 'doc' | 'other';
  url: string;
  label: string;
}

export interface Goal {
  id: string;
  slug: string; // stable key for seeding/export
  cycle: string; // the year whose strategy it belongs to, e.g. '2027'
  kind: GoalKind;
  /** disciplines/{id}. Stored on pillars only; the app fills it in below from the pillar. */
  discipline: string | null;
  type: GoalType | null; // only where the level defines types
  order: number; // position among its siblings (1, 2, 3…); the outline number comes from this
  /** Outline number, e.g. '2.3.1.4'. Derived by the app from order and parentage; never stored. */
  code: string;
  parentId: string | null;
  ancestorIds: string[]; // root → parent; for subtree queries
  title: string;
  description: string;
  criteria: string; // measure / how we know / what the business sees, by level
  ownerIds: string[]; // 1–5
  contributorIds: string[];
  teams: Team[]; // at least one
  due: Due | null; // any year, not only its own
  effortDays: number | null; // rough total effort, for projects
  tags: string[];
  links: GoalLink[];
  cadence: Cadence;
  metric: Metric | null; // optional on key results
  tasks: GoalTask[]; // checklist on actions, ≤ 30
  roadmapId: string | null; // the one roadmap it sits on; its column comes from due
  relatedIds: string[]; // up to 20 related items in any discipline; shown on both sides
  // ── server-written only ──
  status: Status; // set by updates after create
  statusOverride?: StatusOverride; // 'auto' or explicit override ('blocked' | 'paused' | 'cancelled')
  rolledUpStatus: Status;
  progress: number | null; // 0–100
  lastUpdateAt: Timestamp | null;
  nextUpdateDue: Timestamp | null; // set by onGoalWritten
  createdAt: Timestamp;
  childCount: number; // goals directly below; kept by onGoalWritten, gates deletion
}

/** Fields a goal's editors may change after creation (status changes go through updates). */
export type GoalEditable = Pick<
  Goal,
  | 'title'
  | 'discipline'
  | 'type'
  | 'description'
  | 'criteria'
  | 'ownerIds'
  | 'contributorIds'
  | 'teams'
  | 'due'
  | 'effortDays'
  | 'tags'
  | 'links'
  | 'cadence'
  | 'metric'
  | 'tasks'
  | 'roadmapId'
>;

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  teams: Team[];
}

/** goals/{goalId}/updates/{id} (UPD-1). Status and value are fixed once posted. */
export interface GoalUpdate {
  id: string;
  authorId: string;
  status: Status;
  statusOverride?: StatusOverride;
  value: number | null; // key results with a metric only
  summary: string; // required, ≤ 500 chars
  risks: string;
  decisions: string;
  learnings: string;
  createdAt: Timestamp;
}

/** goals/{goalId}/comments/{id}, attached to one update (COM-1). */
export interface UpdateComment {
  id: string;
  updateId: string;
  authorId: string;
  body: string; // ≤ 1000 chars
  createdAt: Timestamp;
}

/** disciplines/{id}: a team with its own strategy (Dev, UX, Vis…). Members add more in the app. */
export interface Discipline {
  id: string; // short slug, e.g. 'vis'
  name: string; // 'Visualisation'
  short: string; // prefix shown before outline numbers across disciplines, e.g. 'VIS'
  order: number; // position in the switcher
}

/** roadmaps/{id}: a team's own roadmap, across years. Strategy items join it through roadmapId and line up by their due date. */
export interface Roadmap {
  id: string;
  slug: string;
  cycle: string; // the year it was started; it shows items from any year
  discipline: string; // disciplines/{id} it belongs to; items from any discipline can join
  title: string;
  description: string;
  ownerIds: string[];
}
