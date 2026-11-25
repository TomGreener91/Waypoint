import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { updateGoal } from '@/services/goals.service';
import { useDisciplinesStore } from '@/stores/disciplines.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
import type { Cadence, Goal } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

/**
 * Single-choice details on a goal's page (EDIT-1): discipline, roadmap and update rhythm save
 * as soon as one is picked, with the outcome announced next to them.
 */
export function useGoalQuickEdit(goal: () => Goal) {
  const { sorted: disciplines } = storeToRefs(useDisciplinesStore());
  const { sorted: roadmaps } = storeToRefs(useRoadmapsStore());
  const saving = ref(false);
  const error = ref<string | null>(null);
  const saved = ref<string | null>(null);

  /** Roadmaps grouped by discipline: an item can join a roadmap in any discipline. */
  const roadmapGroups = computed(() =>
    disciplines.value
      .map((d) => ({
        label: d.name,
        roadmaps: roadmaps.value.filter((r) => r.discipline === d.id),
      }))
      .filter((g) => g.roadmaps.length),
  );

  async function save(
    fields: { discipline: string } | { roadmapId: string | null } | { cadence: Cadence },
    what: string,
  ): Promise<void> {
    saving.value = true;
    error.value = null;
    saved.value = null;
    try {
      await updateGoal(goal().id, fields);
      saved.value = `${what} saved.`;
    } catch (e) {
      error.value = `Couldn't save ${what.toLowerCase()}: ${errorMessage(e)}`;
    } finally {
      saving.value = false;
    }
  }

  /** Moves a pillar (and everything under it) to another discipline. */
  const setDiscipline = (id: string) => save({ discipline: id }, 'Discipline');
  /** Puts it on a roadmap, or takes it off ('' = none). */
  const setRoadmap = (id: string) => save({ roadmapId: id || null }, 'Roadmap');
  /** Changes how often updates are expected. */
  const setCadence = (cadence: Cadence) => save({ cadence }, 'Updates');

  return {
    disciplines,
    roadmapGroups,
    saving,
    error,
    saved,
    setDiscipline,
    setRoadmap,
    setCadence,
  };
}
