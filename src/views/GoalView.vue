<template>
  <section class="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
    <RouterLink
      :to="{ name: 'tree', query: goal ? { focus: goal.id } : {} }"
      class="text-primary text-sm hover:underline"
    >
      ← Back to strategy
    </RouterLink>

    <div v-if="!loaded" class="card mt-4" aria-busy="true">Loading…</div>
    <p v-else-if="!goal" class="alert-error mt-4" role="alert">That goal doesn’t exist.</p>

    <template v-else>
      <nav v-if="ancestors.length" aria-label="Breadcrumb" class="muted mt-4 text-sm">
        <ol class="flex flex-wrap gap-1">
          <li
            v-for="a in ancestors"
            :key="a.id"
            class="after:ms-1 after:content-['/'] last:after:content-none"
          >
            <RouterLink
              :to="{ name: 'goal', params: { id: a.id } }"
              class="hover:text-primary hover:underline"
            >
              {{ a.title }}
            </RouterLink>
          </li>
        </ol>
      </nav>

      <header class="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <p class="muted">{{ KIND_LABELS[goal.kind] }}</p>
          <h1 class="text-2xl md:text-3xl">{{ goal.title }}</h1>
          <div class="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <StatusChip :status="goal.rolledUpStatus" />
            <span v-if="goal.status !== goal.rolledUpStatus" class="muted">
              Own status: {{ STATUS_LABELS[goal.status] }}; rolled up from what's below.
            </span>
          </div>
        </div>
        <div v-if="editable" class="flex flex-wrap gap-2">
          <button type="button" class="btn-action" @click="panel = { type: 'update' }">
            <AppIcon name="plus" /> Post update
          </button>
          <RouterLink class="btn-quiet" :to="{ name: 'goal-edit', params: { id: goal.id } }">
            <AppIcon name="pencil" /> Edit
          </RouterLink>
          <button
            v-if="targets.length"
            type="button"
            class="btn-quiet"
            @click="panel = { type: 'move' }"
          >
            Move
          </button>
          <button
            v-if="goal.status !== 'cancelled'"
            type="button"
            class="btn-quiet"
            @click="panel = { type: 'update', preset: 'cancelled' }"
          >
            <AppIcon name="ban" /> Cancel goal
          </button>
        </div>
      </header>

      <p v-if="goal.status === 'cancelled'" class="alert-info mt-4">
        This goal is cancelled. It's hidden from the default views but kept for the record. Post an
        update with another status to bring it back.
      </p>

      <div v-if="panel" class="card mt-6">
        <h2 class="mb-4 text-lg md:text-xl">
          {{
            panel.type === 'move'
              ? 'Move goal'
              : panel.preset === 'cancelled'
                ? 'Cancel goal'
                : 'Post update'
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

      <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div class="min-w-0 space-y-6">
          <p v-if="goal.description" class="text-text-main whitespace-pre-line">
            {{ goal.description }}
          </p>

          <GoalRoadmapPanel
            v-for="r in roadmapStages"
            :key="`${r.roadmap.id}/${r.stage.id}`"
            :roadmap="r.roadmap"
            :stage="r.stage"
          />

          <GoalTaskList v-if="goal.tasks.length" :goal="goal" :editable="editable" />

          <div v-if="goal.metric" class="card space-y-3">
            <h2 class="text-lg md:text-xl">Metric</h2>
            <p class="text-text-main">
              <span class="text-2xl font-semibold tabular-nums">{{ goal.metric.current }}</span>
              {{ goal.metric.unit }}
              <span class="muted">
                · baseline {{ goal.metric.baseline }} · target {{ goal.metric.target }} ({{
                  goal.metric.direction === 'increase' ? 'higher is better' : 'lower is better'
                }})
              </span>
            </p>
            <ProgressBar
              class="!w-full max-w-sm"
              :value="goal.progress"
              :label="`${goal.title} progress`"
            />
            <MetricSparkline :metric="goal.metric" :updates="updates" />
          </div>

          <section aria-labelledby="updates-heading">
            <h2 id="updates-heading" class="mb-3 text-lg md:text-xl">Updates</h2>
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

        <aside class="space-y-6">
          <GoalDetails :goal="goal" :owners="owners" :contributors="contributors" />

          <div v-if="links.length" class="card">
            <h2 class="mb-2 text-lg md:text-xl">Links</h2>
            <ul class="space-y-1 text-sm">
              <li v-for="link in links" :key="link.url">
                <a
                  :href="link.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-primary hover:underline"
                >
                  {{ link.label }}<span class="sr-only"> (opens in a new tab)</span>
                </a>
                <span class="muted"> · {{ link.type }}</span>
              </li>
            </ul>
          </div>

          <div v-if="children.length" class="card">
            <h2 class="mb-2 text-lg md:text-xl">Below this goal</h2>
            <ul class="space-y-2 text-sm">
              <li v-for="c in children" :key="c.id" class="flex items-center justify-between gap-2">
                <RouterLink
                  :to="{ name: 'goal', params: { id: c.id } }"
                  class="text-primary min-w-0 truncate hover:underline"
                >
                  {{ c.title }}
                </RouterLink>
                <StatusChip :status="c.rolledUpStatus" />
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { watch } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import GoalDetails from '@/components/goal/GoalDetails.vue';
  import GoalMoveForm from '@/components/goal/GoalMoveForm.vue';
  import GoalRoadmapPanel from '@/components/goal/GoalRoadmapPanel.vue';
  import GoalTaskList from '@/components/goal/GoalTaskList.vue';
  import MetricSparkline from '@/components/goal/MetricSparkline.vue';
  import ProgressBar from '@/components/goal/ProgressBar.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import UpdateForm from '@/components/goal/UpdateForm.vue';
  import UpdateTimeline from '@/components/goal/UpdateTimeline.vue';
  import { useGoalPage } from '@/composables/useGoalPage';
  import { KIND_LABELS, STATUS_LABELS } from '@/utils/hierarchy';

  const {
    loaded,
    goal,
    ancestors,
    children,
    owners,
    contributors,
    links,
    editable,
    targets,
    roadmapStages,
    panel,
    updates,
    commentsByUpdate,
    deltas,
    error,
  } = useGoalPage();

  // Close any open panel when navigating between goals.
  watch(
    () => goal.value?.id,
    () => (panel.value = null),
  );
</script>
