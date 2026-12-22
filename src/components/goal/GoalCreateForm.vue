<template>
  <form class="space-y-5" novalidate @submit.prevent="submit">
    <p v-if="saveError" class="alert-error" role="alert">Couldn't create: {{ saveError }}</p>

    <fieldset v-if="kinds && kinds.length > 1">
      <legend class="field-label">Level</legend>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="k in kinds"
          :key="k"
          type="button"
          class="toggle-chip inline-flex items-center gap-1.5"
          :class="{ 'border-content bg-content text-background': k === target.kind }"
          :aria-pressed="k === target.kind"
          @click="emit('change-kind', k)"
        >
          <AppIcon :name="LEVEL[k].icon" :size="14" />
          {{ KIND_LABELS[k] }}
        </button>
      </div>
    </fieldset>

    <div v-if="target.kind === 'pillar'" class="max-w-sm">
      <label for="discipline" class="field-label">Discipline</label>
      <select
        id="discipline"
        v-model="form.discipline.value"
        class="field-input"
        :aria-invalid="!!form.errors.value.discipline"
      >
        <option value="" disabled>Choose a discipline…</option>
        <option v-for="d in disciplines" :key="d.id" :value="d.id">{{ d.name }}</option>
      </select>
      <p v-if="form.errors.value.discipline" class="field-error">
        {{ form.errors.value.discipline }}
      </p>
    </div>

    <div>
      <label for="title" class="field-label">Title</label>
      <input
        id="title"
        v-model="form.title.value"
        class="field-input"
        maxlength="200"
        required
        autofocus
        :aria-invalid="!!form.errors.value.title"
        :aria-describedby="form.errors.value.title ? 'title-error' : undefined"
      />
      <p v-if="form.errors.value.title" id="title-error" class="field-error">
        {{ form.errors.value.title }}
      </p>
    </div>

    <div v-if="form.level.types.length" class="max-w-sm">
      <label for="type" class="field-label">
        Type
        <span v-if="!form.level.typeRequired" class="text-content-muted font-normal"
          >(optional)</span
        >
      </label>
      <select
        id="type"
        v-model="form.type.value"
        class="field-input"
        :aria-invalid="!!form.errors.value.type"
        aria-describedby="type-hint"
      >
        <option v-if="!form.level.typeRequired" :value="null">No type</option>
        <option v-for="t in form.level.types" :key="t" :value="t">{{ TYPE_LABELS[t] }}</option>
      </select>
      <p v-if="form.errors.value.type" class="field-error">{{ form.errors.value.type }}</p>
      <p v-else id="type-hint" class="field-hint">
        {{ form.type.value ? TYPE[form.type.value].hint : 'Pick the one that best describes it.' }}
      </p>
    </div>

    <DuePicker v-model="form.due.value" :error="form.errors.value.due" field-id="due" />

    <div v-if="form.level.tasks && form.tasks.value[0]">
      <label for="task-title-0" class="field-label">First task</label>
      <input
        id="task-title-0"
        v-model="form.tasks.value[0].title"
        class="field-input"
        maxlength="200"
        :aria-invalid="!!form.errors.value['task-title-0']"
      />
      <p v-if="form.errors.value['task-title-0']" class="field-error">
        {{ form.errors.value['task-title-0'] }}
      </p>
      <p v-else class="field-hint">Actions need at least one task to track progress.</p>
    </div>

    <p class="field-hint">
      You'll own it, and it starts with
      {{ target.parent ? 'its parent’s teams' : 'your teams' }}. Add the rest on its page.
    </p>

    <div class="modal-actions">
      <button type="submit" class="btn-action" :disabled="saving">
        {{ saving ? 'Creating…' : `Create ${KIND_LABELS[target.kind].toLowerCase()}` }}
      </button>
      <button type="button" class="btn-quiet" :disabled="saving" @click="emit('cancel')">
        Cancel
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import DuePicker from '@/components/goal/DuePicker.vue';
  import type { CreateTarget } from '@/composables/useGoalCreate';
  import { useGoalForm } from '@/composables/useGoalForm';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import type { GoalEditable, GoalKind } from '@/types/goal';
  import { KIND_LABELS, LEVEL, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{
    target: CreateTarget;
    kinds?: GoalKind[];
    initial: GoalEditable;
    saving: boolean;
    saveError: string | null;
  }>();
  const emit = defineEmits<{
    'change-kind': [kind: GoalKind];
    create: [value: GoalEditable];
    cancel: [];
  }>();

  const { sorted: disciplines } = storeToRefs(useDisciplinesStore());
  // Mounted fresh each time the modal opens.
  const form = useGoalForm(props.target.kind, props.initial);

  /** Only the fields shown here can be wrong; the defaults fill in the rest. */
  function submit(): void {
    if (form.validate()) emit('create', form.toValue());
    else document.getElementById(Object.keys(form.errors.value)[0] ?? '')?.focus();
  }
</script>
