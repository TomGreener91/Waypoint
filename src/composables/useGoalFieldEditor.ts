import { computed, nextTick, ref } from 'vue';
import { useGoalForm } from '@/composables/useGoalForm';
import { updateGoal } from '@/services/goals.service';
import type { Goal, GoalEditable } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { LEVEL } from '@/utils/hierarchy';

/** The parts of a goal that open in a modal from its page. */
export type EditField =
  | 'title'
  | 'criteria'
  | 'description'
  | 'type'
  | 'people'
  | 'teams'
  | 'due'
  | 'roadmap'
  | 'effort'
  | 'tags'
  | 'links'
  | 'tasks'
  | 'metric';

interface FieldConfig {
  /** Modal heading. */
  title: (goal: Goal) => string;
  /** Stored fields the modal saves; nothing else is written. */
  keys: (keyof GoalEditable)[];
  /** Form error keys that belong to this modal (others are left to their own modal). */
  errors: RegExp;
  /** Wider modal for list editors. */
  wide?: boolean;
}

export const EDIT_FIELDS: Record<EditField, FieldConfig> = {
  title: { title: () => 'Title', keys: ['title'], errors: /^title$/ },
  criteria: {
    title: (g) => LEVEL[g.kind].criteriaLabel,
    keys: ['criteria'],
    errors: /^criteria$/,
  },
  description: {
    title: () => 'Description',
    keys: ['description'],
    errors: /^description$/,
    wide: true,
  },
  // A new type brings its usual update rhythm, and drops effort if it no longer carries any.
  type: { title: () => 'Type', keys: ['type', 'cadence', 'effortDays'], errors: /^type$/ },
  people: {
    title: () => 'Owner and contributors',
    keys: ['ownerIds', 'contributorIds'],
    errors: /^owners$/,
    wide: true,
  },
  teams: { title: () => 'Teams', keys: ['teams'], errors: /^teams$/ },
  due: { title: () => 'Due date', keys: ['due'], errors: /^due$/ },
  roadmap: { title: () => 'Roadmap', keys: ['roadmapId'], errors: /^roadmap$/, wide: true },
  effort: { title: () => 'Effort', keys: ['effortDays'], errors: /^effort$/ },
  tags: { title: () => 'Tags', keys: ['tags'], errors: /^tags$/ },
  links: { title: () => 'Links', keys: ['links'], errors: /^link/, wide: true },
  tasks: { title: () => 'Tasks', keys: ['tasks'], errors: /^task/, wide: true },
  metric: { title: () => 'Measure', keys: ['metric'], errors: /^metric-/, wide: true },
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
    for (const key of config.keys) Object.assign(patch, { [key]: value[key] });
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
