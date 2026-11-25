<template>
  <section aria-labelledby="details-heading">
    <h2
      id="details-heading"
      class="text-ink-2 mb-2 font-mono text-[0.6875rem] tracking-wide uppercase"
    >
      Details
    </h2>
    <dl class="border-rule divide-rule divide-y border-y text-sm">
      <div v-if="goal.kind === 'pillar'" class="detail-row">
        <dt><label for="detail-discipline">Discipline</label></dt>
        <dd>
          <select
            id="detail-discipline"
            class="field-input detail-select"
            :value="goal.discipline ?? ''"
            :disabled="quick.saving.value"
            @change="quick.setDiscipline(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="d in quick.disciplines.value" :key="d.id" :value="d.id">
              {{ d.name }}
            </option>
          </select>
        </dd>
      </div>

      <div v-if="LEVEL[goal.kind].types.length" class="detail-row">
        <dt>Type</dt>
        <dd>{{ goal.type ? TYPE_LABELS[goal.type] : 'None' }}</dd>
        <EditButton label="type" @click="emit('edit', 'type')" />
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
        <EditButton label="owners and contributors" @click="emit('edit', 'people')" />
      </div>

      <div class="detail-row">
        <dt>Contributors</dt>
        <dd :class="{ 'text-ink-2': !contributors.length }">
          {{ contributors.join(', ') || 'None' }}
        </dd>
        <EditButton label="owners and contributors" @click="emit('edit', 'people')" />
      </div>

      <div class="detail-row">
        <dt>{{ goal.teams.length > 1 ? 'Teams' : 'Team' }}</dt>
        <dd>{{ teamNames(goal.teams) }}</dd>
        <EditButton label="teams" @click="emit('edit', 'teams')" />
      </div>

      <div class="detail-row">
        <dt>Due</dt>
        <dd :class="{ 'text-ink-2': !goal.due }">{{ dueLabel(goal.due) }}</dd>
        <EditButton label="due date" @click="emit('edit', 'due')" />
      </div>

      <div class="detail-row">
        <dt>Roadmap</dt>
        <dd v-if="currentRoadmap">
          {{ currentRoadmap.title }}
          <span class="text-ink-2">· {{ currentRoadmap.cycle }}</span>
        </dd>
        <dd v-else class="text-ink-2">Not on a roadmap</dd>
        <EditButton label="roadmap" @click="emit('edit', 'roadmap')" />
      </div>

      <div v-if="carriesEffort" class="detail-row">
        <dt>Effort</dt>
        <dd v-if="goal.effortDays !== null">
          {{ goal.effortDays }} days <span class="text-ink-2">· {{ sizeOf(goal.effortDays) }}</span>
        </dd>
        <dd v-else class="text-ink-2">Not estimated</dd>
        <EditButton label="effort" @click="emit('edit', 'effort')" />
      </div>

      <div class="detail-row">
        <dt><label for="detail-cadence">Updates</label></dt>
        <dd>
          <select
            id="detail-cadence"
            class="field-input detail-select"
            :value="goal.cadence"
            :disabled="quick.saving.value"
            @change="quick.setCadence(($event.target as HTMLSelectElement).value as Cadence)"
          >
            <option v-for="(label, value) in CADENCE_LABELS" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </dd>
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

      <div v-if="LEVEL[goal.kind].metric && !goal.metric" class="detail-row">
        <dt>Measure</dt>
        <dd class="text-ink-2">None tracked</dd>
        <EditButton label="measure" @click="emit('edit', 'metric')" />
      </div>

      <div class="detail-row">
        <dt>Tags</dt>
        <dd v-if="goal.tags.length" class="flex flex-wrap gap-1">
          <span v-for="tag in goal.tags" :key="tag" class="tag normal-case">{{ tag }}</span>
        </dd>
        <dd v-else class="text-ink-2">None</dd>
        <EditButton label="tags" @click="emit('edit', 'tags')" />
      </div>
    </dl>
    <p v-if="quick.error.value" class="field-error" role="alert">{{ quick.error.value }}</p>
    <p class="sr-only" role="status">{{ quick.saved.value }}</p>
  </section>
</template>

<script setup lang="ts">
  import { computed, h, type FunctionalComponent } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import type { EditField } from '@/composables/useGoalFieldEditor';
  import { useGoalQuickEdit } from '@/composables/useGoalQuickEdit';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import type { Cadence, Goal, UserProfile } from '@/types/goal';
  import { daysOverdue, dueText, formatDate } from '@/utils/dates';
  import { dueLabel } from '@/utils/due';
  import { CADENCE_LABELS, LEVEL, sizeOf, teamNames, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{
    goal: Goal;
    owners: (UserProfile | undefined)[];
    contributors: string[];
  }>();
  const emit = defineEmits<{ edit: [field: EditField] }>();

  const quick = useGoalQuickEdit(() => props.goal);
  const { byId: roadmapsById } = storeToRefs(useRoadmapsStore());
  const currentRoadmap = computed(() =>
    props.goal.roadmapId ? roadmapsById.value.get(props.goal.roadmapId) : undefined,
  );
  const carriesEffort = computed(() => (props.goal.type ? TYPE[props.goal.type].effort : false));

  /** The pencil at the end of an editable row; opens that part's modal (EDIT-1). */
  const EditButton: FunctionalComponent<{ label: string }> = (p, { attrs }) =>
    h('dd', { class: 'detail-edit' }, [
      h(
        'button',
        { ...attrs, type: 'button', class: 'edit-trigger', 'aria-label': `Edit ${p.label}` },
        [h(AppIcon, { name: 'pencil', size: 14 })],
      ),
    ]);
  EditButton.props = ['label'];
</script>

<style>
  @reference '../../assets/main.css';

  .detail-row {
    @apply grid grid-cols-[6.5rem_minmax(0,1fr)_1.75rem] items-start gap-x-3 py-2.5;
  }

  .detail-row dt {
    @apply text-ink-2;
  }

  .detail-row dd {
    @apply text-ink;
  }

  /* Rows edited in place span the last column too. */
  .detail-row dd:has(> .detail-select) {
    @apply col-span-2 -my-1;
  }

  .detail-select {
    @apply py-1 ps-2 text-sm;
  }

  .detail-edit {
    @apply flex justify-end;
  }
</style>
