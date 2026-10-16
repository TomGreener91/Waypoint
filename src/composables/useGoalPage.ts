import { computed, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute } from 'vue-router';
import { useGoalActivity } from '@/composables/useGoalActivity';
import { useGoalPermissions } from '@/composables/useGoalPermissions';
import { useGoalsStore } from '@/stores/goals.store';
import { useUsersStore } from '@/stores/users.store';
import type { Goal, Status } from '@/types/goal';
import { KIND_ORDER } from '@/utils/goalKinds';

const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

/** Everything GoalView shows for `/goals/:id` (VIEW-3), from the cycle store plus two listeners. */
export function useGoalPage() {
  const route = useRoute();
  const goalsStore = useGoalsStore();
  const { goals, byId, loaded } = storeToRefs(goalsStore);
  const { byId: usersById } = storeToRefs(useUsersStore());
  const { canEdit, moveTargets } = useGoalPermissions();

  const goal = computed(() =>
    typeof route.params.id === 'string' ? byId.value.get(route.params.id) : undefined,
  );
  const ancestors = computed(
    () =>
      goal.value?.ancestorIds.map((id) => byId.value.get(id)).filter((g): g is Goal => !!g) ?? [],
  );
  const children = computed(() =>
    goals.value
      .filter((g) => g.parentId === goal.value?.id)
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title)),
  );
  const owner = computed(() => (goal.value ? usersById.value.get(goal.value.ownerId) : undefined));
  const contributors = computed(
    () => goal.value?.contributorIds.map((id) => usersById.value.get(id)?.name ?? 'Unknown') ?? [],
  );
  // Only ever link out to http(s), whatever ended up in the data.
  const links = computed(() => goal.value?.links.filter((l) => isWebUrl(l.url)) ?? []);
  const editable = computed(() => !!goal.value && canEdit(goal.value));
  const targets = computed(() => (goal.value ? moveTargets(goal.value, goals.value) : []));

  /** Which panel is open: posting an update (optionally preset, e.g. cancelling) or moving. */
  const panel = ref<{ type: 'update'; preset?: Status } | { type: 'move' } | null>(null);

  const { updates, commentsByUpdate, deltas, error } = useGoalActivity(goal);
  onMounted(() => goalsStore.start());

  return {
    loaded,
    goal,
    ancestors,
    children,
    owner,
    contributors,
    links,
    editable,
    targets,
    panel,
    updates,
    commentsByUpdate,
    deltas,
    error,
  };
}
