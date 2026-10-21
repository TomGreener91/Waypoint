import { computed, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { useGoalFilters } from '@/composables/useGoalFilters';
import { useGoalTree } from '@/composables/useGoalTree';
import { useTreeNavigation } from '@/composables/useTreeNavigation';
import { swapOrder } from '@/services/goals.service';
import { ALL, useDisciplinesStore } from '@/stores/disciplines.store';
import { useGoalsStore } from '@/stores/goals.store';
import { useUsersStore } from '@/stores/users.store';
import type { UserProfile } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

/** TreeView wiring: cycle data → filters (VIEW-2) → tree (VIEW-1) → keyboard model (NFR-3). */
export function useStrategyTree() {
  const route = useRoute();
  const router = useRouter();
  const goalsStore = useGoalsStore();
  const { goals, byId, cycle, loading, loaded, error } = storeToRefs(goalsStore);
  const { byId: usersById } = storeToRefs(useUsersStore());

  const disciplinesStore = useDisciplinesStore();
  const { selected, sorted: disciplines } = storeToRefs(disciplinesStore);
  // A shared link (?d=vis) opens on that discipline; switching keeps the URL in step.
  const fromQuery = route.query.d;
  if (typeof fromQuery === 'string' && fromQuery) selected.value = fromQuery;
  watch(selected, (d) => {
    if (route.query.d !== d) {
      void router.replace({
        query: { ...route.query, d: d === ALL ? undefined : d, focus: undefined },
      });
    }
  });
  const scoped = computed(() => goals.value.filter((g) => disciplinesStore.shows(g)));
  const disciplineRank = (g: { discipline: string | null }) =>
    disciplines.value.findIndex((d) => d.id === g.discipline);

  const filtering = useGoalFilters(scoped);
  const owners = computed(() =>
    filtering.ownerIds.value
      .map((id) => usersById.value.get(id))
      .filter((u): u is UserProfile => !!u)
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  const treeEl = ref<HTMLElement | null>(null);
  const { roots } = useGoalTree(filtering.visibleGoals, disciplineRank);
  // Enter opens the goal page; arrows, Space, Home and End stay in the tree.
  /** Opens a goal page (Enter or double-click on a row). */
  const openGoal = (id: string) => void router.push({ name: 'goal', params: { id } });
  const nav = useTreeNavigation(roots, treeEl, openGoal, (id, step) => void reorder(id, step));

  /** The visible siblings around a goal in the outline, and where it sits among them. */
  const siblingsOf = (id: string) => {
    const items = nav.visible.value;
    const me = items.find((v) => v.node.goal.id === id);
    const sibs = me ? items.filter((v) => v.parentId === me.parentId && v.level === me.level) : [];
    return { sibs, index: me ? sibs.indexOf(me) : -1 };
  };
  const canMove = (id: string | null, step: -1 | 1): boolean => {
    if (!id) return false;
    const { sibs, index } = siblingsOf(id);
    return index >= 0 && !!sibs[index + step];
  };

  const reorderError = ref<string | null>(null);
  const reorderNote = ref('');
  /** Swaps a goal with the sibling above (-1) or below (1); the outline numbers follow. */
  async function reorder(id: string, step: -1 | 1): Promise<void> {
    const { sibs, index } = siblingsOf(id);
    const me = sibs[index];
    const other = sibs[index + step];
    if (!me || !other) return;
    reorderError.value = null;
    try {
      await swapOrder(me.node.goal, other.node.goal);
      reorderNote.value = `Moved ${step < 0 ? 'up' : 'down'}: ${me.node.goal.title}`;
    } catch (e) {
      reorderError.value = errorMessage(e);
    }
  }

  const activeGoal = computed(() =>
    nav.tabbableId.value ? byId.value.get(nav.tabbableId.value) : undefined,
  );

  // Coming back from a goal page or form with ?focus=<id> lands focus on that goal.
  function focusFromQuery(): void {
    const focus = route.query.focus;
    const goal = typeof focus === 'string' && loaded.value ? byId.value.get(focus) : undefined;
    if (goal) void nav.focusNode(goal.id, goal.ancestorIds);
  }
  onMounted(() => {
    goalsStore.start();
    focusFromQuery();
  });
  watch([() => route.query.focus, loaded], focusFromQuery, { flush: 'post' });

  return {
    goals: scoped,
    cycle,
    loading,
    loaded,
    error,
    usersById,
    owners,
    treeEl,
    roots,
    activeGoal,
    openGoal,
    canMove,
    reorder,
    reorderError,
    reorderNote,
    ...filtering,
    ...nav,
  };
}
