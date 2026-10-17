<template>
  <div class="border-rule bg-sheet border-s-ink-2 rounded-md border border-s-[3px] p-4">
    <div class="flex items-center justify-between gap-2">
      <p class="code text-xs">{{ String(index + 1).padStart(2, '0') }} · id {{ stage.id }}</p>
      <button
        type="button"
        class="btn-icon"
        :aria-label="`Remove stage ${index + 1}`"
        @click="emit('remove')"
      >
        <AppIcon name="x" />
      </button>
    </div>
    <div class="mt-2 grid gap-3 sm:grid-cols-[1fr_10rem]">
      <div>
        <label :for="`stage-name-${index}`" class="field-label">Name</label>
        <input
          :id="`stage-name-${index}`"
          v-model="stage.name"
          class="field-input"
          placeholder="e.g. Stage 1: Web starter refresh"
          :aria-invalid="!!error"
        />
        <p v-if="error" class="field-error">{{ error }}</p>
      </div>
      <div>
        <label :for="`stage-horizon-${index}`" class="field-label">Horizon</label>
        <select :id="`stage-horizon-${index}`" v-model="stage.horizon" class="field-input">
          <option :value="null">None</option>
          <option v-for="(label, h) in HORIZON_LABELS" :key="h" :value="h">{{ label }}</option>
        </select>
      </div>
    </div>
    <div class="mt-3">
      <label :for="`stage-description-${index}`" class="field-label">What this stage means</label>
      <textarea
        :id="`stage-description-${index}`"
        v-model="stage.description"
        class="field-input"
        rows="2"
      ></textarea>
    </div>
    <div class="mt-3">
      <p class="field-label">Items</p>
      <ul class="space-y-2">
        <li
          v-for="(item, j) in stage.items"
          :key="j"
          class="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
        >
          <label :for="`stage-${index}-item-${j}`" class="sr-only">Item {{ j + 1 }}</label>
          <input
            :id="`stage-${index}-item-${j}`"
            v-model="item.title"
            class="field-input"
            placeholder="Item"
          />
          <label :for="`stage-${index}-notes-${j}`" class="sr-only">Item {{ j + 1 }} notes</label>
          <input
            :id="`stage-${index}-notes-${j}`"
            v-model="item.notes"
            class="field-input"
            placeholder="Notes (depends on, risks)"
          />
          <button
            type="button"
            class="btn-quiet"
            :aria-label="`Remove item ${j + 1}`"
            @click="stage.items.splice(j, 1)"
          >
            <AppIcon name="x" />
          </button>
        </li>
      </ul>
      <button
        type="button"
        class="btn-quiet mt-2"
        @click="stage.items.push({ title: '', notes: '' })"
      >
        <AppIcon name="plus" /> Add item
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import type { RoadmapStage } from '@/types/goal';
  import { HORIZON_LABELS } from '@/utils/hierarchy';

  defineProps<{ index: number; error?: string }>();
  const emit = defineEmits<{ remove: [] }>();
  const stage = defineModel<RoadmapStage>({ required: true });
</script>
