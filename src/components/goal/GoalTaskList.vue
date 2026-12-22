<template>
  <section aria-labelledby="tasks-heading">
    <h2 id="tasks-heading" class="section-title">
      Tasks
      <span v-if="tasks.length" class="code">{{ doneCount }}/{{ tasks.length }}</span>
      <button
        type="button"
        class="edit-trigger ms-auto"
        aria-label="Edit tasks"
        @click="emit('edit')"
      >
        <AppIcon name="pencil" :size="14" />
      </button>
    </h2>
    <p v-if="!tasks.length" class="muted">
      No tasks yet. Break the action into steps to tick off; its progress is the share done.
    </p>
    <ul v-else class="border-rule border-t">
      <li v-for="(task, i) in tasks" :key="i" class="border-rule border-b">
        <label
          class="hover:bg-content/[0.03] flex cursor-pointer items-start gap-3 px-1 py-2.5 text-sm"
        >
          <input
            type="checkbox"
            class="checkbox-input mt-0.5"
            :checked="task.done"
            :disabled="saving"
            @change="toggle(i)"
          />
          <span
            class="flex-1"
            :class="task.done ? 'text-content-muted line-through' : 'text-content'"
          >
            {{ task.title }}
          </span>
          <span v-if="task.due" class="code shrink-0 text-xs">{{ formatMonth(task.due) }}</span>
        </label>
      </li>
    </ul>
    <p v-if="error" class="field-error" role="alert">Couldn't save: {{ error }}</p>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import { saveTasks } from '@/services/goals.service';
  import type { Goal } from '@/types/goal';
  import { errorMessage } from '@/utils/errors';

  const props = defineProps<{ goal: Goal }>();
  const emit = defineEmits<{ edit: [] }>();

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
