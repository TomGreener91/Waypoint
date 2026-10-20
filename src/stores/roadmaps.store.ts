import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { listenRoadmaps } from '@/services/roadmaps.service';
import { DEFAULT_CYCLE } from '@/stores/goals.store';
import type { Roadmap } from '@/types/goal';
import { compareTitles } from '@/utils/hierarchy';
import { errorMessage } from '@/utils/errors';

export const useRoadmapsStore = defineStore('roadmaps', () => {
  const roadmaps = ref<Roadmap[]>([]);
  const loaded = ref(false);
  const error = ref<string | null>(null);
  let stop: Unsubscribe | null = null;

  const sorted = computed(() =>
    [...roadmaps.value].sort((a, b) => compareTitles(a.title, b.title)),
  );
  const byId = computed(() => new Map(roadmaps.value.map((r) => [r.id, r])));

  /** Starts the roadmaps listener once per session. */
  function start(): void {
    if (stop) return;
    stop = listenRoadmaps(
      DEFAULT_CYCLE,
      (next) => {
        roadmaps.value = next;
        loaded.value = true;
        error.value = null;
      },
      (e) => (error.value = errorMessage(e)),
    );
  }

  /** Stops listening (on sign-out). */
  function stopListening(): void {
    stop?.();
    stop = null;
    roadmaps.value = [];
    loaded.value = false;
  }

  return { roadmaps, sorted, byId, loaded, error, start, stopListening };
});
