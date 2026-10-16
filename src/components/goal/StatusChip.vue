<template>
  <span
    class="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
    :class="STYLE[status].classes"
  >
    <AppIcon :name="STYLE[status].icon" :size="14" />
    {{ STATUS_LABELS[status] }}
  </span>
</template>

<script setup lang="ts">
  import AppIcon, { type IconName } from '@/components/AppIcon.vue';
  import type { Status } from '@/types/goal';
  import { STATUS_LABELS } from '@/utils/goalKinds';

  defineProps<{ status: Status }>();

  // Text and icon carry the meaning; colour only reinforces it (NFR-3).
  const STYLE: Record<Status, { icon: IconName; classes: string }> = {
    on_track: {
      icon: 'circle-check',
      classes: 'text-status-good border-status-good/40 bg-status-good/10',
    },
    at_risk: {
      icon: 'triangle-alert',
      classes: 'text-status-warn border-status-warn/40 bg-status-warn/10',
    },
    off_track: {
      icon: 'circle-x',
      classes: 'text-status-bad border-status-bad/40 bg-status-bad/10',
    },
    done: { icon: 'flag', classes: 'text-status-done border-status-done/40 bg-status-done/10' },
    paused: {
      icon: 'circle-pause',
      classes: 'text-status-idle border-status-idle/40 bg-status-idle/10',
    },
    cancelled: { icon: 'ban', classes: 'text-status-idle border-status-idle/40 bg-status-idle/10' },
  };
</script>
