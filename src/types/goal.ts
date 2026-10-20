// functions/src/types.ts mirrors this file; keep them in sync.
import type { Timestamp } from 'firebase/firestore';

/** Levels of the strategy tree, top down. The rules per level live in src/utils/hierarchy.ts. */
export type GoalKind = 'pillar' | 'objective' | 'key_result' | 'action';
/** Classification within a level (key results: a project or a group of quick wins). */
/** Classifications; which levels offer which lives in LEVELS/TYPES (src/utils/hierarchy.ts). */
export type GoalType = 'project' | 'quick_wins' | 'quick_win' | 'strategic';
/** Keep in sync with TEAMS in src/utils/hierarchy.ts and teamsOk() in firestore.rules. */
export type Team = 'dev' | 'ux' | 'ui' | 'vis' | 'pm' | 'am' | 'motion';
export type Status = 'on_track' | 'at_risk' | 'off_track' | 'done' | 'paused' | 'cancelled';
/** 'due' = one update by the end of the target quarter; 'none' = rolls up, no updates of its own. */
export type Cadence = 'weekly' | 'fortnightly' | 'monthly' | 'quarterly' | 'due' | 'none';
export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';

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

/** Points a strategy item at one stage of a roadmap (`roadmaps/{roadmapId}`). */
export interface RoadmapLink {
  roadmapId: string;
  stageId: string;
}

export interface GoalLink {
  type: 'jira' | 'github' | 'doc' | 'other';
  url: string;
  label: string;
}

export interface Goal {
  id: string;
  slug: string; // stable key for seeding/export
  cycle: string; // '2027'
  kind: GoalKind;
  type: GoalType | null; // only where the level defines types
  code: string; // outline number, e.g. '2.3.1.4'; '' when unnumbered
  parentId: string | null;
  ancestorIds: string[]; // root → parent; for subtree queries
  title: string;
  description: string;
  criteria: string; // measure / how we know / what the business sees, by level
  ownerIds: string[]; // 1–5
  contributorIds: string[];
  teams: Team[]; // at least one
  targetQuarter: Quarter | null;
  effortDays: number | null; // rough total effort, for projects
  tags: string[];
  links: GoalLink[];
  cadence: Cadence;
  metric: Metric | null; // optional on key results
  tasks: GoalTask[]; // checklist on actions, ≤ 30
  roadmapLinks: RoadmapLink[]; // ≤ 3
  // ── server-written only ──
  status: Status; // set by updates after create
  rolledUpStatus: Status;
  progress: number | null; // 0–100
  lastUpdateAt: Timestamp | null;
  nextUpdateDue: Timestamp | null; // set by onGoalWritten
  createdAt: Timestamp;
}

/** Fields a goal's editors may change after creation (status changes go through updates). */
export type GoalEditable = Pick<
  Goal,
  | 'title'
  | 'code'
  | 'type'
  | 'description'
  | 'criteria'
  | 'ownerIds'
  | 'contributorIds'
  | 'teams'
  | 'targetQuarter'
  | 'effortDays'
  | 'tags'
  | 'links'
  | 'cadence'
  | 'metric'
  | 'tasks'
  | 'roadmapLinks'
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

export type Horizon = 'now' | 'next' | 'later';

/** One thing a roadmap stage delivers. */
export interface RoadmapItem {
  title: string;
  notes: string;
}

/** A stage of a roadmap; strategy items link to a stage via RoadmapLink. */
export interface RoadmapStage {
  id: string; // stable within the roadmap, e.g. 'stage-1'
  name: string; // 'v1.0 foundation'
  horizon: Horizon | null;
  description: string;
  items: RoadmapItem[];
}

/** roadmaps/{id}: a team's own roadmap, outside the goal tree. */
export interface Roadmap {
  id: string;
  slug: string;
  cycle: string;
  title: string;
  description: string;
  ownerIds: string[];
  stages: RoadmapStage[];
}
