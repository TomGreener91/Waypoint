<template>
  <label class="flex items-center">
    <span class="sr-only">Year</span>
    <select :value="cycle" class="year-select" @change="onChange">
      <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
    </select>
  </label>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import { useRoute, useRouter } from 'vue-router';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';

  const route = useRoute();
  const router = useRouter();
  const goalsStore = useGoalsStore();
  const { cycle, years } = storeToRefs(goalsStore);
  const { selected } = storeToRefs(useDisciplinesStore());

  // Pages that exist in every year; switching keeps you on the same one.
  const SAME_PAGE = ['home', 'tree', 'roadmaps', 'progress', 'attention', 'mine'];

  /**
   * YEAR-1: opens another year on the same page where it has one. An item belongs to one year,
   * so from its page you land on that discipline's strategy for the new year.
   */
  function onChange(event: Event): void {
    const year = (event.target as HTMLSelectElement).value;
    const name = String(route.name);
    if (SAME_PAGE.includes(name)) {
      void router.push({ name, params: { ...route.params, year } });
    } else if (name.startsWith('roadmap-')) {
      void router.push({
        name: 'roadmaps',
        params: { year, discipline: String(route.params.discipline) },
      });
    } else if (name === 'goal' && selected.value) {
      void router.push({ name: 'tree', params: { year, discipline: selected.value } });
    } else {
      goalsStore.cycle = year;
    }
  }
</script>

<style>
  @reference '../assets/main.css';

  .year-select {
    @apply border-control text-ink rounded-[5px] border bg-transparent py-1 ps-2 pe-7 font-mono text-xs tracking-wide;
  }
</style>
