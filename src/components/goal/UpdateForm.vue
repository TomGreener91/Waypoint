<template>
  <form class="space-y-4" novalidate @submit.prevent="save">
    <p v-if="form.saveError.value" class="alert-error" role="alert">
      Couldn't save: {{ form.saveError.value }}
    </p>

    <fieldset v-if="!editing">
      <legend class="field-label">Status</legend>
      <div class="grid gap-2 sm:grid-cols-2">
        <label class="choice-card">
          <input
            v-model="form.statusOverride.value"
            type="radio"
            name="update-override"
            value="auto"
            class="sr-only"
          />
          <span class="choice-card-title flex items-center gap-2">
            Automatic
            <StatusChip :status="autoPreview" />
          </span>
          <span class="choice-card-hint">Calculated from progress, tasks and due date.</span>
        </label>

        <label class="choice-card">
          <input
            v-model="form.statusOverride.value"
            type="radio"
            name="update-override"
            value="blocked"
            class="sr-only"
          />
          <span class="choice-card-title flex items-center gap-2">
            <StatusChip status="blocked" />
          </span>
          <span class="choice-card-hint">Flag a blocker until an update clears it.</span>
        </label>

        <label class="choice-card">
          <input
            v-model="form.statusOverride.value"
            type="radio"
            name="update-override"
            value="paused"
            class="sr-only"
          />
          <span class="choice-card-title flex items-center gap-2">
            <StatusChip status="paused" />
          </span>
          <span class="choice-card-hint">On hold; pauses overdue update reminders.</span>
        </label>

        <label
          v-if="presetStatus === 'cancelled' || goal.status === 'cancelled'"
          class="choice-card"
        >
          <input
            v-model="form.statusOverride.value"
            type="radio"
            name="update-override"
            value="cancelled"
            class="sr-only"
          />
          <span class="choice-card-title flex items-center gap-2">
            <StatusChip status="cancelled" />
          </span>
          <span class="choice-card-hint">Archive and hide from default views.</span>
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
  import { computed } from 'vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { SUMMARY_MAX, useUpdateForm } from '@/composables/useUpdateForm';
  import type { Goal, GoalUpdate, Status } from '@/types/goal';
  import { scheduleHealth } from '@/utils/health';

  const props = defineProps<{ goal: Goal; editing?: GoalUpdate; presetStatus?: Status }>();
  const emit = defineEmits<{ saved: []; cancel: [] }>();

  const autoPreview = computed<Status>(() => {
    if (props.goal.progress === 100) return 'done';
    return scheduleHealth(props.goal)?.status ?? 'on_track';
  });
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
