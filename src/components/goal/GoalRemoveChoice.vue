<template>
  <form class="space-y-4" @submit.prevent="confirm">
    <fieldset class="grid gap-2">
      <legend class="sr-only">Choose whether to cancel or delete</legend>

      <label v-if="goal.status !== 'cancelled'" class="choice-card">
        <input v-model="choice" type="radio" name="remove-choice" value="cancel" class="sr-only" />
        <span class="choice-card-title flex items-center gap-2">
          <AppIcon name="ban" :size="15" />
          Cancel / archive
        </span>
        <span class="choice-card-hint">
          Hides this {{ label }} from default views while keeping its history, updates and links for
          the record. You can restore it later by posting an update.
        </span>
      </label>

      <label class="choice-card" :class="{ 'cursor-not-allowed opacity-50': !deletable }">
        <input
          v-model="choice"
          type="radio"
          name="remove-choice"
          value="delete"
          class="sr-only"
          :disabled="!deletable"
        />
        <span class="choice-card-title text-danger flex items-center gap-2">
          <AppIcon name="x" :size="15" />
          Delete permanently
        </span>
        <span class="choice-card-hint">
          <template v-if="deletable">
            Removes this {{ label }} from {{ brand.name }} completely — use for mistakes only. This
            cannot be undone.
          </template>
          <template v-else>
            Unavailable because this {{ label }} already has child items or updates. Cancel /
            archive it instead so the record is kept.
          </template>
        </span>
      </label>
    </fieldset>

    <div class="modal-actions">
      <button type="submit" class="btn-action" :disabled="!choice">
        {{ choice === 'delete' ? 'Delete permanently' : 'Continue' }}
      </button>
      <button type="button" class="btn-quiet" @click="emit('close')">Back</button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import { brand } from '@/branding';
  import { computed, ref } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import type { Goal } from '@/types/goal';
  import { KIND_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{ goal: Goal; deletable: boolean }>();
  const emit = defineEmits<{
    'cancel-goal': [];
    'delete-goal': [];
    close: [];
  }>();

  const choice = ref<'cancel' | 'delete' | null>(
    props.goal.status !== 'cancelled' ? 'cancel' : props.deletable ? 'delete' : null,
  );
  const label = computed(() => KIND_LABELS[props.goal.kind].toLowerCase());

  function confirm(): void {
    if (choice.value === 'cancel') emit('cancel-goal');
    else if (choice.value === 'delete' && props.deletable) emit('delete-goal');
  }
</script>
