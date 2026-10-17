<template>
  <div class="card mb-3 py-3 sm:py-3" role="search" aria-label="Filter goals">
    <div class="flex flex-wrap items-end gap-3">
      <div v-for="f in fields" :key="f.key" class="min-w-32">
        <label :for="`filter-${f.key}`" class="field-label text-xs">{{ f.label }}</label>
        <select
          :id="`filter-${f.key}`"
          class="field-input py-1"
          :value="filters[f.key] ?? ''"
          @change="setFilter(f.key, ($event.target as HTMLSelectElement).value)"
        >
          <option value="">All</option>
          <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </div>
      <label class="text-text-main flex items-center gap-2 pb-1.5 text-sm">
        <input
          type="checkbox"
          class="rounded"
          :checked="showCancelled"
          @change="setFilter('cancelled', ($event.target as HTMLInputElement).checked ? '1' : '')"
        />
        Show cancelled
      </label>
      <label class="text-text-main flex items-center gap-2 pb-1.5 text-sm">
        <input
          type="checkbox"
          class="rounded"
          :checked="onRoadmap"
          @change="setFilter('roadmap', ($event.target as HTMLInputElement).checked ? '1' : '')"
        />
        On a roadmap
      </label>
      <button v-if="active || showCancelled" type="button" class="btn-quiet mb-0.5" @click="clear">
        Clear filters
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import type { FilterKey } from '@/composables/useGoalFilters';
  import type { UserProfile } from '@/types/goal';
  import { STATUS_LABELS, TEAM_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{
    filters: Partial<Record<FilterKey, string>>;
    showCancelled: boolean;
    onRoadmap: boolean;
    active: boolean;
    tags: string[];
    owners: UserProfile[];
  }>();
  const emit = defineEmits<{
    set: [key: FilterKey | 'cancelled' | 'roadmap', value: string];
    clear: [];
  }>();

  const setFilter = (key: FilterKey | 'cancelled' | 'roadmap', value: string) =>
    emit('set', key, value);
  const clear = () => emit('clear');
  const toOptions = (record: Record<string, string>) =>
    Object.entries(record).map(([value, label]) => ({ value, label }));

  const fields = computed<
    { key: FilterKey; label: string; options: { value: string; label: string }[] }[]
  >(() => [
    { key: 'team', label: 'Team', options: toOptions(TEAM_LABELS) },
    {
      key: 'quarter',
      label: 'Quarter',
      options: ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => ({ value: q, label: q })),
    },
    {
      key: 'owner',
      label: 'Owner',
      options: props.owners.map((u) => ({ value: u.uid, label: u.name })),
    },
    { key: 'status', label: 'Status', options: toOptions(STATUS_LABELS) },
    { key: 'tag', label: 'Tag', options: props.tags.map((t) => ({ value: t, label: t })) },
  ]);
</script>
