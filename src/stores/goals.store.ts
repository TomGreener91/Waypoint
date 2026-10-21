import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { listenCycle } from '@/services/goals.service';
import type { Goal } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { relatedMap, withCodes } from '@/utils/hierarchy';

export const DEFAULT_CYCLE = '2027';

export const useGoalsStore = defineStore('goals', () => {
  const cycle = ref(DEFAULT_CYCLE);
  const goals = ref<Goal[]>([]);
  const loading = ref(false);
  const loaded = ref(false);
  const error = ref<string | null>(null);
  let stop: Unsubscribe | null = null;
  let listeningTo: string | null = null;

  const byId = computed(() => new Map(goals.value.map((g) => [g.id, g])));
  /** Related items for each goal, both directions (VIEW-3). */
  const related = computed(() => relatedMap(goals.value));

  /** Keeps a live listener on the selected cycle; safe to call from every view. */
  function start(): void {
    if (stop && listeningTo === cycle.value) return;
    stop?.();
    listeningTo = cycle.value;
    loading.value = true;
    stop = listenCycle(
      cycle.value,
      (next) => {
        goals.value = withCodes(next);
        loading.value = false;
        loaded.value = true;
        error.value = null;
      },
      (e) => {
        error.value = errorMessage(e);
        loading.value = false;
      },
    );
  }

  /** Stops listening (on sign-out). */
  function stopListening(): void {
    stop?.();
    stop = null;
    listeningTo = null;
    goals.value = [];
    loaded.value = false;
  }

  return { cycle, goals, byId, related, loading, loaded, error, start, stopListening };
});
