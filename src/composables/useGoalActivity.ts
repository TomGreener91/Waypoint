import { computed, onUnmounted, ref, watch, type Ref } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { listenComments, listenUpdates } from '@/services/updates.service';
import type { Goal, GoalUpdate, UpdateComment } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

/** Live updates and comments for one goal page (two listeners), plus value deltas for the timeline. */
export function useGoalActivity(goal: Ref<Goal | undefined>) {
  const updates = ref<GoalUpdate[]>([]);
  const comments = ref<UpdateComment[]>([]);
  const loaded = ref(false);
  const error = ref<string | null>(null);
  let stops: Unsubscribe[] = [];

  const stop = () => {
    stops.forEach((s) => s());
    stops = [];
  };

  watch(
    () => goal.value?.id,
    (id) => {
      stop();
      updates.value = [];
      comments.value = [];
      loaded.value = false;
      if (!id) return;
      const fail = (e: Error) => (error.value = errorMessage(e));
      stops = [
        listenUpdates(
          id,
          (next) => {
            updates.value = next;
            loaded.value = true;
          },
          fail,
        ),
        listenComments(id, (next) => (comments.value = next), fail),
      ];
    },
    { immediate: true },
  );
  onUnmounted(stop);

  const commentsByUpdate = computed(() => {
    const map = new Map<string, UpdateComment[]>();
    for (const c of comments.value) map.set(c.updateId, [...(map.get(c.updateId) ?? []), c]);
    return map;
  });

  /** Change in metric value since the previous reported value (or the baseline). */
  const deltas = computed(() => {
    const map = new Map<string, number>();
    let previous = goal.value?.metric?.baseline ?? null;
    for (const u of [...updates.value].reverse()) {
      if (u.value === null) continue;
      if (previous !== null) map.set(u.id, Math.round((u.value - previous) * 100) / 100);
      previous = u.value;
    }
    return map;
  });

  return { updates, commentsByUpdate, deltas, loaded, error };
}
