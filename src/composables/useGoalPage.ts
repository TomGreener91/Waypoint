import { computed, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute } from 'vue-router';
import { useGoalActivity } from '@/composables/useGoalActivity';
import { useGoalPermissions } from '@/composables/useGoalPermissions';
import { useGoalsStore } from '@/stores/goals.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
import { useUsersStore } from '@/stores/users.store';
import type { Goal, Status } from '@/types/goal';
import { compareGoals } from '@/utils/hierarchy';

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
    goals.value.filter((g) => g.parentId === goal.value?.id).sort(compareGoals),
  );
  const owners = computed(() => goal.value?.ownerIds.map((id) => usersById.value.get(id)) ?? []);
  const contributors = computed(
    () => goal.value?.contributorIds.map((id) => usersById.value.get(id)?.name ?? 'Unknown') ?? [],
  );
  // Only ever link out to http(s), whatever ended up in the data.
  const links = computed(() => goal.value?.links.filter((l) => isWebUrl(l.url)) ?? []);
  const editable = computed(() => !!goal.value && canEdit(goal.value));
  const targets = computed(() => (goal.value ? moveTargets(goal.value, goals.value) : []));
  const roadmapsStore = useRoadmapsStore();
  /** The roadmap stages this item delivers (links to deleted stages drop out). */
  const roadmapStages = computed(() =>
    (goal.value?.roadmapLinks ?? [])
      .map((l) => roadmapsStore.resolve(l))
      .filter((r): r is NonNullable<typeof r> => r !== null),
  );

  /**
   * Progress to show: an action's comes straight from its ticked tasks (ROLL-2), so ticking one
   * moves the bar at once instead of waiting for the roll-up Function to write it back.
   */
  const shownProgress = computed(() => {
    const g = goal.value;
    if (!g) return null;
    if (g.kind !== 'action' || !g.tasks.length || g.status === 'cancelled') return g.progress;
    if (g.status === 'done') return 100;
    return (g.tasks.filter((t) => t.done).length / g.tasks.length) * 100;
  });

  /** Which panel is open: posting an update (optionally preset, e.g. cancelling) or moving. */
  const panel = ref<{ type: 'update'; preset?: Status } | { type: 'move' } | null>(null);

  const { updates, commentsByUpdate, deltas, error } = useGoalActivity(goal);
  onMounted(() => goalsStore.start());

  return {
    loaded,
    goal,
    ancestors,
    children,
    owners,
    contributors,
    links,
    editable,
    targets,
    roadmapStages,
    shownProgress,
    panel,
    updates,
    commentsByUpdate,
    deltas,
    error,
  };
}
