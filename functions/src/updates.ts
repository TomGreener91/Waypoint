import { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { db } from './admin.js';
import { nextDue } from './cadence.js';
import type { Goal, Status, StatusOverride } from './types.js';

const dueOrNull = (d: Date | null) => (d ? Timestamp.fromDate(d) : null);

interface UpdateDoc {
  status: Status;
  statusOverride?: StatusOverride;
  value: number | null;
  createdAt: Timestamp;
}

/** UPD-2: applies a new update to its goal (status, metric value, due dates). */
export const onUpdateCreated = onDocumentCreated(
  'goals/{goalId}/updates/{updateId}',
  async (event) => {
    const update = event.data?.data() as UpdateDoc | undefined;
    if (!update) return;
    const goalRef = db.doc(`goals/${event.params.goalId}`);

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(goalRef);
      if (!snap.exists) return;
      const goal = snap.data() as Omit<Goal, 'id'>;
      // Triggers can arrive out of order; never let an older update overwrite a newer one.
      if (goal.lastUpdateAt && goal.lastUpdateAt.toMillis() > update.createdAt.toMillis()) return;

      const patch: Record<string, unknown> = {
        status: update.status,
        statusOverride: update.statusOverride ?? 'auto',
        lastUpdateAt: update.createdAt,
        nextUpdateDue: dueOrNull(nextDue(update.createdAt.toDate(), goal.cadence, goal)),
      };
      if (update.value !== null && goal.metric) patch['metric.current'] = update.value;
      tx.update(goalRef, patch);
    });
    logger.info('Applied update', { goalId: event.params.goalId, status: update.status });
  },
);
