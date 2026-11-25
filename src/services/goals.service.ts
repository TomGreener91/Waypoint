import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { Goal, GoalEditable, GoalKind, GoalTask } from '@/types/goal';

const goals = collection(db, 'goals');

/**
 * Listens to a few whole years with one query (NFR-2, YEAR-3): the year being viewed and its
 * neighbours. Trees are built client-side.
 */
export function listenYears(
  years: string[],
  onData: (goals: Goal[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(goals, where('cycle', 'in', years)),
    (snap) => onData(snap.docs.map((d) => ({ ...(d.data() as Omit<Goal, 'id'>), id: d.id }))),
    onError,
  );
}

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

/** Creates a goal under `parent` (null for a pillar) at position `order`, server fields at their defaults. */
export async function createGoal(
  kind: GoalKind,
  parent: Goal | null,
  cycle: string,
  fields: GoalEditable,
  order: number,
): Promise<string> {
  const ref = await addDoc(goals, {
    ...fields,
    order,
    relatedIds: [],
    slug: `${slugify(fields.title) || 'goal'}-${Math.random().toString(36).slice(2, 7)}`,
    cycle,
    kind,
    parentId: parent?.id ?? null,
    ancestorIds: parent ? [...parent.ancestorIds, parent.id] : [],
    // Server-owned from here on (Functions); rules require these exact starting values.
    status: 'on_track',
    rolledUpStatus: 'on_track',
    progress: null,
    lastUpdateAt: null,
    nextUpdateDue: null,
    createdAt: serverTimestamp(),
    childCount: 0,
  });
  return ref.id;
}

/** The year a goal belongs to, for opening one outside the loaded years; null if it's gone. */
export async function goalYear(id: string): Promise<string | null> {
  const snap = await getDoc(doc(goals, id));
  return snap.exists() ? (snap.get('cycle') as string) : null;
}

/** Saves edits to some or all of a goal's editable fields (never status or other server fields). */
export function updateGoal(id: string, fields: Partial<GoalEditable>): Promise<void> {
  return updateDoc(doc(goals, id), { ...fields });
}

/** Deletes a mistake (GOAL-10): nothing below it, never updated; rules enforce it. */
export function deleteGoal(id: string): Promise<void> {
  return deleteDoc(doc(goals, id));
}

/** Saves the task checklist (ticking a task off). */
export function saveTasks(id: string, tasks: GoalTask[]): Promise<void> {
  return updateDoc(doc(goals, id), { tasks });
}

/** Re-parents a goal to position `order` (GOAL-7); a Function then fixes its descendants' ancestorIds. */
export function moveGoal(goal: Goal, newParent: Goal, order: number): Promise<void> {
  return updateDoc(doc(goals, goal.id), {
    parentId: newParent.id,
    ancestorIds: [...newParent.ancestorIds, newParent.id],
    order,
  });
}

/** Relates two goals (any discipline); stored once, shown on both (VIEW-3). */
export function addRelated(goal: Goal, otherId: string): Promise<void> {
  return updateDoc(doc(goals, goal.id), {
    relatedIds: [...new Set([...goal.relatedIds, otherId])],
  });
}

/** Unrelates two goals, whichever of them holds the link. */
export function removeRelated(a: Goal, b: Goal): Promise<void> {
  const batch = writeBatch(db);
  if (a.relatedIds.includes(b.id)) {
    batch.update(doc(goals, a.id), { relatedIds: a.relatedIds.filter((id) => id !== b.id) });
  }
  if (b.relatedIds.includes(a.id)) {
    batch.update(doc(goals, b.id), { relatedIds: b.relatedIds.filter((id) => id !== a.id) });
  }
  return batch.commit();
}

/** Swaps two siblings' positions in one write, so their outline numbers trade places. */
export function swapOrder(a: Goal, b: Goal): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(goals, a.id), { order: b.order });
  batch.update(doc(goals, b.id), { order: a.order });
  return batch.commit();
}
