<template>
  <section aria-labelledby="details-heading">
    <h2
      id="details-heading"
      class="text-ink-2 mb-2 font-mono text-[0.6875rem] tracking-wide uppercase"
    >
      Details
    </h2>
    <dl class="border-rule divide-rule divide-y border-y text-sm">
      <div class="detail-row">
        <dt>{{ owners.length > 1 ? 'Owners' : 'Owner' }}</dt>
        <dd>
          <ul class="space-y-1.5">
            <li v-for="(owner, i) in owners" :key="i" class="flex items-center gap-2">
              <UserAvatar :user="owner" decorative /> {{ owner?.name ?? 'Unknown' }}
            </li>
          </ul>
        </dd>
      </div>
      <div v-if="contributors.length" class="detail-row">
        <dt>Contributors</dt>
        <dd>{{ contributors.join(', ') }}</dd>
      </div>
      <div class="detail-row">
        <dt>{{ goal.teams.length > 1 ? 'Teams' : 'Team' }}</dt>
        <dd>{{ teamNames(goal.teams) }}</dd>
      </div>
      <div class="detail-row">
        <dt>Due</dt>
        <dd>
          {{ goal.targetQuarter ? quarterLabel(goal.targetQuarter, goal.cycle) : 'No quarter' }}
        </dd>
      </div>
      <div v-if="goal.effortDays !== null" class="detail-row">
        <dt>Effort</dt>
        <dd>
          {{ goal.effortDays }} days <span class="text-ink-2">· {{ sizeOf(goal.effortDays) }}</span>
        </dd>
      </div>
      <div class="detail-row">
        <dt>Updates</dt>
        <dd>{{ CADENCE_LABELS[goal.cadence] }}</dd>
      </div>
      <div class="detail-row">
        <dt>Last update</dt>
        <dd>{{ formatDate(goal.lastUpdateAt) }}</dd>
      </div>
      <div v-if="goal.cadence !== 'none'" class="detail-row">
        <dt>Next update</dt>
        <dd :class="daysOverdue(goal) ? 'text-status-bad font-medium' : ''">
          {{ dueText(goal) }}
        </dd>
      </div>
      <div v-if="goal.tags.length" class="detail-row">
        <dt>Tags</dt>
        <dd class="flex flex-wrap gap-1">
          <span v-for="tag in goal.tags" :key="tag" class="tag normal-case">{{ tag }}</span>
        </dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
  import UserAvatar from '@/components/UserAvatar.vue';
  import type { Goal, UserProfile } from '@/types/goal';
  import { daysOverdue, dueText, formatDate } from '@/utils/dates';
  import { CADENCE_LABELS, quarterLabel, sizeOf, teamNames } from '@/utils/hierarchy';

  defineProps<{ goal: Goal; owners: (UserProfile | undefined)[]; contributors: string[] }>();
</script>

<style>
  @reference '../../assets/main.css';

  .detail-row {
    @apply grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5;
  }

  .detail-row dt {
    @apply text-ink-2;
  }

  .detail-row dd {
    @apply text-ink;
  }
</style>
