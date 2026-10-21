<template>
  <div
    v-if="disciplines.length"
    class="border-control flex items-stretch overflow-hidden rounded-[5px] border text-sm"
    role="group"
    aria-label="Discipline"
  >
    <button
      v-for="d in options"
      :key="d.id"
      type="button"
      class="discipline-option"
      :aria-pressed="selected === d.id"
      :title="d.title"
      @click="selected = d.id"
    >
      {{ d.label }}
    </button>
    <RouterLink
      :to="{ name: 'disciplines' }"
      class="text-ink-2 hover:text-ink hover:bg-ink/5 border-control flex items-center border-s px-2"
      title="Add or rename disciplines"
      aria-label="Manage disciplines"
    >
      <AppIcon name="plus" :size="14" />
    </RouterLink>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import { ALL, useDisciplinesStore } from '@/stores/disciplines.store';

  const { sorted: disciplines, selected } = storeToRefs(useDisciplinesStore());

  // Short labels keep the header compact; the full name shows on hover.
  const options = computed(() => [
    ...disciplines.value.map((d) => ({ id: d.id, label: d.short, title: d.name })),
    { id: ALL, label: 'All', title: 'Every discipline together' },
  ]);
</script>

<style>
  @reference '../assets/main.css';

  .discipline-option {
    @apply text-ink-2 hover:text-ink hover:bg-ink/5 border-control px-2.5 py-1 font-mono text-xs tracking-wide not-first:border-s;
  }

  .discipline-option[aria-pressed='true'] {
    @apply bg-ink text-paper hover:bg-ink hover:text-paper;
  }
</style>
