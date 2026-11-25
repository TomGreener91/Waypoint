import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';
import { createGoal } from '@/services/goals.service';
import { useAuthStore } from '@/stores/auth.store';
import { useDisciplinesStore } from '@/stores/disciplines.store';
import { useGoalsStore } from '@/stores/goals.store';
import type { Goal, GoalEditable, GoalKind } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { defaultCadence, LEVEL, nextOrder } from '@/utils/hierarchy';

/** What a new-item modal is adding: a kind under a parent (null for a pillar). */
export interface CreateTarget {
  kind: GoalKind;
  parent: Goal | null;
}

/**
 * Adds an item from a modal (EDIT-2): it asks only for what's needed to create it, then opens
 * its page, where everything else is edited in place.
 */
export function useGoalCreate() {
  const router = useRouter();
  const { all, cycle } = storeToRefs(useGoalsStore());
  const { uid, profile } = storeToRefs(useAuthStore());
  const { selected, sorted: disciplines } = storeToRefs(useDisciplinesStore());

  const target = ref<CreateTarget | null>(null);
  const saving = ref(false);
  const saveError = ref<string | null>(null);

  /** Opens the modal for a new `kind` under `parent`. */
  function open(kind: GoalKind, parent: Goal | null): void {
    target.value = { kind, parent };
    saveError.value = null;
  }

  function close(): void {
    target.value = null;
  }

  /** Starting values: you own it; it takes its parent's teams and due date. */
  function initialFor({ kind, parent }: CreateTarget): GoalEditable {
    const level = LEVEL[kind];
    const type = level.typeRequired ? (level.types[0] ?? null) : null;
    return {
      title: '',
      discipline: kind === 'pillar' ? selected.value || (disciplines.value[0]?.id ?? null) : null,
      type,
      description: '',
      criteria: '',
      ownerIds: uid.value ? [uid.value] : [],
      contributorIds: [],
      teams: [...(parent?.teams ?? (profile.value?.teams.length ? profile.value.teams : ['dev']))],
      due: parent?.due ?? null,
      effortDays: null,
      tags: [],
      links: [],
      cadence: defaultCadence(kind, type),
      metric: null,
      tasks: level.tasks ? [{ title: 'Complete the action', due: null, done: false }] : [],
      roadmapId: null,
    };
  }

  /** Creates it last under its parent, in the parent's year (or the year viewed), then opens it. */
  async function create(value: GoalEditable): Promise<void> {
    const t = target.value;
    if (!t) return;
    const year = t.parent?.cycle ?? cycle.value;
    saving.value = true;
    saveError.value = null;
    try {
      const sameYear = all.value.filter((g) => g.cycle === year);
      const id = await createGoal(
        t.kind,
        t.parent,
        year,
        value,
        nextOrder(sameYear, t.parent?.id ?? null),
      );
      target.value = null;
      await router.push({ name: 'goal', params: { id } });
    } catch (e) {
      saveError.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }

  return { target, open, close, initialFor, create, saving, saveError };
}
