<template>
  <span
    class="inline-flex shrink-0 items-center gap-1 font-mono text-[0.6875rem] leading-4 font-medium tracking-wide whitespace-nowrap uppercase"
    :class="STYLE[status].text"
    :title="icon ? STATUS_LABELS[status] : undefined"
  >
    <AppIcon :name="STYLE[status].icon" :size="13" />
    <!-- Compact: icon only on small screens (each status has its own shape); text from sm up.
         Icon: icon only everywhere, the label kept for screen readers and as a tooltip. -->
    <span :class="icon ? 'sr-only' : compact ? 'sr-only sm:not-sr-only' : ''">{{
      STATUS_LABELS[status]
    }}</span>
  </span>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import type { IconName } from '@/utils/icons';
  import type { Status } from '@/types/goal';
  import { STATUS_LABELS } from '@/utils/hierarchy';

  defineProps<{ status: Status; compact?: boolean; icon?: boolean }>();

  // Text and icon carry the meaning; colour only reinforces it (NFR-3).
  const STYLE: Record<Status, { icon: IconName; text: string }> = {
    on_track: { icon: 'circle-check', text: 'text-status-good' },
    at_risk: { icon: 'triangle-alert', text: 'text-status-warn' },
    off_track: { icon: 'circle-x', text: 'text-status-bad' },
    blocked: { icon: 'octagon-alert', text: 'text-status-bad' },
    done: { icon: 'flag', text: 'text-status-done' },
    paused: { icon: 'circle-pause', text: 'text-status-idle' },
    cancelled: { icon: 'ban', text: 'text-status-idle' },
  };
</script>
