import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { listenDisciplines } from '@/services/disciplines.service';
import type { Discipline, Goal } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

/** 'all' shows every discipline together. */
export const ALL = 'all';
const STORAGE_KEY = 'waypoint.discipline';

const readSaved = (): string => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ALL;
  } catch {
    return ALL;
  }
};

export const useDisciplinesStore = defineStore('disciplines', () => {
  const disciplines = ref<Discipline[]>([]);
  const loaded = ref(false);
  const error = ref<string | null>(null);
  /** The discipline the views show; remembered per browser. */
  const selected = ref<string>(readSaved());
  let stop: Unsubscribe | null = null;

  const sorted = computed(() =>
    [...disciplines.value].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
  );
  const byId = computed(() => new Map(disciplines.value.map((d) => [d.id, d])));
  const current = computed(() => byId.value.get(selected.value));

  /** Whether a goal belongs in the current view. */
  const shows = (goal: Pick<Goal, 'discipline'>): boolean =>
    selected.value === ALL || goal.discipline === selected.value;

  /** "VIS 2.3.1": the outline number with its discipline, for lists that mix disciplines. */
  const prefixed = (goal: Pick<Goal, 'discipline' | 'code'>): string => {
    const short = goal.discipline ? byId.value.get(goal.discipline)?.short : undefined;
    return [short, goal.code].filter(Boolean).join(' ');
  };

  watch(selected, (id) => {
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  });

  // A remembered discipline that no longer exists falls back to all.
  watch([loaded, byId], () => {
    if (loaded.value && selected.value !== ALL && !byId.value.has(selected.value)) {
      selected.value = ALL;
    }
  });

  /** Starts the listener once per session. */
  function start(): void {
    if (stop) return;
    stop = listenDisciplines(
      (next) => {
        disciplines.value = next;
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
    disciplines.value = [];
    loaded.value = false;
  }

  return {
    disciplines,
    sorted,
    byId,
    loaded,
    error,
    selected,
    current,
    shows,
    prefixed,
    start,
    stopListening,
  };
});
