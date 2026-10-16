import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { editUpdate, postUpdate } from '@/services/updates.service';
import { useAuthStore } from '@/stores/auth.store';
import type { Goal, GoalUpdate, Status } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

export const SUMMARY_MAX = 500;
export const TEXT_MAX = 2000;

/** State and submit for UpdateForm: post a new update (UPD-1) or reword one (UPD-4). */
export function useUpdateForm(goal: Goal, editing?: GoalUpdate, presetStatus?: Status) {
  const { uid } = storeToRefs(useAuthStore());
  const status = ref<Status>(editing?.status ?? presetStatus ?? goal.status);
  const value = ref(editing?.value?.toString() ?? goal.metric?.current.toString() ?? '');
  const summary = ref(editing?.summary ?? '');
  const risks = ref(editing?.risks ?? '');
  const decisions = ref(editing?.decisions ?? '');
  const learnings = ref(editing?.learnings ?? '');
  const errors = ref<Record<string, string>>({});
  const saving = ref(false);
  const saveError = ref<string | null>(null);
  const hasMetric = computed(() => goal.kind === 'key_result' && !editing);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!summary.value.trim()) e['update-summary'] = 'Write a short summary.';
    if (summary.value.length > SUMMARY_MAX)
      e['update-summary'] = `Keep it under ${SUMMARY_MAX} characters.`;
    for (const [key, text] of [
      ['risks', risks],
      ['decisions', decisions],
      ['learnings', learnings],
    ] as const) {
      if (text.value.length > TEXT_MAX)
        e[`update-${key}`] = `Keep it under ${TEXT_MAX} characters.`;
    }
    if (hasMetric.value && value.value.trim() !== '' && !Number.isFinite(Number(value.value))) {
      e['update-value'] = 'Enter a number, or leave it blank.';
    }
    errors.value = e;
    return Object.keys(e).length === 0;
  }

  /** Saves; resolves true on success so the caller can close the form. */
  async function submit(): Promise<boolean> {
    if (!validate() || !uid.value) return false;
    saving.value = true;
    saveError.value = null;
    const text = {
      summary: summary.value.trim(),
      risks: risks.value.trim(),
      decisions: decisions.value.trim(),
      learnings: learnings.value.trim(),
    };
    try {
      if (editing) await editUpdate(goal.id, editing.id, text);
      else {
        const v = hasMetric.value && value.value.trim() !== '' ? Number(value.value) : null;
        await postUpdate(goal.id, uid.value, { ...text, status: status.value, value: v });
      }
      return true;
    } catch (e) {
      saveError.value = errorMessage(e);
      return false;
    } finally {
      saving.value = false;
    }
  }

  return {
    status,
    value,
    summary,
    risks,
    decisions,
    learnings,
    errors,
    saving,
    saveError,
    hasMetric,
    submit,
  };
}
