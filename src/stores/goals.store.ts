import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { listenYears } from '@/services/goals.service';
import type { Goal } from '@/types/goal';
import { defaultYear, yearOptions, yearWindow } from '@/utils/due';
import { errorMessage } from '@/utils/errors';
import { relatedMap, withCodes } from '@/utils/hierarchy';

const STORAGE_KEY = 'waypoint.year';

const readSaved = (): string | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && /^\d{4}$/.test(saved) ? saved : null;
  } catch {
    return null;
  }
};

const OVERRIDES = new Set(['blocked', 'paused', 'cancelled']);

/**
 * Mirrors task completion immediately on actions so the UI never lags behind Cloud Functions
 * while triggers catch up; the server still writes the canonical values and parent roll-ups.
 */
function withOptimisticActions(list: Goal[]): Goal[] {
  return list.map((g) => {
    if (g.kind !== 'action' || !g.tasks.length || OVERRIDES.has(g.statusOverride ?? '')) {
      return g;
    }
    const done = g.tasks.filter((t) => t.done).length;
    const progress = Math.round((done / g.tasks.length) * 1000) / 10;
    const status = progress === 100 ? 'done' : g.status === 'done' ? 'on_track' : g.status;
    if (progress === g.progress && status === g.status && status === g.rolledUpStatus) return g;
    return { ...g, progress, status, rolledUpStatus: status };
  });
}

/** Numbers each year's outline on its own (YEAR-1): 2027 and 2028 can both have a pillar 2. */
function numberByYear(list: Goal[]): Goal[] {
  const byYear = new Map<string, Goal[]>();
  for (const g of list) byYear.set(g.cycle, [...(byYear.get(g.cycle) ?? []), g]);
  return withOptimisticActions([...byYear.values()].flatMap(withCodes));
}

export const useGoalsStore = defineStore('goals', () => {
  /**
   * The year being viewed (YEAR-1). Set from the route (/:year/…) or the goal being viewed, and
   * remembered per browser; first visits open this year, or next year once Q4 planning starts.
   */
  const cycle = ref(readSaved() ?? defaultYear());
  /** Every goal in the loaded years: the one being viewed and its neighbours. */
  const all = ref<Goal[]>([]);
  const loading = ref(false);
  const loaded = ref(false);
  const error = ref<string | null>(null);
  let stop: Unsubscribe | null = null;
  let listeningTo: string | null = null;

  /** The year being viewed: what the tree, home, Attention and My goals show. */
  const goals = computed(() => all.value.filter((g) => g.cycle === cycle.value));
  /** Any loaded goal, in any of the loaded years (links and roadmaps cross years). */
  const byId = computed(() => new Map(all.value.map((g) => [g.id, g])));
  /** Related items for each goal, both directions, across the loaded years (VIEW-3, YEAR-3). */
  const related = computed(() => relatedMap(all.value));
  /** Years to choose from in the header. */
  const years = computed(() => yearOptions([cycle.value]));

  /** Keeps a live listener on the viewed year and its neighbours; safe to call from every view. */
  function start(): void {
    const window = yearWindow(cycle.value);
    const key = window.join();
    if (stop && listeningTo === key) return;
    stop?.();
    listeningTo = key;
    loading.value = true;
    loaded.value = false;
    stop = listenYears(
      window,
      (next) => {
        all.value = numberByYear(next);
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

  // A new year moves the window; listen again if we were listening.
  watch(cycle, (year) => {
    try {
      localStorage.setItem(STORAGE_KEY, year);
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
    if (stop) start();
  });

  /** Stops listening (on sign-out). */
  function stopListening(): void {
    stop?.();
    stop = null;
    listeningTo = null;
    all.value = [];
    loaded.value = false;
  }

  return {
    cycle,
    years,
    all,
    goals,
    byId,
    related,
    loading,
    loaded,
    error,
    start,
    stopListening,
  };
});
