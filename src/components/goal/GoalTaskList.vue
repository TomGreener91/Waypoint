<template>
  <section aria-labelledby="tasks-heading">
    <h2 id="tasks-heading" class="section-title">
      Tasks
      <span class="code">{{ doneCount }}/{{ tasks.length }}</span>
    </h2>
    <ul class="border-rule border-t">
      <li v-for="(task, i) in tasks" :key="i" class="border-rule border-b">
        <label
          class="flex items-start gap-3 px-1 py-2.5 text-sm"
          :class="editable ? 'hover:bg-ink/[0.03] cursor-pointer' : ''"
        >
          <input
            type="checkbox"
            class="checkbox-input mt-0.5"
            :checked="task.done"
            :disabled="!editable || saving"
            @change="toggle(i)"
          />
          <span class="flex-1" :class="task.done ? 'text-ink-2 line-through' : 'text-ink'">
            {{ task.title }}
          </span>
          <span v-if="task.due" class="code shrink-0 text-xs">{{ formatMonth(task.due) }}</span>
        </label>
      </li>
    </ul>
    <p v-if="!editable" class="field-hint mt-2">
      Owners and contributors tick tasks off; progress follows.
    </p>
    <p v-if="error" class="field-error" role="alert">Couldn't save: {{ error }}</p>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { saveTasks } from '@/services/goals.service';
  import type { Goal } from '@/types/goal';
  import { errorMessage } from '@/utils/errors';

  const props = defineProps<{ goal: Goal; editable: boolean }>();

  const tasks = computed(() => props.goal.tasks);
  const doneCount = computed(() => tasks.value.filter((t) => t.done).length);
  const saving = ref(false);
  const error = ref<string | null>(null);

  const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });
  const formatMonth = (due: string) => {
    const [y, m] = due.split('-').map(Number);
    return y && m ? monthFmt.format(new Date(Date.UTC(y, m - 1, 1))) : due;
  };

  async function toggle(i: number): Promise<void> {
    saving.value = true;
    error.value = null;
    try {
      await saveTasks(
        props.goal.id,
        tasks.value.map((t, j) => (j === i ? { ...t, done: !t.done } : t)),
      );
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }
</script>
