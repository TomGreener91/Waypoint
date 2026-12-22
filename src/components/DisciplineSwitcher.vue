<template>
  <div
    v-if="disciplines.length"
    class="border-control rounded-control flex items-stretch overflow-hidden border text-sm"
    role="group"
    aria-label="Switch discipline"
  >
    <button
      v-for="d in disciplines"
      :key="d.id"
      type="button"
      class="discipline-option"
      :aria-pressed="selected === d.id"
      :title="d.name"
      @click="open(d.id)"
    >
      {{ d.short }}
    </button>
  </div>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import { useRoute, useRouter } from 'vue-router';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';

  const route = useRoute();
  const router = useRouter();
  const { sorted: disciplines, selected } = storeToRefs(useDisciplinesStore());
  const { cycle } = storeToRefs(useGoalsStore());

  // Pages that exist in every discipline; switching keeps you on the same one.
  const SAME_PAGE = ['tree', 'roadmaps', 'progress', 'attention', 'mine'];

  /** Opens another discipline, on the same page when it has one, else its strategy. */
  const open = (discipline: string) => {
    const name = SAME_PAGE.includes(String(route.name)) ? String(route.name) : 'tree';
    void router.push({ name, params: { year: cycle.value, discipline } });
  };
</script>

<style>
  @reference '../assets/main.css';

  .discipline-option {
    @apply text-content-muted hover:text-content hover:bg-content/5 border-control px-2.5 py-1 font-mono text-xs tracking-wide not-first:border-s;
  }

  .discipline-option[aria-pressed='true'] {
    @apply bg-content text-background hover:bg-content hover:text-background;
  }
</style>
