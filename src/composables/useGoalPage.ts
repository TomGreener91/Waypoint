import { computed, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { useGoalActivity } from '@/composables/useGoalActivity';
import type { GoalPanel } from '@/composables/useGoalModals';
import { useGoalPermissions } from '@/composables/useGoalPermissions';
import { deleteGoal, goalYear } from '@/services/goals.service';
import { useDisciplinesStore } from '@/stores/disciplines.store';
import { useGoalsStore } from '@/stores/goals.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
import { useUsersStore } from '@/stores/users.store';
import type { Goal } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { compareGoals, KIND_LABELS } from '@/utils/hierarchy';

const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

/** Everything GoalView shows for `/goals/:id` (VIEW-3), from the cycle store plus two listeners. */
export function useGoalPage() {
  const route = useRoute();
  const goalsStore = useGoalsStore();
  const { all, byId, loaded, cycle } = storeToRefs(goalsStore);
  const { byId: usersById } = storeToRefs(useUsersStore());
  const { moveTargets } = useGoalPermissions();

  const goal = computed(() =>
    typeof route.params.id === 'string' ? byId.value.get(route.params.id) : undefined,
  );
  /** Everything in the goal's own year: its tree for children, deletion and moves. */
  const goals = computed(() => all.value.filter((g) => g.cycle === goal.value?.cycle));
  /** True while finding a goal that isn't in the loaded years (e.g. a link to 2025). */
  const finding = ref(false);

  // A goal outside the loaded years: look up its year and load that instead (one read).
  watch(
    [loaded, () => route.params.id],
    async ([isLoaded, id]) => {
      if (!isLoaded || goal.value || typeof id !== 'string' || finding.value) return;
      finding.value = true;
      try {
        const year = await goalYear(id);
        if (year && year !== cycle.value) cycle.value = year;
      } catch {
        // Shown as missing below.
      } finally {
        finding.value = false;
      }
    },
    { immediate: true },
  );
  // Viewing an item puts you in its year and discipline, so the header and Back lead there.
  const disciplinesStore = useDisciplinesStore();
  watch(
    () => goal.value?.cycle,
    (year) => {
      if (year) cycle.value = year;
    },
  );
  watch(
    () => goal.value?.discipline,
    (d) => {
      if (d) disciplinesStore.selected = d;
    },
    { immediate: true },
  );
  const discipline = computed(() =>
    goal.value?.discipline ? disciplinesStore.byId.get(goal.value.discipline) : undefined,
  );
  /** Back to its place in its year's tree; home if its discipline isn't known yet. */
  const backTo = computed(() => {
    const d = goal.value?.discipline ?? disciplinesStore.selected;
    if (!d) return { name: 'home' };
    return {
      name: 'tree',
      params: { year: goal.value?.cycle ?? cycle.value, discipline: d },
      query: goal.value ? { focus: goal.value.id } : {},
    };
  });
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

  // GOAL-10: anyone can delete a mistake: nothing below it and no update yet (rules enforce it).
  const router = useRouter();
  const deletable = computed(
    () =>
      !!goal.value &&
      goal.value.lastUpdateAt === null &&
      !goals.value.some((g) => g.parentId === goal.value?.id),
  );
  const deleteError = ref<string | null>(null);

  /** Deletes a mistake and returns to the parent (or the tree for a pillar). */
  async function remove(skipConfirm = false): Promise<void> {
    const g = goal.value;
    if (!g) return;
    const label = KIND_LABELS[g.kind].toLowerCase();
    if (
      !skipConfirm &&
      !window.confirm(`Delete this ${label}, "${g.title}"? This can't be undone.`)
    )
      return;
    deleteError.value = null;
    try {
      await deleteGoal(g.id);
      await router.replace(
        g.parentId
          ? { name: 'goal', params: { id: g.parentId } }
          : { name: 'tree', params: { year: g.cycle, discipline: g.discipline ?? '' } },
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
  const panel = ref<GoalPanel>(null);

  const { updates, commentsByUpdate, deltas, error } = useGoalActivity(goal);
  onMounted(() => goalsStore.start());

  return {
    deletable,
    deleteError,
    remove,
    loaded,
    finding,
    goal,
    discipline,
    backTo,
    ancestors,
    children,
    owners,
    contributors,
    links,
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
