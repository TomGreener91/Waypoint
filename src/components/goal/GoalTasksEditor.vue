<template>
  <fieldset>
    <legend class="sr-only">Tasks</legend>
    <p class="field-hint mt-0 mb-3">
      Steps inside this action, ticked off as they're done. Progress is the share ticked.
    </p>
    <p v-if="errors.tasks" class="field-error mb-2">{{ errors.tasks }}</p>
    <ul class="space-y-2">
      <li
        v-for="(task, i) in tasks"
        :key="i"
        class="grid grid-cols-[auto_1fr_auto] items-start gap-2 sm:grid-cols-[auto_1fr_10rem_auto]"
      >
        <input
          :id="`task-done-${i}`"
          v-model="task.done"
          type="checkbox"
          class="checkbox-input mt-2.5"
          :aria-label="`Task ${i + 1} done`"
        />
        <div>
          <label :for="`task-title-${i}`" class="sr-only">Task {{ i + 1 }}</label>
          <input
            :id="`task-title-${i}`"
            v-model="task.title"
            class="field-input"
            placeholder="e.g. Upgrade dependencies"
            :aria-invalid="!!errors[`task-title-${i}`]"
            :aria-describedby="errors[`task-title-${i}`] ? `task-title-${i}-error` : undefined"
          />
          <p v-if="errors[`task-title-${i}`]" :id="`task-title-${i}-error`" class="field-error">
            {{ errors[`task-title-${i}`] }}
          </p>
        </div>
        <div class="col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto">
          <label :for="`task-due-${i}`" class="sr-only">Task {{ i + 1 }} due month</label>
          <input
            :id="`task-due-${i}`"
            :value="task.due ?? ''"
            type="month"
            class="field-input"
            @input="task.due = ($event.target as HTMLInputElement).value || null"
          />
        </div>
        <button
          type="button"
          class="btn-quiet row-start-1 self-start sm:row-start-auto"
          :aria-label="`Remove task ${i + 1}`"
          @click="tasks.splice(i, 1)"
        >
          <AppIcon name="x" />
        </button>
      </li>
    </ul>
    <button
      type="button"
      class="btn-quiet mt-3"
      :disabled="tasks.length >= 30"
      @click="tasks.push({ title: '', due: null, done: false })"
    >
      <AppIcon name="plus" /> Add task
    </button>
  </fieldset>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import type { GoalTask } from '@/types/goal';

  defineProps<{ errors: Record<string, string> }>();
  const tasks = defineModel<GoalTask[]>({ required: true });
</script>
