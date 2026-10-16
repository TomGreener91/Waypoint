<template>
  <form class="space-y-6" novalidate @submit.prevent="submit">
    <p v-if="hasErrors" class="alert-error" role="alert">Check the highlighted fields.</p>

    <div>
      <label for="title" class="field-label">Title</label>
      <input
        id="title"
        v-model="form.title.value"
        class="field-input"
        maxlength="200"
        required
        :aria-invalid="!!errors.title"
        :aria-describedby="errors.title ? 'title-error' : undefined"
      />
      <p v-if="errors.title" id="title-error" class="field-error">{{ errors.title }}</p>
    </div>

    <div>
      <label for="description" class="field-label">Description</label>
      <textarea
        id="description"
        v-model="form.description.value"
        class="field-input"
        rows="4"
        :aria-invalid="!!errors.description"
        :aria-describedby="errors.description ? 'description-error' : undefined"
      ></textarea>
      <p v-if="errors.description" id="description-error" class="field-error">
        {{ errors.description }}
      </p>
    </div>

    <fieldset :aria-describedby="errors.owners ? 'owners-error' : 'owners-hint'">
      <legend class="field-label">Owners</legend>
      <p id="owners-hint" class="muted mb-2">One to five people accountable for this goal.</p>
      <div
        class="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-black/10 p-2 sm:grid-cols-2 dark:border-white/10"
      >
        <label
          v-for="(user, i) in users"
          :key="user.uid"
          class="flex items-center gap-2 rounded px-1 py-0.5 text-sm"
        >
          <input
            :id="i === 0 ? 'owners' : undefined"
            v-model="form.ownerIds.value"
            type="checkbox"
            :value="user.uid"
            class="rounded"
            :aria-invalid="!!errors.owners"
          />
          {{ user.name }}
        </label>
      </div>
      <p v-if="errors.owners" id="owners-error" class="field-error">{{ errors.owners }}</p>
    </fieldset>

    <fieldset :aria-describedby="errors.teams ? 'teams-error' : undefined">
      <legend class="field-label">Teams</legend>
      <div class="flex flex-wrap gap-x-4 gap-y-2">
        <label v-for="(t, i) in TEAMS" :key="t" class="flex items-center gap-2 text-sm">
          <input
            :id="i === 0 ? 'teams' : undefined"
            v-model="form.teams.value"
            type="checkbox"
            :value="t"
            class="rounded"
            :aria-invalid="!!errors.teams"
          />
          {{ TEAM_LABELS[t] }}
        </label>
      </div>
      <p v-if="errors.teams" id="teams-error" class="field-error">{{ errors.teams }}</p>
    </fieldset>

    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label for="quarter" class="field-label">Target quarter</label>
        <select id="quarter" v-model="form.targetQuarter.value" class="field-input">
          <option value="">None</option>
          <option v-for="q in ['Q1', 'Q2', 'Q3', 'Q4']" :key="q" :value="q">{{ q }}</option>
        </select>
      </div>
      <div>
        <label for="cadence" class="field-label">Update cadence</label>
        <select id="cadence" v-model="form.cadence.value" class="field-input">
          <option v-for="(label, value) in CADENCE_LABELS" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </div>
    </div>

    <fieldset v-if="users.length > 1">
      <legend class="field-label">Contributors</legend>
      <div
        class="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-black/10 p-2 sm:grid-cols-2 dark:border-white/10"
      >
        <label
          v-for="user in users.filter((u) => !form.ownerIds.value.includes(u.uid))"
          :key="user.uid"
          class="flex items-center gap-2 rounded px-1 py-0.5 text-sm"
        >
          <input
            v-model="form.contributorIds.value"
            type="checkbox"
            :value="user.uid"
            class="rounded"
          />
          {{ user.name }}
        </label>
      </div>
    </fieldset>

    <div>
      <label for="tags" class="field-label">Tags</label>
      <input
        id="tags"
        v-model="form.tagsText.value"
        class="field-input"
        aria-describedby="tags-hint"
        placeholder="dora, accessibility"
      />
      <p id="tags-hint" class="muted mt-1">Separate tags with commas.</p>
    </div>

    <fieldset v-if="kind === 'key_result'" class="space-y-4">
      <legend class="field-label">Metric</legend>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="metric-unit" class="field-label">Unit</label>
          <input
            id="metric-unit"
            v-model="form.metric.value.unit"
            class="field-input"
            placeholder="%, ms, count, score"
            :aria-invalid="!!errors['metric-unit']"
            :aria-describedby="errors['metric-unit'] ? 'metric-unit-error' : undefined"
          />
          <p v-if="errors['metric-unit']" id="metric-unit-error" class="field-error">
            {{ errors['metric-unit'] }}
          </p>
        </div>
        <div>
          <label for="metric-direction" class="field-label">Direction</label>
          <select id="metric-direction" v-model="form.metric.value.direction" class="field-input">
            <option value="increase">Increase (higher is better)</option>
            <option value="decrease">Decrease (lower is better)</option>
          </select>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-3">
        <div v-for="field in METRIC_NUMBERS" :key="field.key">
          <label :for="`metric-${field.key}`" class="field-label">{{ field.label }}</label>
          <input
            :id="`metric-${field.key}`"
            v-model="form.metric.value[field.key]"
            class="field-input"
            inputmode="decimal"
            :aria-invalid="!!errors[`metric-${field.key}`]"
            :aria-describedby="
              errors[`metric-${field.key}`] ? `metric-${field.key}-error` : undefined
            "
          />
          <p
            v-if="errors[`metric-${field.key}`]"
            :id="`metric-${field.key}-error`"
            class="field-error"
          >
            {{ errors[`metric-${field.key}`] }}
          </p>
        </div>
      </div>
    </fieldset>

    <GoalLinksEditor v-model="form.links.value" :errors="errors" />

    <div class="flex flex-wrap gap-3 border-t border-black/10 pt-4 dark:border-white/10">
      <button type="submit" class="btn-action" :disabled="saving">
        {{ saving ? 'Saving…' : submitLabel }}
      </button>
      <button type="button" class="btn-quiet" :disabled="saving" @click="emit('cancel')">
        Cancel
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import GoalLinksEditor from '@/components/goal/GoalLinksEditor.vue';
  import { useGoalForm } from '@/composables/useGoalForm';
  import type { GoalEditable, GoalKind, UserProfile } from '@/types/goal';
  import { CADENCE_LABELS, TEAM_LABELS, TEAMS } from '@/utils/goalKinds';

  const props = defineProps<{
    kind: GoalKind;
    initial: GoalEditable;
    users: UserProfile[];
    submitLabel: string;
    saving: boolean;
  }>();
  const emit = defineEmits<{ submit: [value: GoalEditable]; cancel: [] }>();

  const METRIC_NUMBERS = [
    { key: 'baseline', label: 'Baseline' },
    { key: 'target', label: 'Target' },
    { key: 'current', label: 'Current' },
  ] as const;

  const form = useGoalForm(props.kind, props.initial);
  const errors = form.errors;
  const hasErrors = computed(() => Object.keys(errors.value).length > 0);

  function submit(): void {
    if (form.validate()) emit('submit', form.toValue());
    else document.getElementById(Object.keys(errors.value)[0] ?? '')?.focus();
  }
</script>
