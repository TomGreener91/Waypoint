import { storeToRefs } from 'pinia';
import { useAuthStore } from '@/stores/auth.store';
import type { Goal, GoalKind } from '@/types/goal';
import { CHILD_KINDS } from '@/utils/goalKinds';

/** UI mirror of the goal rules (GOAL-2) so we only offer actions that will succeed; rules still decide. */
export function useGoalPermissions() {
  const { uid, isAdmin } = storeToRefs(useAuthStore());

  const canEdit = (goal: Goal): boolean =>
    isAdmin.value ||
    goal.ownerId === uid.value ||
    (uid.value !== null && goal.contributorIds.includes(uid.value));

  /** Child kinds the current user may add under `parent` (null = a new pillar). */
  const creatableKinds = (parent: Goal | null): GoalKind[] => {
    if (!parent) return isAdmin.value ? ['pillar'] : [];
    return CHILD_KINDS[parent.kind].filter(
      (kind) => isAdmin.value || (kind !== 'objective' && canEdit(parent)),
    );
  };

  return { canEdit, creatableKinds };
}
