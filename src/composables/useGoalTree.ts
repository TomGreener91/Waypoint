import { computed, type Ref } from 'vue';
import type { Goal } from '@/types/goal';
import { compareGoals } from '@/utils/hierarchy';

export interface GoalTreeNode {
  goal: Goal;
  children: GoalTreeNode[];
}

/**
 * Builds the goal tree from the flat cycle list (one query, no per-node reads). `rootRank` orders
 * the top level first (e.g. by discipline), before position.
 */
export function useGoalTree(goals: Ref<Goal[]>, rootRank?: (goal: Goal) => number) {
  const roots = computed<GoalTreeNode[]>(() => {
    const ids = new Set(goals.value.map((g) => g.id));
    const childrenOf = new Map<string | null, Goal[]>();
    for (const goal of goals.value) {
      // A goal whose parent isn't in this cycle is shown at the root rather than lost.
      const key = goal.parentId && ids.has(goal.parentId) ? goal.parentId : null;
      childrenOf.set(key, [...(childrenOf.get(key) ?? []), goal]);
    }
    const byRank = (a: Goal, b: Goal) =>
      (rootRank ? rootRank(a) - rootRank(b) : 0) || compareGoals(a, b);
    const build = (parentId: string | null): GoalTreeNode[] =>
      (childrenOf.get(parentId) ?? [])
        .sort(parentId === null ? byRank : compareGoals)
        .map((goal) => ({ goal, children: build(goal.id) }));
    return build(null);
  });

  return { roots };
}
