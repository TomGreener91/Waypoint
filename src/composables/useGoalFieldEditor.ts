import { computed, nextTick, ref } from 'vue';
import { useGoalForm } from '@/composables/useGoalForm';
import { updateGoal } from '@/services/goals.service';
import type { Goal, GoalEditable } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { LEVEL } from '@/utils/hierarchy';

/** The grouped edit modals on a goal's page. */
export type EditField = 'overview' | 'details' | 'tasks' | 'links';

interface FieldConfig {
  /** Modal heading. */
  title: (goal: Goal) => string;
  /** Stored fields the modal saves; nothing else is written. */
  keys: (goal: Goal) => (keyof GoalEditable)[];
  /** Form error keys that belong to this modal (others are left to their own modal). */
  errors: RegExp;
  /** Wider modal for multi-field and list editors. */
  wide?: boolean;
}

export const EDIT_FIELDS: Record<EditField, FieldConfig> = {
  overview: {
    title: (g) => `Edit ${LEVEL[g.kind].label.toLowerCase()}`,
    keys: (g) =>
      LEVEL[g.kind].metric
        ? ['title', 'description', 'criteria', 'metric']
        : ['title', 'description', 'criteria'],
    errors: /^(title|description|criteria|metric-)/,
    wide: true,
  },
  details: {
    title: () => 'Edit details',
    keys: (g) => [
      ...(g.kind === 'pillar' ? (['discipline'] as const) : []),
      ...(LEVEL[g.kind].types.length ? (['type'] as const) : []),
      'ownerIds',
      'contributorIds',
      'teams',
      'due',
      'roadmapId',
      'effortDays',
      'cadence',
      'tags',
    ],
    errors: /^(discipline|type|owners|teams|due|effort|roadmap|tags)$/,
    wide: true,
  },
  links: { title: () => 'Links', keys: () => ['links'], errors: /^link/, wide: true },
  tasks: { title: () => 'Tasks', keys: () => ['tasks'], errors: /^task/, wide: true },
};

/**
 * Edits one part of a goal in a modal: the whole form is loaded so validation and
 * defaults match, but only that part's fields are saved.
 */
export function useGoalFieldEditor(goal: Goal, field: EditField) {
  const form = useGoalForm(goal.kind, goal);
  const config = EDIT_FIELDS[field];
  const saving = ref(false);
  const saveError = ref<string | null>(null);

  /** This modal's own validation messages. */
  const errors = computed(() =>
    Object.fromEntries(Object.entries(form.errors.value).filter(([k]) => config.errors.test(k))),
  );

  /** Validates this part and saves just its fields; true when saved. */
  async function save(): Promise<boolean> {
    form.validate();
    const first = Object.keys(errors.value)[0];
    if (first) {
      await nextTick();
      document.getElementById(first)?.focus();
      return false;
    }
    const value = form.toValue();
    const patch: Partial<GoalEditable> = {};
    for (const key of config.keys(goal)) Object.assign(patch, { [key]: value[key] });
    saving.value = true;
    saveError.value = null;
    try {
      await updateGoal(goal.id, patch);
      return true;
    } catch (e) {
      saveError.value = errorMessage(e);
      return false;
    } finally {
      saving.value = false;
    }
  }

  return { form, errors, saving, saveError, save };
}
