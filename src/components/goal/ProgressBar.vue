<template>
  <span class="flex w-28 shrink-0 items-center gap-2">
    <span
      class="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15"
      role="progressbar"
      :aria-valuenow="value === null ? undefined : rounded"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuetext="value === null ? 'No progress yet' : undefined"
      :aria-label="label"
    >
      <span
        v-if="value !== null"
        class="bg-primary block h-full rounded-full"
        :style="{ inlineSize: `${rounded}%` }"
      ></span>
    </span>
    <span class="text-text-main w-9 text-end text-xs tabular-nums">
      {{ value === null ? '—' : `${rounded}%` }}
    </span>
  </span>
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  // Same layout with or without a value, so rows line up in the tree.
  const props = withDefaults(defineProps<{ value: number | null; label?: string }>(), {
    label: 'Progress',
  });

  const rounded = computed(() => Math.round(Math.min(100, Math.max(0, props.value ?? 0))));
</script>
