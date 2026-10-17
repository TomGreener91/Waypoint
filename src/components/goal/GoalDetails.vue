<template>
  <div class="card">
    <h2 class="mb-3 text-lg md:text-xl">Details</h2>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      <dt class="muted">{{ owners.length > 1 ? 'Owners' : 'Owner' }}</dt>
      <dd class="text-text-main">
        <ul class="space-y-1">
          <li v-for="(owner, i) in owners" :key="i" class="flex items-center gap-2">
            <UserAvatar :user="owner" decorative /> {{ owner?.name ?? 'Unknown' }}
          </li>
        </ul>
      </dd>
      <template v-if="contributors.length">
        <dt class="muted">Contributors</dt>
        <dd class="text-text-main">{{ contributors.join(', ') }}</dd>
      </template>
      <dt class="muted">{{ goal.teams.length > 1 ? 'Teams' : 'Team' }}</dt>
      <dd class="text-text-main">{{ teamNames(goal.teams) }}</dd>
      <dt class="muted">Quarter</dt>
      <dd class="text-text-main">{{ goal.targetQuarter ?? 'None' }}</dd>
      <dt class="muted">Cadence</dt>
      <dd class="text-text-main">{{ CADENCE_LABELS[goal.cadence] }}</dd>
      <dt class="muted">Last update</dt>
      <dd class="text-text-main">{{ formatDate(goal.lastUpdateAt) }}</dd>
      <dt class="muted">Next update</dt>
      <dd :class="daysOverdue(goal) ? 'text-status-bad font-medium' : 'text-text-main'">
        {{ dueText(goal) }}
      </dd>
      <template v-if="goal.tags.length">
        <dt class="muted">Tags</dt>
        <dd class="flex flex-wrap gap-1">
          <span
            v-for="tag in goal.tags"
            :key="tag"
            class="rounded-full border border-black/15 px-2 py-0.5 text-xs dark:border-white/20"
            >{{ tag }}</span
          >
        </dd>
      </template>
    </dl>
  </div>
</template>

<script setup lang="ts">
  import UserAvatar from '@/components/UserAvatar.vue';
  import type { Goal, UserProfile } from '@/types/goal';
  import { daysOverdue, dueText, formatDate } from '@/utils/dates';
  import { CADENCE_LABELS, teamNames } from '@/utils/hierarchy';

  defineProps<{ goal: Goal; owners: (UserProfile | undefined)[]; contributors: string[] }>();
</script>
