<template>
  <span v-if="value === null" class="muted w-24 shrink-0 text-end">
    <span aria-hidden="true">—</span><span class="sr-only">No progress yet</span>
  </span>
  <span v-else class="flex w-24 shrink-0 items-center gap-2">
    <span
      class="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15"
      role="progressbar"
      :aria-valuenow="rounded"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="label"
    >
      <span
        class="bg-primary block h-full rounded-full"
        :style="{ inlineSize: `${rounded}%` }"
      ></span>
    </span>
    <span class="text-text-main w-9 text-end text-xs tabular-nums">{{ rounded }}%</span>
  </span>
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  const props = withDefaults(defineProps<{ value: number | null; label?: string }>(), {
    label: 'Progress',
  });

  const rounded = computed(() => Math.round(Math.min(100, Math.max(0, props.value ?? 0))));
</script>
