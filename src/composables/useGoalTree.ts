import { computed, type Ref } from 'vue';
import type { Goal } from '@/types/goal';
import { KIND_ORDER } from '@/utils/goalKinds';

export interface GoalTreeNode {
  goal: Goal;
  children: GoalTreeNode[];
}

const bySiblingOrder = (a: Goal, b: Goal) =>
  KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title);

/** Builds the goal tree from the flat cycle list (one query, no per-node reads). */
export function useGoalTree(goals: Ref<Goal[]>) {
  const roots = computed<GoalTreeNode[]>(() => {
    const ids = new Set(goals.value.map((g) => g.id));
    const childrenOf = new Map<string | null, Goal[]>();
    for (const goal of goals.value) {
      // A goal whose parent isn't in this cycle is shown at the root rather than lost.
      const key = goal.parentId && ids.has(goal.parentId) ? goal.parentId : null;
      childrenOf.set(key, [...(childrenOf.get(key) ?? []), goal]);
    }
    const build = (parentId: string | null): GoalTreeNode[] =>
      (childrenOf.get(parentId) ?? [])
        .sort(bySiblingOrder)
        .map((goal) => ({ goal, children: build(goal.id) }));
    return build(null);
  });

  return { roots };
}
