import { computed, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { useGoalActivity } from '@/composables/useGoalActivity';
import { useGoalPermissions } from '@/composables/useGoalPermissions';
import { deleteGoal } from '@/services/goals.service';
import { useAuthStore } from '@/stores/auth.store';
import { useGoalsStore } from '@/stores/goals.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
import { useUsersStore } from '@/stores/users.store';
import type { Goal, Status } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { compareGoals, KIND_LABELS } from '@/utils/hierarchy';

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

  // GOAL-10: admins can delete a mistake: nothing below it and no update yet (rules enforce it).
  const router = useRouter();
  const { isAdmin } = storeToRefs(useAuthStore());
  const deletable = computed(
    () =>
      isAdmin.value &&
      !!goal.value &&
      goal.value.lastUpdateAt === null &&
      !goals.value.some((g) => g.parentId === goal.value?.id),
  );
  const deleteError = ref<string | null>(null);

  /** Asks, deletes, then returns to the parent (or the tree for a pillar). */
  async function remove(): Promise<void> {
    const g = goal.value;
    if (!g) return;
    const label = KIND_LABELS[g.kind].toLowerCase();
    if (!window.confirm(`Delete this ${label}, "${g.title}"? This can't be undone.`)) return;
    deleteError.value = null;
    try {
      await deleteGoal(g.id);
      await router.replace(
        g.parentId ? { name: 'goal', params: { id: g.parentId } } : { name: 'tree' },
      );
    } catch (e) {
      deleteError.value = errorMessage(e);
    }
  }
  const targets = computed(() => (goal.value ? moveTargets(goal.value, goals.value) : []));
  const roadmapsStore = useRoadmapsStore();
  /** The roadmap this item sits on, if any. */
  const roadmap = computed(() =>
    goal.value?.roadmapId ? roadmapsStore.byId.get(goal.value.roadmapId) : undefined,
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
    deletable,
    deleteError,
    remove,
    loaded,
    goal,
    ancestors,
    children,
    owners,
    contributors,
    links,
    editable,
    targets,
    roadmap,
    shownProgress,
    panel,
    updates,
    commentsByUpdate,
    deltas,
    error,
  };
}
