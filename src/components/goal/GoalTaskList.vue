<template>
  <div class="card">
    <div class="mb-2 flex items-baseline justify-between gap-2">
      <h2 class="text-lg md:text-xl">Tasks</h2>
      <span class="muted text-sm tabular-nums">{{ doneCount }} of {{ tasks.length }} done</span>
    </div>
    <ul class="space-y-1">
      <li v-for="(task, i) in tasks" :key="i">
        <label
          class="flex items-start gap-3 rounded px-1 py-1 text-sm"
          :class="editable ? 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/5' : ''"
        >
          <input
            type="checkbox"
            class="mt-0.5 rounded"
            :checked="task.done"
            :disabled="!editable || saving"
            @change="toggle(i)"
          />
          <span
            class="flex-1"
            :class="task.done ? 'text-text-muted line-through' : 'text-text-main'"
          >
            {{ task.title }}
          </span>
          <span v-if="task.due" class="muted shrink-0 tabular-nums">{{
            formatMonth(task.due)
          }}</span>
        </label>
      </li>
    </ul>
    <p v-if="error" class="field-error" role="alert">Couldn't save: {{ error }}</p>
  </div>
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
