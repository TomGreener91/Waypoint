import { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { db } from './admin.js';
import { dueEnd, nextDue } from './cadence.js';
import { autoStatus, goalProgress, rolledUpStatus } from './rollup.js';
import type { Goal } from './types.js';

type GoalDoc = Omit<Goal, 'id'>;

/**
 * Recomputes a goal's rolled-up status, progress and next due date from its own fields and its
 * children. All three are deterministic, so writing only when something changed is the loop guard.
 *
 * Children are read outside the transaction: a query inside it locks every sibling, and siblings
 * written together (ticking tasks, a seed) then queue behind each other. A stale read heals
 * itself, because the write it causes re-triggers a recompute that reads the children afresh.
 */
async function recompute(goalId: string): Promise<void> {
  const ref = db.doc(`goals/${goalId}`);
  const first = await ref.get();
  if (!first.exists) return;
  // Actions are the bottom level; they never have children.
  const children =
    first.get('kind') === 'action'
      ? []
      : (await db.collection('goals').where('parentId', '==', goalId).get()).docs.map(
          (d) => d.data() as GoalDoc,
        );
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const goal = snap.data() as GoalDoc;

    const patch: Record<string, unknown> = {};
    const tasks = goal.tasks ?? [];
    const progress = goalProgress({ ...goal, tasks }, children);
    const dueEndMs = dueEnd(goal.due)?.getTime() ?? null;
    const status = autoStatus({ ...goal, tasks, dueEndMs }, progress);
    if (status !== goal.status) patch.status = status;

    const rolled = rolledUpStatus(
      status,
      children.map((c) => c.rolledUpStatus),
    );
    if (rolled !== goal.rolledUpStatus) patch.rolledUpStatus = rolled;

    const finalProgress = status === 'done' && goal.kind === 'action' ? 100 : progress;
    if (finalProgress !== goal.progress) patch.progress = finalProgress;
    if (children.length !== goal.childCount) patch.childCount = children.length;

    if (goal.createdAt) {
      const from = (goal.lastUpdateAt ?? goal.createdAt).toDate();
      const due = nextDue(from, goal.cadence, goal);
      if ((due?.getTime() ?? null) !== (goal.nextUpdateDue?.toMillis() ?? null)) {
        patch.nextUpdateDue = due ? Timestamp.fromDate(due) : null;
      }
    }
    if (Object.keys(patch).length) tx.update(ref, patch);
  });
}

/** GOAL-7: after a move, rewrites the ancestorIds of everything below the moved goal. */
async function fixDescendants(goalId: string, ancestorIds: string[]): Promise<void> {
  const below = await db.collection('goals').where('ancestorIds', 'array-contains', goalId).get();
  const batch = db.batch();
  for (const d of below.docs) {
    const old = d.get('ancestorIds') as string[];
    batch.update(d.ref, { ancestorIds: [...ancestorIds, ...old.slice(old.indexOf(goalId))] });
  }
  if (!below.empty) await batch.commit();
}

const ROLLUP_INPUTS = ['status', 'rolledUpStatus', 'progress', 'parentId'] as const;

/** ROLL-1–3: keeps roll-up fields current from any goal up to its root. */
export const onGoalWritten = onDocumentWritten('goals/{goalId}', async (event) => {
  const before = event.data?.before.data() as GoalDoc | undefined;
  const after = event.data?.after.data() as GoalDoc | undefined;
  if (!after) {
    // Admins delete only empty, never-updated goals (GOAL-10); the parent recounts and re-rolls.
    if (before?.parentId) await recompute(before.parentId);
    return;
  }
  const goalId = event.params.goalId;

  await recompute(goalId);

  // Changes to this goal's roll-up inputs ripple up: the parent's write re-triggers this
  // function for the parent, and so on to the root.
  const changed = !before || ROLLUP_INPUTS.some((k) => before[k] !== after[k]);
  if (changed) {
    for (const parentId of new Set([after.parentId, before?.parentId])) {
      if (parentId) await recompute(parentId);
    }
  }
  if (before && before.parentId !== after.parentId) {
    await fixDescendants(goalId, after.ancestorIds);
    logger.info('Goal moved', { goalId, from: before.parentId, to: after.parentId });
  }
});
