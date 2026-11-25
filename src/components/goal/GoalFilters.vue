<template>
  <div role="search" aria-label="Filter goals" class="flex flex-wrap items-center gap-2">
    <label
      v-for="f in fields"
      :key="f.key"
      class="filter-select"
      :class="{ 'is-set': !!filters[f.key] }"
      :for="`filter-${f.key}`"
    >
      <span class="text-ink-2 font-mono text-[0.6875rem] tracking-wide uppercase">{{
        f.label
      }}</span>
      <select
        :id="`filter-${f.key}`"
        class="text-ink cursor-pointer border-0 bg-transparent py-1 ps-0 pe-7 text-sm focus:ring-0"
        :value="filters[f.key] ?? ''"
        @change="setFilter(f.key, ($event.target as HTMLSelectElement).value)"
      >
        <option value="">All</option>
        <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
    </label>

    <button
      type="button"
      class="route-toggle"
      :aria-pressed="onRoadmap"
      @click="setFilter('roadmap', onRoadmap ? '' : '1')"
    >
      <AppIcon name="route" :size="14" /> On a roadmap
    </button>
    <button
      type="button"
      class="route-toggle"
      :aria-pressed="onlyOverdue"
      @click="setFilter('overdue', onlyOverdue ? '' : '1')"
    >
      <AppIcon name="clock" :size="14" /> Update due
    </button>

    <label class="checkbox-row text-ink-2 px-2">
      <input
        type="checkbox"
        :checked="showCancelled"
        @change="setFilter('cancelled', ($event.target as HTMLInputElement).checked ? '1' : '')"
      />
      Show cancelled
    </label>

    <button
      v-if="active || showCancelled"
      type="button"
      class="text-ink-2 hover:text-ink inline-flex items-center gap-1 px-1 text-sm underline underline-offset-[3px]"
      @click="clear"
    >
      Clear filters
    </button>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import type { FilterKey } from '@/composables/useGoalFilters';
  import type { UserProfile } from '@/types/goal';
  import { storeToRefs } from 'pinia';
  import { useGoalsStore } from '@/stores/goals.store';
  import { bucketLabel, DUE_BUCKETS } from '@/utils/due';
  import { STATUS_LABELS, TEAM_LABELS, TYPE_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{
    filters: Partial<Record<FilterKey, string>>;
    showCancelled: boolean;
    onRoadmap: boolean;
    onlyOverdue: boolean;
    active: boolean;
    tags: string[];
    owners: UserProfile[];
  }>();
  const emit = defineEmits<{
    set: [key: FilterKey | 'cancelled' | 'roadmap' | 'overdue', value: string];
    clear: [];
  }>();

  const { cycle } = storeToRefs(useGoalsStore());
  const setFilter = (key: FilterKey | 'cancelled' | 'roadmap' | 'overdue', value: string) =>
    emit('set', key, value);
  const clear = () => emit('clear');
  const toOptions = (record: Record<string, string>) =>
    Object.entries(record).map(([value, label]) => ({ value, label }));

  const fields = computed(() => {
    const list: { key: FilterKey; label: string; options: { value: string; label: string }[] }[] = [
      { key: 'team', label: 'Team', options: toOptions(TEAM_LABELS) },
      {
        key: 'quarter',
        label: 'Due',
        options: DUE_BUCKETS.map((b) => ({ value: b, label: bucketLabel(b, cycle.value) })),
      },
      {
        key: 'owner',
        label: 'Owner',
        options: props.owners.map((u) => ({ value: u.uid, label: u.name })),
      },
      { key: 'status', label: 'Status', options: toOptions(STATUS_LABELS) },
      { key: 'type', label: 'Type', options: toOptions(TYPE_LABELS) },
    ];
    if (props.tags.length) {
      list.push({
        key: 'tag',
        label: 'Tag',
        options: props.tags.map((t) => ({ value: t, label: t })),
      });
    }
    return list;
  });
</script>

<style>
  @reference '../../assets/main.css';

  .filter-select {
    @apply border-control bg-sheet hover:border-ink has-[:focus-visible]:outline-accent inline-flex items-center gap-2 rounded-[5px] border ps-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2;
  }

  .filter-select.is-set {
    @apply border-ink;
  }

  .filter-select select:focus-visible {
    outline: none;
  }

  .route-toggle {
    @apply border-control bg-sheet text-ink hover:border-ink inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 text-sm;
  }

  .route-toggle[aria-pressed='true'] {
    @apply border-accent bg-accent-wash text-accent-ink font-medium;
  }
</style>
