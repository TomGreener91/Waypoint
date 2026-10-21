import type { Goal, GoalKind } from '@/types/goal';
import { CHILD_KINDS } from '@/utils/hierarchy';

/**
 * GOAL-2: Waypoint is a shared team roadmap, so every signed-in member can add, edit and move
 * anything. What's left here is structure (which kinds go where), mirroring the rules.
 */
export function useGoalPermissions() {
  /** Kinds that can be added under `parent` (null = a new pillar). */
  const creatableKinds = (parent: Goal | null): GoalKind[] =>
    parent ? CHILD_KINDS[parent.kind] : ['pillar'];

  /** GOAL-7: goals `goal` can move under (mirrors validMove in the rules). */
  const moveTargets = (goal: Goal, all: Goal[]): Goal[] =>
    goal.kind === 'pillar'
      ? []
      : all.filter(
          (p) =>
            p.id !== goal.parentId &&
            p.id !== goal.id &&
            !p.ancestorIds.includes(goal.id) &&
            CHILD_KINDS[p.kind].includes(goal.kind),
        );

  return { creatableKinds, moveTargets };
}
