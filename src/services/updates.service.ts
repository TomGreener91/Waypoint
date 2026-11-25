import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { GoalUpdate, Status, StatusOverride, UpdateComment } from '@/types/goal';

export type UpdateText = Pick<GoalUpdate, 'summary' | 'risks' | 'decisions' | 'learnings'>;
export type NewUpdate = UpdateText & {
  status: Status;
  statusOverride?: StatusOverride;
  value: number | null;
};

// Pending server timestamps read as the local estimate so new items sort correctly at once.
const read = <T>(d: QueryDocumentSnapshot): T =>
  ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as T;

/** Listens to a goal's update timeline, newest first (UPD-3). */
export function listenUpdates(
  goalId: string,
  onData: (updates: GoalUpdate[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'goals', goalId, 'updates'), orderBy('createdAt', 'desc')),
    (snap) => onData(snap.docs.map((d) => read<GoalUpdate>(d))),
    onError,
  );
}

/** Posts an update (UPD-1); a Function then applies it to the goal (UPD-2). */
export async function postUpdate(
  goalId: string,
  authorId: string,
  update: NewUpdate,
): Promise<void> {
  await addDoc(collection(db, 'goals', goalId, 'updates'), {
    ...update,
    authorId,
    createdAt: serverTimestamp(),
  });
}

/** Rewords an update within its 24h window (UPD-4); status and value can't change. */
export function editUpdate(goalId: string, updateId: string, text: UpdateText): Promise<void> {
  return updateDoc(doc(db, 'goals', goalId, 'updates', updateId), { ...text });
}

/** Listens to every comment on a goal's updates, oldest first (one query per goal page). */
export function listenComments(
  goalId: string,
  onData: (comments: UpdateComment[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'goals', goalId, 'comments'), orderBy('createdAt', 'asc')),
    (snap) => onData(snap.docs.map((d) => read<UpdateComment>(d))),
    onError,
  );
}

/** Adds a comment to an update (COM-1). */
export async function addComment(
  goalId: string,
  updateId: string,
  authorId: string,
  body: string,
): Promise<void> {
  await addDoc(collection(db, 'goals', goalId, 'comments'), {
    updateId,
    authorId,
    body,
    createdAt: serverTimestamp(),
  });
}

/** Withdraws your own comment within 24h. */
export function deleteComment(goalId: string, commentId: string): Promise<void> {
  return deleteDoc(doc(db, 'goals', goalId, 'comments', commentId));
}
