<template>
  <form class="space-y-3" @submit.prevent="save">
    <div>
      <label for="move-target" class="field-label">Move under</label>
      <select id="move-target" v-model="targetId" class="field-input max-w-lg">
        <option value="" disabled>Choose a {{ allowedParents }}…</option>
        <option v-for="t in targets" :key="t.id" :value="t.id">
          {{ KIND_LABELS[t.kind] }} {{ t.code }} {{ t.title }}
        </option>
      </select>
      <p class="field-hint">
        Everything under it moves too. Outline codes stay as they are; edit them afterwards if the
        numbering should change.
      </p>
    </div>
    <p v-if="error" class="alert-error" role="alert">Couldn't move: {{ error }}</p>
    <div class="flex gap-3">
      <button type="submit" class="btn-action" :disabled="!targetId || saving">
        {{ saving ? 'Moving…' : 'Move' }}
      </button>
      <button type="button" class="btn-quiet" @click="emit('done')">Cancel</button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { moveGoal } from '@/services/goals.service';
  import type { Goal, GoalKind } from '@/types/goal';
  import { errorMessage } from '@/utils/errors';
  import { KIND_LABELS, LEVEL } from '@/utils/hierarchy';

  const props = defineProps<{ goal: Goal; targets: Goal[] }>();
  const emit = defineEmits<{ done: [] }>();

  const targetId = ref('');
  const saving = ref(false);
  const error = ref<string | null>(null);
  // e.g. "key result or objective" for an action.
  const allowedParents = computed(() =>
    LEVEL[props.goal.kind].parents
      .filter((k): k is GoalKind => k !== null)
      .map((k) => KIND_LABELS[k].toLowerCase())
      .join(' or '),
  );

  async function save(): Promise<void> {
    const target = props.targets.find((t) => t.id === targetId.value);
    if (!target) return;
    saving.value = true;
    error.value = null;
    try {
      await moveGoal(props.goal, target);
      emit('done');
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }
</script>
