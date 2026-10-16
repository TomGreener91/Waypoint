<template>
  <figure>
    <svg
      v-if="points.length > 1"
      :viewBox="`0 0 ${W} ${H}`"
      class="h-16 w-full max-w-sm"
      role="img"
      :aria-label="summary"
      preserveAspectRatio="none"
    >
      <line
        :x1="0"
        :x2="W"
        :y1="y(metric.target)"
        :y2="y(metric.target)"
        class="stroke-status-good"
        stroke-dasharray="4 3"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      />
      <polyline
        :points="points.map((p, i) => `${x(i)},${y(p)}`).join(' ')"
        fill="none"
        class="stroke-primary"
        stroke-width="2"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <figcaption class="muted mt-1">{{ summary }}</figcaption>
  </figure>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import type { GoalUpdate, Metric } from '@/types/goal';

  // Inline SVG on purpose: no chart library in MVP (ADR 6).
  const props = defineProps<{ metric: Metric; updates: GoalUpdate[] }>();
  const W = 200;
  const H = 48;

  // Baseline first, then each reported value in time order.
  const points = computed(() => [
    props.metric.baseline,
    ...[...props.updates]
      .reverse()
      .filter((u) => u.value !== null)
      .map((u) => u.value as number),
  ]);

  const range = computed(() => {
    const all = [...points.value, props.metric.target];
    const min = Math.min(...all);
    const max = Math.max(...all);
    return { min, span: max - min || 1 };
  });

  const x = (i: number) => (i / Math.max(1, points.value.length - 1)) * W;
  const y = (v: number) => H - 4 - ((v - range.value.min) / range.value.span) * (H - 8);

  const summary = computed(() => {
    const m = props.metric;
    const reported = points.value.length - 1;
    return reported
      ? `From ${m.baseline} to ${points.value.at(-1)} ${m.unit} over ${reported} reported value${reported === 1 ? '' : 's'}; target ${m.target} ${m.unit} (dashed line).`
      : `No values reported yet: baseline ${m.baseline}, target ${m.target} ${m.unit}.`;
  });
</script>
