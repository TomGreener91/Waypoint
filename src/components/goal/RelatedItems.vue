<template>
  <ul v-if="items.length" :class="compact ? 'flex flex-wrap gap-1.5' : 'space-y-1'">
    <li v-for="r in items" :key="r.goal.id">
      <RouterLink
        :to="{ name: 'goal', params: { id: r.goal.id } }"
        :class="compact ? 'related-chip' : 'related-row'"
        :title="compact ? r.goal.title : undefined"
      >
        <span class="code shrink-0 text-xs">{{ disciplinesStore.prefixed(r.goal) }}</span>
        <span :class="compact ? 'sr-only' : 'text-ink min-w-0 flex-1 truncate'">{{
          r.goal.title
        }}</span>
        <StatusChip :status="r.goal.rolledUpStatus" :icon="compact" />
        <span
          v-if="r.later"
          class="text-status-warn inline-flex shrink-0 items-center gap-0.5 font-mono text-[0.6875rem]"
        >
          <AppIcon name="triangle-alert" :size="11" />
          <span
            >Due
            {{
              compact ? dueShort(r.goal.targetQuarter!) : quarterLabel(r.goal.targetQuarter!, cycle)
            }}</span
          >
        </span>
      </RouterLink>
    </li>
  </ul>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import type { Goal, Quarter } from '@/types/goal';
  import { compareGoals, QUARTERS, quarterLabel } from '@/utils/hierarchy';

  const props = defineProps<{
    goalId: string;
    /** The item's own Due quarter; related items due after it are flagged as a timing clash. */
    due?: Quarter | null;
    /** Chips (code and status) instead of full rows with titles. */
    compact?: boolean;
  }>();

  const disciplinesStore = useDisciplinesStore();
  const { related, byId, cycle } = storeToRefs(useGoalsStore());

  // Chips sit in narrow quarter columns: "Q4", or the year for next year.
  const dueShort = (q: Quarter) => (q === 'next' ? quarterLabel(q, cycle.value) : q);
  const rank = (q: Quarter | null | undefined) => (q ? QUARTERS.indexOf(q) : -1);

  const items = computed(() =>
    (related.value.get(props.goalId) ?? [])
      .map((id) => byId.value.get(id))
      .filter((g): g is Goal => !!g && g.status !== 'cancelled')
      .sort(compareGoals)
      .map((goal) => ({
        goal,
        later: !!props.due && rank(goal.targetQuarter) > rank(props.due),
      })),
  );
</script>

<style>
  @reference '../../assets/main.css';

  .related-chip {
    @apply border-rule-strong hover:bg-ink/[0.03] inline-flex max-w-full flex-wrap items-center gap-x-1.5 rounded-[3px] border px-1.5 py-0.5;
  }

  .related-row {
    @apply hover:bg-ink/[0.03] flex items-center gap-2 rounded-[3px] px-1.5 py-1 text-sm;
  }
</style>
