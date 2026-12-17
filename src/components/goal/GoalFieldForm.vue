<template>
  <form class="space-y-5" novalidate @submit.prevent="submit">
    <p v-if="saveError" class="alert-error" role="alert">Couldn't save: {{ saveError }}</p>

    <div v-if="field === 'title'">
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

    <div v-else-if="field === 'criteria'">
      <label for="criteria" class="field-label">{{ form.level.criteriaLabel }}</label>
      <textarea
        id="criteria"
        v-model="form.criteria.value"
        class="field-input"
        rows="3"
        :placeholder="form.level.criteriaHint"
        :aria-invalid="!!errors.criteria"
        aria-describedby="criteria-hint"
      ></textarea>
      <p v-if="errors.criteria" class="field-error">{{ errors.criteria }}</p>
      <p v-else id="criteria-hint" class="field-hint">{{ form.level.criteriaHint }}</p>
    </div>

    <div v-else-if="field === 'description'">
      <label for="description" class="field-label">Description</label>
      <textarea
        id="description"
        v-model="form.description.value"
        class="field-input"
        rows="6"
        placeholder="Plain-English summary of what this is and why it matters"
        :aria-invalid="!!errors.description"
        aria-describedby="description-hint"
      ></textarea>
      <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
      <p v-else id="description-hint" class="field-hint">
        A short paragraph explaining what this is and why it matters, in plain English.
      </p>
    </div>

    <fieldset
      v-else-if="field === 'type'"
      :aria-describedby="errors.type ? 'type-error' : undefined"
    >
      <legend class="sr-only">Type</legend>
      <div class="grid gap-2">
        <label v-if="!form.level.typeRequired" class="choice-card">
          <input
            id="type"
            v-model="form.type.value"
            type="radio"
            name="type"
            :value="null"
            class="sr-only"
          />
          <span class="choice-card-title">No type</span>
        </label>
        <label v-for="(t, i) in form.level.types" :key="t" class="choice-card">
          <input
            :id="i === 0 && form.level.typeRequired ? 'type' : undefined"
            v-model="form.type.value"
            type="radio"
            name="type"
            :value="t"
            class="sr-only"
          />
          <span class="choice-card-title flex items-center gap-2">
            <AppIcon :name="TYPE[t].icon" :size="15" />
            {{ TYPE_LABELS[t] }}
          </span>
          <span class="choice-card-hint">{{ TYPE[t].hint }}</span>
        </label>
      </div>
      <p v-if="errors.type" id="type-error" class="field-error">{{ errors.type }}</p>
    </fieldset>

    <div v-else-if="field === 'people'" class="grid gap-6 sm:grid-cols-2">
      <div>
        <label for="owners" class="field-label">Owner</label>
        <p id="owners-hint" class="field-hint mb-2">The person accountable for it.</p>
        <UserPicker
          v-model="form.ownerIds.value"
          :users="users"
          input-id="owners"
          :aria-invalid="!!errors.owners"
          :aria-describedby="errors.owners ? 'owners-error' : 'owners-hint'"
        />
        <p v-if="errors.owners" id="owners-error" class="field-error">{{ errors.owners }}</p>
      </div>
      <div>
        <label for="contributors" class="field-label">Contributors</label>
        <p class="field-hint mb-2">Anyone else helping deliver it.</p>
        <UserPicker
          v-model="form.contributorIds.value"
          :users="users"
          :excluded-ids="form.ownerIds.value"
          multiple
          input-id="contributors"
        />
      </div>
    </div>

    <fieldset
      v-else-if="field === 'teams'"
      :aria-describedby="errors.teams ? 'teams-error' : undefined"
    >
      <legend class="field-label">Teams</legend>
      <div class="flex flex-wrap gap-2">
        <label v-for="(t, i) in TEAMS" :key="t" class="toggle-chip">
          <input
            :id="i === 0 ? 'teams' : undefined"
            v-model="form.teams.value"
            type="checkbox"
            :value="t"
            class="sr-only"
          />
          {{ TEAM_LABELS[t] }}
        </label>
      </div>
      <p v-if="errors.teams" id="teams-error" class="field-error">{{ errors.teams }}</p>
    </fieldset>

    <DuePicker
      v-else-if="field === 'due'"
      v-model="form.due.value"
      :error="errors.due"
      field-id="due"
    />

    <div v-else-if="field === 'effort'" class="max-w-40">
      <label for="effort" class="field-label">Effort (days)</label>
      <input
        id="effort"
        v-model="form.effortDays.value"
        class="field-input"
        inputmode="numeric"
        placeholder="e.g. 12"
        :aria-invalid="!!errors.effort"
        aria-describedby="effort-hint"
      />
      <p v-if="errors.effort" class="field-error">{{ errors.effort }}</p>
      <p v-else id="effort-hint" class="field-hint">
        {{ sizeOf(Number(form.effortDays.value) || null) ?? 'Rough total' }}
      </p>
    </div>

    <div v-else-if="field === 'tags'">
      <label for="tags" class="field-label">Tags</label>
      <input
        id="tags"
        v-model="form.tagsText.value"
        class="field-input"
        aria-describedby="tags-hint"
        placeholder="innovation, efficiency"
      />
      <p id="tags-hint" class="field-hint">Separate tags with commas.</p>
    </div>

    <GoalRoadmapPicker
      v-else-if="field === 'roadmap'"
      v-model="form.roadmapId.value"
      :goal="goal"
    />

    <GoalLinksEditor v-else-if="field === 'links'" v-model="form.links.value" :errors="errors" />

    <GoalTasksEditor v-else-if="field === 'tasks'" v-model="form.tasks.value" :errors="errors" />

    <div v-else-if="field === 'metric'" class="space-y-4">
      <label class="checkbox-row">
        <input v-model="form.tracksMetric.value" type="checkbox" />
        Track a number (baseline, target, current)
      </label>
      <GoalMetricFields
        v-if="form.tracksMetric.value"
        v-model="form.metric.value"
        :errors="errors"
      />
    </div>

    <div class="modal-actions">
      <button type="submit" class="btn-action" :disabled="saving">
        {{ saving ? 'Saving…' : 'Save' }}
      </button>
      <button type="button" class="btn-quiet" :disabled="saving" @click="emit('done')">
        Cancel
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import UserPicker from '@/components/UserPicker.vue';
  import DuePicker from '@/components/goal/DuePicker.vue';
  import GoalLinksEditor from '@/components/goal/GoalLinksEditor.vue';
  import GoalMetricFields from '@/components/goal/GoalMetricFields.vue';
  import GoalRoadmapPicker from '@/components/goal/GoalRoadmapPicker.vue';
  import GoalTasksEditor from '@/components/goal/GoalTasksEditor.vue';
  import { useGoalFieldEditor, type EditField } from '@/composables/useGoalFieldEditor';
  import { useUsersStore } from '@/stores/users.store';
  import type { Goal } from '@/types/goal';
  import { sizeOf, TEAM_LABELS, TEAMS, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{ goal: Goal; field: EditField }>();
  const emit = defineEmits<{ done: [] }>();

  const { sorted: users } = storeToRefs(useUsersStore());
  // Mounted fresh each time the modal opens, so it always starts from the saved values.
  const { form, errors, saving, saveError, save } = useGoalFieldEditor(props.goal, props.field);

  async function submit(): Promise<void> {
    if (await save()) emit('done');
  }
</script>
