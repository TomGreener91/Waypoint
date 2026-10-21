import { computed, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { useGoalPermissions } from '@/composables/useGoalPermissions';
import { createGoal, updateGoal } from '@/services/goals.service';
import { useAuthStore } from '@/stores/auth.store';
import { ALL, useDisciplinesStore } from '@/stores/disciplines.store';
import { useGoalsStore } from '@/stores/goals.store';
import type { GoalEditable, GoalKind } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { defaultCadence, KIND_LABELS, LEVEL, nextOrder } from '@/utils/hierarchy';

const param = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** Drives GoalEditView: new goal (`?kind=&parent=`) or edit (`/goals/:id/edit`), with permission checks. */
export function useGoalEditor() {
  const route = useRoute();
  const router = useRouter();
  const goalsStore = useGoalsStore();
  const { goals, byId, cycle, loaded } = storeToRefs(goalsStore);
  const { uid, profile } = storeToRefs(useAuthStore());
  const { selected, sorted: disciplines } = storeToRefs(useDisciplinesStore());
  const { creatableKinds } = useGoalPermissions();

  const saving = ref(false);
  const saveError = ref<string | null>(null);

  const goal = computed(() => byId.value.get(param(route.params.id) ?? ''));
  const parentId = computed(() => (goal.value ? goal.value.parentId : param(route.query.parent)));
  const parent = computed(() => (parentId.value ? byId.value.get(parentId.value) : undefined));
  const kind = computed(
    () => goal.value?.kind ?? (param(route.query.kind) as GoalKind | undefined),
  );
  // Back to the goal (or its parent when adding); the tree for a new pillar.
  const backTo = computed(() => {
    const id = goal.value?.id ?? parent.value?.id;
    return id ? { name: 'goal', params: { id } } : { name: 'tree' };
  });

  const problem = computed(() => {
    if (route.name === 'goal-edit') {
      return goal.value ? null : 'That goal doesn’t exist.';
    }
    if (parentId.value && !parent.value) return 'The parent goal doesn’t exist.';
    if (!kind.value || !creatableKinds(parent.value ?? null).includes(kind.value)) {
      return 'You can’t add that kind of goal here.';
    }
    return null;
  });

  const heading = computed(() =>
    goal.value
      ? `Edit ${KIND_LABELS[goal.value.kind].toLowerCase()}`
      : `New ${KIND_LABELS[kind.value ?? 'pillar'].toLowerCase()}`,
  );

  const initial = computed<GoalEditable | null>(() => {
    if (goal.value) return goal.value;
    if (!uid.value || !kind.value) return null;
    // Required types start on the first option; optional ones start empty.
    const level = LEVEL[kind.value];
    const type = level.typeRequired ? (level.types[0] ?? null) : null;
    return {
      title: '',
      // A new pillar starts in the discipline being viewed (or the first one, from All).
      discipline:
        kind.value === 'pillar'
          ? selected.value !== ALL
            ? selected.value
            : (disciplines.value[0]?.id ?? null)
          : null,
      type,
      description: '',
      criteria: '',
      ownerIds: [uid.value],
      contributorIds: [],
      // Inherit the parent's teams; a new pillar starts with the creator's teams.
      teams: [
        ...(parent.value?.teams ?? (profile.value?.teams.length ? profile.value.teams : ['dev'])),
      ],
      targetQuarter: parent.value?.targetQuarter ?? null,
      effortDays: null,
      tags: [],
      links: [],
      cadence: defaultCadence(kind.value, type),
      metric: null,
      tasks: [],
      roadmapId: null,
    };
  });

  /** The outline number it has (editing) or will get (new items go last under the parent). */
  const outlineCode = computed(() => {
    if (goal.value) return goal.value.code;
    const siblings = goals.value.filter((g) => g.parentId === (parent.value?.id ?? null)).length;
    return parent.value ? `${parent.value.code}.${siblings + 1}` : String(siblings + 1);
  });

  onMounted(() => goalsStore.start());

  /** Creates or updates, then returns to the tree focused on the goal. */
  async function save(value: GoalEditable): Promise<void> {
    if (!kind.value) return;
    saving.value = true;
    saveError.value = null;
    try {
      let id: string;
      if (goal.value) {
        id = goal.value.id;
        await updateGoal(id, value);
      } else {
        id = await createGoal(
          kind.value,
          parent.value ?? null,
          cycle.value,
          value,
          nextOrder(goals.value, parent.value?.id ?? null),
        );
      }
      await router.push({ name: 'goal', params: { id } });
    } catch (e) {
      saveError.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }

  return {
    loaded,
    goal,
    parent,
    kind,
    backTo,
    problem,
    heading,
    initial,
    outlineCode,
    saving,
    saveError,
    save,
  };
}
