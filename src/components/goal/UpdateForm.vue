<template>
  <form class="space-y-4" novalidate @submit.prevent="save">
    <p v-if="form.saveError.value" class="alert-error" role="alert">
      Couldn't save: {{ form.saveError.value }}
    </p>

    <fieldset v-if="!editing">
      <legend class="field-label">Status</legend>
      <div class="flex flex-wrap gap-2">
        <label
          v-for="s in STATUSES"
          :key="s"
          class="border-rule-strong bg-sheet hover:border-ink-2 has-[:checked]:border-ink has-[:checked]:ring-ink has-[:focus-visible]:outline-accent cursor-pointer rounded-[5px] border px-2.5 py-1.5 has-[:checked]:ring-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
        >
          <input
            v-model="form.status.value"
            type="radio"
            name="update-status"
            :value="s"
            class="sr-only"
          />
          <StatusChip :status="s" />
        </label>
      </div>
    </fieldset>
    <p v-else class="field-hint">
      Status and value stay as posted; you can reword the text for 24 hours.
    </p>

    <div v-if="form.hasMetric.value" class="max-w-xs">
      <label for="update-value" class="field-label">
        Current value <span class="muted">({{ goal.metric?.unit }})</span>
      </label>
      <input
        id="update-value"
        v-model="form.value.value"
        class="field-input"
        inputmode="decimal"
        :aria-invalid="!!errors['update-value']"
        :aria-describedby="errors['update-value'] ? 'update-value-error' : 'update-value-hint'"
      />
      <p v-if="errors['update-value']" id="update-value-error" class="field-error">
        {{ errors['update-value'] }}
      </p>
      <p v-else id="update-value-hint" class="field-hint">
        Target {{ goal.metric?.target }}; leave blank if it hasn't changed.
      </p>
    </div>

    <div v-for="field in FIELDS" :key="field.key">
      <label :for="`update-${field.key}`" class="field-label">
        {{ field.label }} <span v-if="!field.required" class="muted">(optional)</span>
      </label>
      <textarea
        :id="`update-${field.key}`"
        v-model="form[field.key].value"
        class="field-input"
        :rows="field.required ? 3 : 2"
        :placeholder="field.placeholder"
        :aria-invalid="!!errors[`update-${field.key}`]"
        :aria-describedby="`update-${field.key}-meta`"
      ></textarea>
      <p :id="`update-${field.key}-meta`" class="mt-1 flex justify-between gap-2 text-sm">
        <span class="text-status-bad">{{ errors[`update-${field.key}`] }}</span>
        <span v-if="field.required" class="code text-xs">
          {{ form.summary.value.length }} / {{ SUMMARY_MAX }}
        </span>
      </p>
    </div>

    <div class="flex flex-wrap gap-3">
      <button type="submit" class="btn-action" :disabled="form.saving.value">
        {{ form.saving.value ? 'Saving…' : editing ? 'Save changes' : 'Post update' }}
      </button>
      <button type="button" class="btn-quiet" :disabled="form.saving.value" @click="emit('cancel')">
        Cancel
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { SUMMARY_MAX, useUpdateForm } from '@/composables/useUpdateForm';
  import type { Goal, GoalUpdate, Status } from '@/types/goal';

  const props = defineProps<{ goal: Goal; editing?: GoalUpdate; presetStatus?: Status }>();
  const emit = defineEmits<{ saved: []; cancel: [] }>();

  const STATUSES: Status[] = ['on_track', 'at_risk', 'off_track', 'done', 'paused', 'cancelled'];
  const FIELDS = [
    {
      key: 'summary',
      label: 'Summary',
      required: true,
      placeholder: 'What changed since the last update?',
    },
    { key: 'risks', label: 'Risks', required: false, placeholder: 'What might stop us?' },
    {
      key: 'decisions',
      label: 'Decisions',
      required: false,
      placeholder: 'What did we decide, and why?',
    },
    { key: 'learnings', label: 'Learnings', required: false, placeholder: 'What did we learn?' },
  ] as const;

  const form = useUpdateForm(props.goal, props.editing, props.presetStatus);
  const errors = form.errors;

  async function save(): Promise<void> {
    if (await form.submit()) emit('saved');
    else document.getElementById(Object.keys(errors.value)[0] ?? '')?.focus();
  }
</script>
