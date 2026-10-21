<template>
  <section class="page">
    <RouterLink
      :to="{
        name: 'tree',
        params: { discipline: goal?.discipline ?? disciplinesStore.selected },
        query: goal ? { focus: goal.id } : {},
      }"
      class="back-link"
    >
      <AppIcon name="arrow-left" :size="14" /> Strategy
    </RouterLink>

    <div v-if="!loaded" class="text-ink-2 mt-6" aria-busy="true">Loading…</div>
    <p v-else-if="!goal" class="alert-error mt-4" role="alert">That goal doesn’t exist.</p>

    <template v-else>
      <nav v-if="ancestors.length" aria-label="Breadcrumb" class="mt-4 text-sm">
        <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li
            v-for="a in ancestors"
            :key="a.id"
            class="after:text-ink-3 flex items-center gap-2 after:content-['/'] last:after:content-none"
          >
            <RouterLink :to="{ name: 'goal', params: { id: a.id } }" class="group text-ink-2">
              <span v-if="a.code" class="code me-1.5">{{ a.code }}</span>
              <span class="group-hover:text-ink group-hover:underline">{{ a.title }}</span>
            </RouterLink>
          </li>
        </ol>
      </nav>

      <header
        class="border-rule mt-5 flex flex-col gap-x-8 gap-y-5 border-b pb-6 lg:flex-row lg:items-start lg:justify-between"
      >
        <div class="max-w-4xl min-w-0 flex-1">
          <p class="flex flex-wrap items-center gap-2">
            <span v-if="discipline" class="tag" :title="discipline.name">{{
              discipline.short
            }}</span>
            <span class="tag">{{ KIND_LABELS[goal.kind] }}</span>
            <span v-if="goal.type" class="tag" :title="TYPE[goal.type].hint">
              {{ TYPE_LABELS[goal.type]
              }}<span v-if="goal.effortDays !== null" class="normal-case">
                · {{ goal.effortDays }} days, {{ sizeOf(goal.effortDays)?.toLowerCase() }}</span
              >
            </span>
            <RouterLink
              v-if="roadmap"
              :to="{
                name: 'roadmaps',
                params: { discipline: roadmap.discipline },
                hash: `#${roadmap.id}`,
              }"
              class="tag-route hover:underline"
            >
              <AppIcon name="route" :size="11" /> {{ roadmap.title
              }}<template v-if="goal.targetQuarter">
                · {{ quarterLabel(goal.targetQuarter, goal.cycle) }}</template
              >
            </RouterLink>
          </p>
          <h1 class="mt-3">
            <span
              v-if="goal.code"
              class="text-ink-2 me-3 align-[0.12em] font-mono text-[0.55em] font-normal tracking-normal"
              >{{ goal.code }}</span
            >{{ goal.title }}
          </h1>
          <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <StatusChip :status="goal.rolledUpStatus" />
            <span class="w-56">
              <ProgressBar :value="shownProgress" :label="`${goal.title} progress`" wide />
            </span>
            <span v-if="goal.status !== goal.rolledUpStatus" class="muted">
              Own status {{ STATUS_LABELS[goal.status].toLowerCase() }}; rolled up from below.
            </span>
          </div>
        </div>
        <div class="flex shrink-0 flex-wrap gap-2 lg:max-w-sm lg:justify-end">
          <button type="button" class="btn-action" @click="panel = { type: 'update' }">
            <AppIcon name="plus" /> Post update
          </button>
          <RouterLink class="btn-quiet" :to="{ name: 'goal-edit', params: { id: goal.id } }">
            <AppIcon name="pencil" /> Edit
          </RouterLink>
          <button type="button" class="btn-quiet" @click="startLinking">
            <AppIcon name="link" /> Link
          </button>
          <button
            v-if="targets.length"
            type="button"
            class="btn-quiet"
            @click="panel = { type: 'move' }"
          >
            <AppIcon name="corner-down-right" /> Move
          </button>
          <button
            v-if="goal.status !== 'cancelled'"
            type="button"
            class="btn-quiet"
            @click="panel = { type: 'update', preset: 'cancelled' }"
          >
            <AppIcon name="ban" /> Cancel
          </button>
          <button
            v-if="deletable"
            type="button"
            class="btn-quiet text-status-bad"
            title="For mistakes: only when nothing is below it and it has no updates"
            @click="remove"
          >
            <AppIcon name="x" /> Delete
          </button>
        </div>
      </header>

      <p v-if="deleteError" class="alert-error mt-6" role="alert">
        Couldn't delete: {{ deleteError }}
      </p>
      <p v-if="goal.status === 'cancelled'" class="alert-info mt-6">
        This is cancelled. It's hidden from the default views but kept for the record. Post an
        update with another status to bring it back.
      </p>

      <div v-if="panel" class="card mt-6">
        <h2 class="mb-4">
          {{
            panel.type === 'move'
              ? 'Move'
              : panel.preset === 'cancelled'
                ? `Cancel this ${KIND_LABELS[goal.kind].toLowerCase()}`
                : 'Post an update'
          }}
        </h2>
        <GoalMoveForm
          v-if="panel.type === 'move'"
          :goal="goal"
          :targets="targets"
          @done="panel = null"
        />
        <UpdateForm
          v-else
          :goal="goal"
          :preset-status="panel.preset"
          @saved="panel = null"
          @cancel="panel = null"
        />
      </div>

      <div class="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div class="min-w-0 space-y-10">
          <section
            v-if="goal.criteria"
            class="border-ink bg-sheet border-s-[3px] px-5 py-4"
            aria-labelledby="criteria-heading"
          >
            <h2
              id="criteria-heading"
              class="text-ink-2 font-mono text-[0.6875rem] font-medium tracking-wide uppercase"
            >
              {{ LEVEL[goal.kind].criteriaLabel }}
            </h2>
            <p class="text-ink mt-1.5 text-lg leading-snug text-pretty">{{ goal.criteria }}</p>
          </section>

          <section v-if="goal.description" aria-labelledby="notes-heading">
            <h2 id="notes-heading" class="section-title">Notes</h2>
            <p class="text-ink max-w-prose whitespace-pre-line">{{ goal.description }}</p>
          </section>

          <GoalRelated :goal="goal" />

          <GoalTaskList v-if="goal.tasks.length" :goal="goal" />

          <section v-if="goal.metric" aria-labelledby="metric-heading">
            <h2 id="metric-heading" class="section-title">Measure</h2>
            <div class="card space-y-3">
              <p class="text-ink flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span class="font-display text-4xl font-semibold tabular-nums">{{
                  goal.metric.current
                }}</span>
                <span class="text-ink-2">{{ goal.metric.unit }}</span>
                <span class="muted">
                  from {{ goal.metric.baseline }} toward {{ goal.metric.target }} ({{
                    goal.metric.direction === 'increase' ? 'higher is better' : 'lower is better'
                  }})
                </span>
              </p>
              <MetricSparkline :metric="goal.metric" :updates="updates" />
            </div>
          </section>

          <section v-if="children.length" aria-labelledby="children-heading">
            <h2 id="children-heading" class="section-title">
              {{ childHeading }} <span class="code">{{ children.length }}</span>
            </h2>
            <ul class="border-rule border-t">
              <li v-for="c in children" :key="c.id" class="border-rule border-b">
                <RouterLink
                  :to="{ name: 'goal', params: { id: c.id } }"
                  class="group hover:bg-ink/[0.03] flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 pe-1"
                >
                  <span v-if="c.code" class="code w-16 shrink-0">{{ c.code }}</span>
                  <span class="text-ink min-w-0 flex-1 group-hover:underline">{{ c.title }}</span>
                  <span
                    v-if="c.type"
                    class="tag hidden sm:inline-flex"
                    :title="TYPE[c.type].hint"
                    >{{ TYPE_LABELS[c.type] }}</span
                  >
                  <span
                    v-if="c.roadmapId"
                    class="text-accent-ink"
                    title="On a roadmap"
                    aria-label="On a roadmap"
                    ><AppIcon name="route" :size="13"
                  /></span>
                  <span class="w-24 shrink-0"><StatusChip :status="c.rolledUpStatus" /></span>
                  <span class="hidden sm:inline">
                    <ProgressBar :value="c.progress" :label="`${c.title} progress`" />
                  </span>
                </RouterLink>
              </li>
            </ul>
          </section>

          <section aria-labelledby="updates-heading">
            <h2 id="updates-heading" class="section-title">
              Updates <span v-if="updates.length" class="code">{{ updates.length }}</span>
            </h2>
            <p v-if="error" class="alert-error mb-3" role="alert">{{ error }}</p>
            <UpdateTimeline
              :goal="goal"
              :updates="updates"
              :comments-by-update="commentsByUpdate"
              :deltas="deltas"
              :unit="goal.metric?.unit"
            />
          </section>
        </div>

        <aside class="space-y-8">
          <GoalDetails :goal="goal" :owners="owners" :contributors="contributors" />

          <section v-if="links.length" aria-labelledby="links-heading">
            <h2
              id="links-heading"
              class="text-ink-2 mb-2 font-mono text-[0.6875rem] tracking-wide uppercase"
            >
              Links
            </h2>
            <ul class="space-y-1.5 text-sm">
              <li v-for="link in links" :key="link.url" class="flex items-baseline gap-2">
                <span class="tag">{{ link.type }}</span>
                <a :href="link.url" target="_blank" rel="noopener noreferrer" class="link">
                  {{ link.label }}<span class="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { computed, watch } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import GoalDetails from '@/components/goal/GoalDetails.vue';
  import GoalMoveForm from '@/components/goal/GoalMoveForm.vue';
  import GoalRelated from '@/components/goal/GoalRelated.vue';
  import GoalTaskList from '@/components/goal/GoalTaskList.vue';
  import MetricSparkline from '@/components/goal/MetricSparkline.vue';
  import ProgressBar from '@/components/goal/ProgressBar.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import UpdateForm from '@/components/goal/UpdateForm.vue';
  import UpdateTimeline from '@/components/goal/UpdateTimeline.vue';
  import { useGoalPage } from '@/composables/useGoalPage';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import {
    KIND_LABELS,
    KIND_ORDER,
    LEVEL,
    quarterLabel,
    TYPE,
    sizeOf,
    STATUS_LABELS,
    TYPE_LABELS,
  } from '@/utils/hierarchy';

  const {
    loaded,
    goal,
    ancestors,
    children,
    owners,
    contributors,
    links,
    targets,
    roadmap,
    shownProgress,
    panel,
    updates,
    commentsByUpdate,
    deltas,
    error,
    deletable,
    deleteError,
    remove,
  } = useGoalPage();
  const disciplinesStore = useDisciplinesStore();
  const discipline = computed(() =>
    goal.value?.discipline ? disciplinesStore.byId.get(goal.value.discipline) : undefined,
  );

  // "Key results", or "Key results and actions" when an objective holds both.
  const childHeading = computed(() => {
    const kinds = [...new Set(children.value.map((c) => c.kind))].sort(
      (a, b) => KIND_ORDER[a] - KIND_ORDER[b],
    );
    const names = kinds.map((k) => LEVEL[k].plural.toLowerCase()).join(' and ');
    return names.charAt(0).toUpperCase() + names.slice(1);
  });

  // Viewing a goal puts you in its discipline, so the header tabs lead back there.
  watch(
    () => goal.value?.discipline,
    (d) => {
      if (d) disciplinesStore.selected = d;
    },
    { immediate: true },
  );

  /** Jumps to the Related section and puts the cursor in its search. */
  function startLinking(): void {
    const input = document.getElementById('related-search');
    input?.scrollIntoView({ block: 'center' });
    input?.focus({ preventScroll: true });
  }

  // Close any open panel when navigating between goals.
  watch(
    () => goal.value?.id,
    () => (panel.value = null),
  );
</script>
