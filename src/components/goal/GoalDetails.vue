<template>
  <section aria-labelledby="details-heading">
    <h2
      id="details-heading"
      class="text-content-muted mb-2 flex items-center justify-between font-mono text-[0.6875rem] tracking-wide uppercase"
    >
      Details
      <button
        type="button"
        class="edit-trigger"
        aria-label="Edit details"
        @click="emit('edit', 'details')"
      >
        <AppIcon name="pencil" :size="14" />
      </button>
    </h2>
    <dl class="border-rule divide-rule divide-y border-y text-sm">
      <div v-if="goal.kind === 'pillar'" class="detail-row">
        <dt>Discipline</dt>
        <dd>{{ disciplineName }}</dd>
      </div>

      <div v-if="LEVEL[goal.kind].types.length" class="detail-row">
        <dt>Type</dt>
        <dd>{{ goal.type ? TYPE_LABELS[goal.type] : 'None' }}</dd>
      </div>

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

      <div class="detail-row">
        <dt>Contributors</dt>
        <dd :class="{ 'text-content-muted': !contributors.length }">
          {{ contributors.join(', ') || 'None' }}
        </dd>
      </div>

      <div class="detail-row">
        <dt>{{ goal.teams.length > 1 ? 'Teams' : 'Team' }}</dt>
        <dd>{{ teamNames(goal.teams) }}</dd>
      </div>

      <div class="detail-row">
        <dt>Due</dt>
        <dd :class="{ 'text-content-muted': !goal.due }">{{ dueLabel(goal.due) }}</dd>
      </div>

      <div class="detail-row">
        <dt>Roadmap</dt>
        <dd v-if="currentRoadmap">
          {{ currentRoadmap.title }}
          <span class="text-content-muted">· {{ currentRoadmap.cycle }}</span>
        </dd>
        <dd v-else class="text-content-muted">Not on a roadmap</dd>
      </div>

      <div v-if="carriesEffort" class="detail-row">
        <dt>Effort</dt>
        <dd v-if="goal.effortDays !== null">
          {{ goal.effortDays }} days
          <span class="text-content-muted">· {{ sizeOf(goal.effortDays) }}</span>
        </dd>
        <dd v-else class="text-content-muted">Not estimated</dd>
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
        <dd :class="daysOverdue(goal) ? 'text-danger font-medium' : ''">
          {{ dueText(goal) }}
        </dd>
      </div>

      <div class="detail-row">
        <dt>Tags</dt>
        <dd v-if="goal.tags.length" class="flex flex-wrap gap-1">
          <span v-for="tag in goal.tags" :key="tag" class="tag normal-case">{{ tag }}</span>
        </dd>
        <dd v-else class="text-content-muted">None</dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import type { EditField } from '@/composables/useGoalFieldEditor';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import type { Goal, UserProfile } from '@/types/goal';
  import { daysOverdue, dueText, formatDate } from '@/utils/dates';
  import { dueLabel } from '@/utils/due';
  import { CADENCE_LABELS, LEVEL, sizeOf, teamNames, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{
    goal: Goal;
    owners: (UserProfile | undefined)[];
    contributors: string[];
  }>();
  const emit = defineEmits<{ edit: [field: EditField] }>();

  const { byId: disciplinesById } = storeToRefs(useDisciplinesStore());
  const { byId: roadmapsById } = storeToRefs(useRoadmapsStore());
  const disciplineName = computed(
    () => (props.goal.discipline && disciplinesById.value.get(props.goal.discipline)?.name) || '—',
  );
  const currentRoadmap = computed(() =>
    props.goal.roadmapId ? roadmapsById.value.get(props.goal.roadmapId) : undefined,
  );
  const carriesEffort = computed(() => (props.goal.type ? TYPE[props.goal.type].effort : false));
</script>

<style>
  @reference '../../assets/main.css';

  .detail-row {
    @apply grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-3 py-2.5;
  }

  .detail-row dt {
    @apply text-content-muted;
  }

  .detail-row dd {
    @apply text-content;
  }
</style>
