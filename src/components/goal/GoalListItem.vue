<template>
  <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
    <div class="min-w-0 flex-1">
      <p class="muted text-xs">
        {{ KIND_LABELS[goal.kind] }}<template v-if="note"> · {{ note }}</template>
      </p>
      <RouterLink
        :to="{ name: 'goal', params: { id: goal.id } }"
        class="text-text-main hover:text-primary font-medium hover:underline"
      >
        {{ goal.title }}
      </RouterLink>
    </div>
    <span class="text-sm" :class="daysOverdue(goal) ? 'text-status-bad font-medium' : 'muted'">
      {{ dueText(goal) }}
    </span>
    <StatusChip :status="goal.status" />
  </li>
</template>

<script setup lang="ts">
  import StatusChip from '@/components/goal/StatusChip.vue';
  import type { Goal } from '@/types/goal';
  import { daysOverdue, dueText } from '@/utils/dates';
  import { KIND_LABELS } from '@/utils/goalKinds';

  defineProps<{ goal: Goal; note?: string }>();
</script>
