<template>
  <span class="flex shrink-0 items-center gap-2" :class="wide ? 'w-full' : 'w-32'">
    <span
      class="bg-rule relative h-[3px] flex-1 overflow-hidden rounded-full"
      role="progressbar"
      :aria-valuenow="value === null ? undefined : rounded"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuetext="value === null ? 'No progress yet' : undefined"
      :aria-label="label"
    >
      <span
        v-if="value !== null"
        class="absolute inset-y-0 start-0 rounded-full"
        :class="rounded >= 100 ? 'bg-info' : 'bg-content'"
        :style="{ inlineSize: `${rounded}%` }"
      ></span>
    </span>
    <span class="text-content w-9 text-end font-mono text-xs tabular-nums" aria-hidden="true">
      {{ value === null ? '–' : `${rounded}%` }}
    </span>
  </span>
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  // Same width with or without a value, so rows line up in the tree.
  const props = withDefaults(
    defineProps<{ value: number | null; label?: string; wide?: boolean }>(),
    { label: 'Progress', wide: false },
  );

  const rounded = computed(() => Math.round(Math.min(100, Math.max(0, props.value ?? 0))));
</script>
