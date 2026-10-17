import { storeToRefs } from 'pinia';
import { useAuthStore } from '@/stores/auth.store';
import type { Goal, GoalKind } from '@/types/goal';
import { CHILD_KINDS } from '@/utils/hierarchy';

/** UI mirror of the goal rules (GOAL-2) so we only offer actions that will succeed; rules still decide. */
export function useGoalPermissions() {
  const { uid, isAdmin } = storeToRefs(useAuthStore());

  const canEdit = (goal: Goal): boolean =>
    isAdmin.value ||
    (uid.value !== null && goal.ownerIds.includes(uid.value)) ||
    (uid.value !== null && goal.contributorIds.includes(uid.value));

  /** Child kinds the current user may add under `parent` (null = a new pillar). */
  const creatableKinds = (parent: Goal | null): GoalKind[] => {
    if (!parent) return isAdmin.value ? ['pillar'] : [];
    return CHILD_KINDS[parent.kind].filter(
      (kind) => isAdmin.value || (kind !== 'objective' && canEdit(parent)),
    );
  };

  /** GOAL-7: goals `goal` may move under (mirrors validMove in the rules). */
  const moveTargets = (goal: Goal, all: Goal[]): Goal[] => {
    if (!canEdit(goal) || goal.kind === 'pillar') return [];
    if (goal.kind === 'objective' && !isAdmin.value) return [];
    return all.filter(
      (p) =>
        p.id !== goal.parentId &&
        p.id !== goal.id &&
        !p.ancestorIds.includes(goal.id) &&
        CHILD_KINDS[p.kind].includes(goal.kind) &&
        (isAdmin.value || canEdit(p)),
    );
  };

  return { canEdit, creatableKinds, moveTargets };
}
