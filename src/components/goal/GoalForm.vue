<template>
  <form class="form-stack" novalidate @submit.prevent="submit">
    <p v-if="hasErrors" class="alert-error" role="alert">Check the highlighted fields.</p>

    <section class="form-section" aria-labelledby="sec-what">
      <h2 id="sec-what" class="form-section-title">What it is</h2>

      <div v-if="kind === 'pillar'" class="max-w-sm">
        <label for="discipline" class="field-label">Discipline</label>
        <select
          id="discipline"
          v-model="form.discipline.value"
          class="field-input"
          :aria-invalid="!!errors.discipline"
          :aria-describedby="errors.discipline ? 'discipline-error' : 'discipline-hint'"
        >
          <option value="" disabled>Choose a discipline…</option>
          <option v-for="d in disciplines" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>
        <p v-if="errors.discipline" id="discipline-error" class="field-error">
          {{ errors.discipline }}
        </p>
        <p v-else id="discipline-hint" class="field-hint">
          Whose strategy it is. Everything below it belongs to the same discipline.
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <div>
          <p class="field-label">Number</p>
          <p class="text-ink py-2 font-mono text-sm" aria-describedby="code-hint">
            {{ outlineCode || '–' }}
          </p>
          <p id="code-hint" class="field-hint">Set by its place in the outline.</p>
        </div>
        <div>
          <label for="title" class="field-label">Title</label>
          <input
            id="title"
            v-model="form.title.value"
            class="field-input"
            maxlength="200"
            required
            :aria-invalid="!!errors.title"
            :aria-describedby="errors.title ? 'title-error' : undefined"
          />
          <p v-if="errors.title" id="title-error" class="field-error">{{ errors.title }}</p>
        </div>
      </div>

      <div v-if="form.level.types.length" class="max-w-2xl">
        <label for="type" class="field-label">
          Type
          <span v-if="!form.level.typeRequired" class="text-ink-2 font-normal">(optional)</span>
        </label>
        <select
          id="type"
          v-model="form.type.value"
          class="field-input max-w-sm"
          :aria-invalid="!!errors.type"
          :aria-describedby="errors.type ? 'type-error' : 'type-hint'"
        >
          <option :value="null" :disabled="form.level.typeRequired">
            {{ form.level.typeRequired ? 'Choose a type…' : 'No type' }}
          </option>
          <option v-for="t in form.level.types" :key="t" :value="t" :title="TYPE[t].hint">
            {{ TYPE_LABELS[t] }}
          </option>
        </select>
        <p v-if="errors.type" id="type-error" class="field-error">{{ errors.type }}</p>
        <p v-else id="type-hint" class="field-hint">
          {{
            form.type.value
              ? TYPE[form.type.value].hint
              : 'Pick the one that best describes the work.'
          }}
        </p>
        <details class="mt-2 text-sm">
          <summary
            class="text-ink-2 hover:text-ink cursor-pointer underline underline-offset-[3px]"
          >
            What do the types mean?
          </summary>
          <dl class="border-rule divide-rule mt-2 divide-y border-y">
            <div
              v-for="t in form.level.types"
              :key="t"
              class="grid gap-x-4 gap-y-0.5 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <dt class="text-ink font-medium">{{ TYPE_LABELS[t] }}</dt>
              <dd class="text-ink-2">{{ TYPE[t].hint }}</dd>
            </div>
          </dl>
        </details>
      </div>

      <div>
        <label for="criteria" class="field-label">{{ form.level.criteriaLabel }}</label>
        <textarea
          id="criteria"
          v-model="form.criteria.value"
          class="field-input"
          rows="2"
          :placeholder="form.level.criteriaHint"
          :aria-invalid="!!errors.criteria"
        ></textarea>
        <p v-if="errors.criteria" class="field-error">{{ errors.criteria }}</p>
      </div>

      <div>
        <label for="description" class="field-label">Notes</label>
        <textarea
          id="description"
          v-model="form.description.value"
          class="field-input"
          rows="3"
          :aria-invalid="!!errors.description"
        ></textarea>
        <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
      </div>
    </section>

    <section class="form-section" aria-labelledby="sec-who">
      <h2 id="sec-who" class="form-section-title">Who</h2>
      <fieldset :aria-describedby="errors.owners ? 'owners-error' : 'owners-hint'">
        <legend class="field-label">Owners</legend>
        <p id="owners-hint" class="field-hint mb-2">One to five people accountable for it.</p>
        <div class="checkbox-grid">
          <label v-for="(user, i) in users" :key="user.uid" class="checkbox-row">
            <input
              :id="i === 0 ? 'owners' : undefined"
              v-model="form.ownerIds.value"
              type="checkbox"
              :value="user.uid"
              :aria-invalid="!!errors.owners"
            />
            {{ user.name }}
          </label>
        </div>
        <p v-if="errors.owners" id="owners-error" class="field-error">{{ errors.owners }}</p>
      </fieldset>

      <fieldset v-if="users.length > 1">
        <legend class="field-label">Contributors</legend>
        <div class="checkbox-grid">
          <label
            v-for="user in users.filter((u) => !form.ownerIds.value.includes(u.uid))"
            :key="user.uid"
            class="checkbox-row"
          >
            <input v-model="form.contributorIds.value" type="checkbox" :value="user.uid" />
            {{ user.name }}
          </label>
        </div>
      </fieldset>

      <fieldset :aria-describedby="errors.teams ? 'teams-error' : undefined">
        <legend class="field-label">Teams</legend>
        <div class="flex flex-wrap gap-2">
          <label v-for="(t, i) in TEAMS" :key="t" class="toggle-chip">
            <input
              :id="i === 0 ? 'teams' : undefined"
              v-model="form.teams.value"
              type="checkbox"
              :value="t"
              class="sr-only"
            />
            {{ TEAM_LABELS[t] }}
          </label>
        </div>
        <p v-if="errors.teams" id="teams-error" class="field-error">{{ errors.teams }}</p>
      </fieldset>
    </section>

    <section class="form-section" aria-labelledby="sec-when">
      <h2 id="sec-when" class="form-section-title">When and how it's tracked</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-[9rem_14rem_16rem_9rem]">
        <div>
          <label for="quarter" class="field-label">Due</label>
          <select id="quarter" v-model="form.targetQuarter.value" class="field-input">
            <option value="">No quarter</option>
            <option v-for="q in QUARTERS" :key="q" :value="q">{{ quarterLabel(q, cycle) }}</option>
          </select>
        </div>
        <div>
          <label for="roadmap" class="field-label">Roadmap</label>
          <select
            id="roadmap"
            v-model="form.roadmapId.value"
            class="field-input"
            aria-describedby="roadmap-hint"
          >
            <option value="">Not on a roadmap</option>
            <optgroup v-for="g in roadmapGroups" :key="g.label" :label="g.label">
              <option v-for="r in g.roadmaps" :key="r.id" :value="r.id">{{ r.title }}</option>
            </optgroup>
          </select>
          <p id="roadmap-hint" class="field-hint">Shows in the Due column of that roadmap.</p>
        </div>
        <div>
          <label for="cadence" class="field-label">Updates</label>
          <select id="cadence" v-model="form.cadence.value" class="field-input">
            <option v-for="(label, value) in CADENCE_LABELS" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </div>
        <div v-if="form.showEffort.value">
          <label for="effort" class="field-label">Effort (days)</label>
          <input
            id="effort"
            v-model="form.effortDays.value"
            class="field-input"
            inputmode="numeric"
            placeholder="e.g. 12"
            :aria-invalid="!!errors.effort"
            aria-describedby="effort-hint"
          />
          <p v-if="errors.effort" class="field-error">{{ errors.effort }}</p>
          <p v-else id="effort-hint" class="field-hint">
            {{ sizeOf(Number(form.effortDays.value) || null) ?? 'Rough total' }}
          </p>
        </div>
      </div>

      <div v-if="form.level.metric" class="space-y-4">
        <label class="checkbox-row">
          <input v-model="form.tracksMetric.value" type="checkbox" />
          Track a number (baseline, target, current)
        </label>
        <GoalMetricFields
          v-if="form.tracksMetric.value"
          v-model="form.metric.value"
          :errors="errors"
        />
      </div>
    </section>

    <section v-if="form.level.tasks" class="form-section" aria-labelledby="sec-tasks">
      <h2 id="sec-tasks" class="form-section-title">Tasks</h2>
      <GoalTasksEditor v-model="form.tasks.value" :errors="errors" />
    </section>

    <section class="form-section" aria-labelledby="sec-context">
      <h2 id="sec-context" class="form-section-title">Context</h2>
      <div>
        <label for="tags" class="field-label">Tags</label>
        <input
          id="tags"
          v-model="form.tagsText.value"
          class="field-input"
          aria-describedby="tags-hint"
          placeholder="dora, accessibility"
        />
        <p id="tags-hint" class="field-hint">Separate tags with commas.</p>
      </div>
      <GoalLinksEditor v-model="form.links.value" :errors="errors" />
    </section>

    <section v-if="$slots.related" class="form-section" aria-labelledby="sec-related">
      <h2 id="sec-related" class="form-section-title">Related items</h2>
      <slot name="related" />
    </section>

    <div class="form-actions">
      <button type="submit" class="btn-action" :disabled="saving">
        {{ saving ? 'Saving…' : submitLabel }}
      </button>
      <button type="button" class="btn-quiet" :disabled="saving" @click="emit('cancel')">
        Cancel
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import { storeToRefs } from 'pinia';
  import GoalLinksEditor from '@/components/goal/GoalLinksEditor.vue';
  import GoalMetricFields from '@/components/goal/GoalMetricFields.vue';
  import GoalTasksEditor from '@/components/goal/GoalTasksEditor.vue';
  import { useGoalForm } from '@/composables/useGoalForm';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import type { GoalEditable, GoalKind, UserProfile } from '@/types/goal';
  import {
    CADENCE_LABELS,
    QUARTERS,
    quarterLabel,
    sizeOf,
    TEAM_LABELS,
    TEAMS,
    TYPE,
    TYPE_LABELS,
  } from '@/utils/hierarchy';

  const props = defineProps<{
    kind: GoalKind;
    initial: GoalEditable;
    users: UserProfile[];
    submitLabel: string;
    saving: boolean;
    /** Its outline number, worked out from position (read-only). */
    outlineCode?: string;
  }>();
  const emit = defineEmits<{ submit: [value: GoalEditable]; cancel: [] }>();

  const { cycle } = storeToRefs(useGoalsStore());
  const { sorted: disciplines } = storeToRefs(useDisciplinesStore());
  // Roadmaps grouped under their discipline (an item can join a roadmap in any discipline).
  const roadmapGroups = computed(() =>
    disciplines.value
      .map((d) => ({
        label: d.name,
        roadmaps: roadmaps.value.filter((r) => r.discipline === d.id),
      }))
      .filter((g) => g.roadmaps.length),
  );
  const { sorted: roadmaps } = storeToRefs(useRoadmapsStore());
  const form = useGoalForm(props.kind, props.initial);
  const errors = form.errors;
  const hasErrors = computed(() => Object.keys(errors.value).length > 0);

  function submit(): void {
    if (form.validate()) emit('submit', form.toValue());
    else document.getElementById(Object.keys(errors.value)[0] ?? '')?.focus();
  }
</script>
