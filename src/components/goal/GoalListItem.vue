<template>
  <li class="border-rule border-b">
    <RouterLink
      :to="{ name: 'goal', params: { id: goal.id } }"
      class="group hover:bg-ink/[0.03] grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 py-3 pe-1 sm:grid-cols-[4.5rem_minmax(0,1fr)_9rem_7.5rem]"
    >
      <span class="code pt-0.5">{{
        (selected === ALL ? disciplinesStore.prefixed(goal) : goal.code) || '·'
      }}</span>
      <span class="min-w-0">
        <span class="text-ink block group-hover:underline">{{ goal.title }}</span>
        <span class="text-ink-2 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span class="tag" :title="goal.type ? TYPE[goal.type].hint : undefined">{{
            goal.type ? TYPE_LABELS[goal.type] : KIND_LABELS[goal.kind]
          }}</span>
          <span v-if="note">{{ note }}</span>
          <span v-if="ownerNames">{{ ownerNames }}</span>
          <span v-if="goal.roadmapId" class="text-accent-ink inline-flex items-center gap-1">
            <AppIcon name="route" :size="11" /> Roadmap
          </span>
        </span>
      </span>
      <span
        class="col-start-2 text-sm sm:col-start-auto sm:pt-0.5"
        :class="daysOverdue(goal) ? 'text-status-bad font-medium' : 'text-ink-2'"
      >
        {{ dueText(goal) }}
      </span>
      <span class="col-start-2 sm:col-start-auto sm:pt-0.5">
        <StatusChip :status="goal.status" />
      </span>
    </RouterLink>
  </li>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import { storeToRefs } from 'pinia';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { ALL, useDisciplinesStore } from '@/stores/disciplines.store';
  import type { Goal } from '@/types/goal';
  import { daysOverdue, dueText } from '@/utils/dates';
  import { KIND_LABELS, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  defineProps<{ goal: Goal; note?: string; ownerNames?: string }>();
  const disciplinesStore = useDisciplinesStore();
  const { selected } = storeToRefs(disciplinesStore);
</script>
