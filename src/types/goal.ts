// functions/src/types.ts mirrors this file; keep them in sync.
import type { Timestamp } from 'firebase/firestore';

export type GoalKind = 'pillar' | 'objective' | 'key_result' | 'initiative';
/** Keep in sync with TEAMS in src/utils/goalKinds.ts and teamsOk() in firestore.rules. */
export type Team = 'dev' | 'ux' | 'ui' | 'vis' | 'pm' | 'am' | 'motion';
export type Status = 'on_track' | 'at_risk' | 'off_track' | 'done' | 'paused' | 'cancelled';
export type Cadence = 'weekly' | 'fortnightly' | 'monthly' | 'quarterly';
export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface Metric {
  unit: string; // '%', 'ms', 'count', 'score'
  direction: 'increase' | 'decrease';
  baseline: number;
  target: number;
  current: number;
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
  parentId: string | null;
  ancestorIds: string[]; // root → parent; for subtree queries
  title: string;
  description: string;
  ownerIds: string[]; // 1–5
  contributorIds: string[];
  teams: Team[]; // at least one
  targetQuarter: Quarter | null;
  tags: string[];
  links: GoalLink[];
  cadence: Cadence;
  metric: Metric | null; // required for key_result
  // ── server-written only ──
  status: Status; // set by updates after create
  rolledUpStatus: Status;
  progress: number | null; // 0–100
  lastUpdateAt: Timestamp | null;
  nextUpdateDue: Timestamp | null; // set by onGoalWritten on create
  createdAt: Timestamp;
}

/** Fields a goal's editors may change after creation (status changes go through updates). */
export type GoalEditable = Pick<
  Goal,
  | 'title'
  | 'description'
  | 'ownerIds'
  | 'contributorIds'
  | 'teams'
  | 'targetQuarter'
  | 'tags'
  | 'links'
  | 'cadence'
  | 'metric'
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
  value: number | null; // key results only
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
