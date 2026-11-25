import { computed, ref, watch, type Ref } from 'vue';
import type { EditField } from '@/composables/useGoalFieldEditor';
import type { Goal, Status } from '@/types/goal';
import { KIND_LABELS } from '@/utils/hierarchy';

/** What the goal page's action modal is doing: posting an update, moving, or cancelling/deleting. */
export type GoalPanel =
  | { type: 'update'; preset?: Status }
  | { type: 'move' }
  | { type: 'remove' }
  | null;

/**
 * The goal page's modals (EDIT-1, EDIT-3): one for updates, cancelling and moving, one for
 * editing a part. Both close when you go to another goal.
 */
export function useGoalModals(goal: Ref<Goal | undefined>, panel: Ref<GoalPanel>) {
  /** Which part is open for editing, if any. */
  const editing = ref<EditField | null>(null);

  /** Subtitle for both modals: which item it's about, e.g. "2.3.1 Unreal framework v1.0". */
  const heading = computed(() =>
    goal.value ? [goal.value.code, goal.value.title].filter(Boolean).join(' ') : '',
  );

  const panelTitle = computed(() => {
    const p = panel.value;
    if (!p || !goal.value) return '';
    if (p.type === 'move') return 'Move';
    if (p.type === 'remove') return 'Cancel or delete';
    return p.preset === 'cancelled'
      ? `Cancel this ${KIND_LABELS[goal.value.kind].toLowerCase()}`
      : 'Post an update';
  });

  watch(
    () => goal.value?.id,
    () => {
      panel.value = null;
      editing.value = null;
    },
  );

  return { editing, heading, panelTitle };
}
