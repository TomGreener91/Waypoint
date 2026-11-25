import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { editUpdate, postUpdate } from '@/services/updates.service';
import { useAuthStore } from '@/stores/auth.store';
import type { Goal, GoalUpdate, Status, StatusOverride } from '@/types/goal';
import { errorMessage } from '@/utils/errors';
import { scheduleHealth } from '@/utils/health';

export const SUMMARY_MAX = 500;
export const TEXT_MAX = 2000;

function initialOverride(goal: Goal, editing?: GoalUpdate, presetStatus?: Status): StatusOverride {
  if (editing?.statusOverride) return editing.statusOverride;
  if (presetStatus === 'cancelled' || presetStatus === 'blocked' || presetStatus === 'paused') {
    return presetStatus;
  }
  if (goal.statusOverride && goal.statusOverride !== 'auto') return goal.statusOverride;
  return 'auto';
}

/** State and submit for UpdateForm: post a new update (UPD-1) or reword one (UPD-4). */
export function useUpdateForm(goal: Goal, editing?: GoalUpdate, presetStatus?: Status) {
  const { uid } = storeToRefs(useAuthStore());
  const statusOverride = ref<StatusOverride>(initialOverride(goal, editing, presetStatus));
  const status = computed<Status>(() => {
    if (statusOverride.value !== 'auto') return statusOverride.value;
    if (goal.progress === 100) return 'done';
    return scheduleHealth(goal)?.status ?? 'on_track';
  });
  const value = ref(editing?.value?.toString() ?? goal.metric?.current.toString() ?? '');
  const summary = ref(editing?.summary ?? '');
  const risks = ref(editing?.risks ?? '');
  const decisions = ref(editing?.decisions ?? '');
  const learnings = ref(editing?.learnings ?? '');
  const errors = ref<Record<string, string>>({});
  const saving = ref(false);
  const saveError = ref<string | null>(null);
  const hasMetric = computed(() => goal.metric !== null && !editing);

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
        await postUpdate(goal.id, uid.value, {
          ...text,
          status: status.value,
          statusOverride: statusOverride.value,
          value: v,
        });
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
    statusOverride,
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
