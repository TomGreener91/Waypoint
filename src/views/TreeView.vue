<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>
          {{ current ? `${current.name} strategy` : 'Strategy' }}
          <span class="text-content-muted font-normal">{{ cycle }}</span>
        </h1>
        <p v-if="counts" class="text-content-muted mt-2 font-mono text-xs tracking-wide">
          {{ counts }}
        </p>
      </div>
      <button
        v-if="creatableKinds(null).length"
        type="button"
        class="btn-action"
        @click="creator.open('pillar', null)"
      >
        <AppIcon name="plus" /> New pillar
      </button>
    </header>

    <p v-if="disciplinesLoaded && !current" class="alert-error mb-4" role="alert">
      There's no discipline called "{{ $route.params.discipline }}".
      <RouterLink :to="{ name: 'home' }" class="link">See all disciplines</RouterLink>
    </p>
    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load goals: {{ error }}</p>

    <div v-if="loading && !loaded" class="space-y-px" aria-busy="true" aria-label="Loading goals">
      <div
        v-for="n in 8"
        :key="n"
        class="bg-content/5 h-10 motion-safe:animate-pulse"
        :style="{ marginInlineStart: `${(n % 3) * 1.25}rem` }"
      ></div>
    </div>

    <div v-else-if="loaded && goals.length === 0" class="empty-state">
      <h2 class="text-content">No strategy for {{ cycle }} yet</h2>
      <p class="mt-2">Add the first pillar, or load the strategy with npm run seed.</p>
    </div>

    <template v-else-if="loaded">
      <PillarOverview v-if="!active && pillars.length > 0" :pillars="pillars" @focus="showPillar" />

      <div class="mb-3 flex flex-wrap items-start justify-between gap-3">
        <GoalFilters
          :filters="filters"
          :show-cancelled="showCancelled"
          :on-roadmap="onRoadmap"
          :only-overdue="onlyOverdue"
          :active="active"
          :tags="tags"
          :owners="owners"
          @set="setFilter"
          @clear="clear"
        />
        <div class="flex gap-1" role="group" aria-label="Tree outline">
          <button type="button" class="btn-quiet px-2" @click="setAll(true)">
            <AppIcon name="unfold" :size="14" /> Expand all
          </button>
          <button type="button" class="btn-quiet px-2" @click="setAll(false)">
            <AppIcon name="fold" :size="14" /> Collapse
          </button>
        </div>
      </div>
      <p class="sr-only" aria-live="polite">{{ visibleGoals.length }} goals shown</p>
      <p class="sr-only" aria-live="polite">{{ reorderNote }}</p>
      <p v-if="reorderError" class="alert-error mb-3" role="alert">
        Couldn't reorder: {{ reorderError }}
      </p>

      <p v-if="roots.length === 0" class="empty-state">No goals match these filters.</p>

      <template v-else>
        <div
          class="border-rule bg-surface sticky top-14 z-20 flex min-h-12 flex-wrap items-center gap-2 border border-b-0 px-3 py-2"
          role="group"
          :aria-label="activeGoal ? 'Selected goal actions' : undefined"
          @keydown.esc="closeRelated"
        >
          <template v-if="activeGoal">
            <span class="me-auto flex min-w-0 items-center gap-2 text-sm">
              <span class="tag">{{ KIND_LABELS[activeGoal.kind] }}</span>
              <span v-if="activeGoal.code" class="code">{{ activeGoal.code }}</span>
              <span class="text-content truncate font-medium">{{ activeGoal.title }}</span>
            </span>
            <RouterLink class="btn-action" :to="{ name: 'goal', params: { id: activeGoal.id } }">
              Open
            </RouterLink>
            <button
              v-if="activeRelated"
              type="button"
              class="btn-quiet"
              :aria-controls="relatedOpen ? `related-${activeGoal.id}` : undefined"
              :aria-expanded="relatedOpen"
              @click="toggleRelated(activeGoal.id)"
            >
              <AppIcon name="link" /> Related <span class="code text-xs">{{ activeRelated }}</span>
            </button>
            <span class="flex gap-1" role="group" aria-label="Reorder">
              <button
                type="button"
                class="btn-quiet px-2"
                :disabled="!canMove(activeGoal.id, -1)"
                title="Move up (Alt+↑)"
                @click="reorder(activeGoal.id, -1)"
              >
                <AppIcon name="arrow-up" /><span class="sr-only">Move up</span>
              </button>
              <button
                type="button"
                class="btn-quiet px-2"
                :disabled="!canMove(activeGoal.id, 1)"
                title="Move down (Alt+↓)"
                @click="reorder(activeGoal.id, 1)"
              >
                <AppIcon name="arrow-down" /><span class="sr-only">Move down</span>
              </button>
            </span>
            <button
              v-if="creatableKinds(activeGoal).length"
              type="button"
              class="btn-quiet"
              @click="creator.open(creatableKinds(activeGoal)[0]!, activeGoal)"
            >
              <AppIcon name="plus" /> Add
            </button>
          </template>
          <span v-else class="muted">Select a row to act on it.</span>
        </div>

        <div
          class="border-rule text-content-muted bg-background flex border-x border-t px-2 py-1.5 font-mono text-[0.6875rem] tracking-wide uppercase"
          aria-hidden="true"
        >
          <span class="flex-1 ps-6">Outline</span>
          <span class="hidden w-16 text-end sm:inline">Owners</span>
          <span class="ms-3 hidden w-28 sm:inline">Status</span>
          <span class="ms-3 hidden w-32 md:inline">Progress</span>
        </div>
        <div
          ref="treeEl"
          role="tree"
          :aria-label="`Strategy ${cycle}`"
          class="border-rule border-x border-t"
          @keydown="onKeydown"
          @keydown.esc="closeRelated"
        >
          <template v-for="item in visible" :key="item.node.goal.id">
            <GoalNode
              :goal="item.node.goal"
              :owners="item.node.goal.ownerIds.map((id) => usersById.get(id))"
              :level="item.level"
              :set-size="item.setSize"
              :pos-in-set="item.posInSet"
              :has-children="item.node.children.length > 0"
              :expanded="expanded.has(item.node.goal.id)"
              :active="item.node.goal.id === tabbableId"
              :dimmed="active && !matches(item.node.goal)"
              :route-focus="onRoadmap"
              :related-count="related.get(item.node.goal.id)?.length ?? 0"
              @select="void focusNode(item.node.goal.id)"
              @toggle="toggle(item.node.goal.id)"
              @open="openGoal(item.node.goal.id)"
              @related="toggleRelated(item.node.goal.id)"
              @tasks="toggleTasks(item.node.goal.id)"
            />
            <!-- Tasks fold out in place under an action row. -->
            <div
              v-if="tasksFor === item.node.goal.id && item.node.goal.tasks.length"
              :id="`tasks-${item.node.goal.id}`"
              role="none"
              class="related-strip"
              :style="{ paddingInlineStart: `${(item.level - 1) * 1.25 + 2.25}rem` }"
            >
              <div class="border-rule-strong flex items-start gap-3 border-s-2 border-dashed ps-3">
                <span
                  class="text-content-muted mt-1 inline-flex shrink-0 items-center gap-1 font-mono text-[0.6875rem] tracking-wide uppercase"
                >
                  <AppIcon :name="TASK_ICON" :size="11" /> Tasks
                </span>
                <ul class="min-w-0 flex-1 space-y-1 text-sm">
                  <li v-for="(t, i) in item.node.goal.tasks" :key="i">
                    <label class="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        :checked="t.done"
                        @change="toggleTask(item.node.goal, i)"
                      />
                      <span :class="{ 'text-content-muted line-through': t.done }">{{
                        t.title
                      }}</span>
                      <span v-if="t.due" class="text-content-muted font-mono text-xs">{{
                        t.due
                      }}</span>
                    </label>
                  </li>
                </ul>
                <button
                  type="button"
                  class="btn-icon shrink-0"
                  aria-label="Close tasks"
                  @click="tasksFor = null"
                >
                  <AppIcon name="x" :size="14" />
                </button>
              </div>
            </div>
            <!-- Related items open in place under their row, indented to its outline level. -->
            <div
              v-if="relatedFor === item.node.goal.id"
              :id="`related-${item.node.goal.id}`"
              role="none"
              class="related-strip"
              :style="{ paddingInlineStart: `${(item.level - 1) * 1.25 + 2.25}rem` }"
            >
              <div class="border-primary/60 flex items-start gap-3 border-s-2 border-dashed ps-3">
                <span
                  class="text-content-muted mt-1.5 inline-flex shrink-0 items-center gap-1 font-mono text-[0.6875rem] tracking-wide uppercase"
                >
                  <AppIcon name="link" :size="11" /> Related
                </span>
                <RelatedItems
                  :goal-id="item.node.goal.id"
                  :due="item.node.goal.due"
                  class="min-w-0 flex-1"
                />
                <button
                  type="button"
                  class="btn-icon shrink-0"
                  aria-label="Close related items"
                  @click="closeRelated"
                >
                  <AppIcon name="x" :size="14" />
                </button>
              </div>
            </div>
          </template>
        </div>
        <p class="text-content-muted mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> move</span>
          <span><kbd class="kbd">→</kbd> <kbd class="kbd">←</kbd> open or fold</span>
          <span><kbd class="kbd">Enter</kbd> or double-click to open the page</span>
          <span><kbd class="kbd">Home</kbd> <kbd class="kbd">End</kbd> jump</span>
          <span
            ><kbd class="kbd">Alt</kbd> + <kbd class="kbd">↑</kbd>
            <kbd class="kbd">↓</kbd> reorder</span
          >
        </p>
      </template>
    </template>

    <AppModal
      :open="!!creator.target.value"
      :title="createTitle"
      :subtitle="createSubtitle"
      @close="creator.close()"
    >
      <GoalCreateForm
        v-if="creator.target.value"
        :key="creator.target.value.kind"
        :target="creator.target.value"
        :kinds="creatableKinds(creator.target.value.parent)"
        :initial="creator.initialFor(creator.target.value)"
        :saving="creator.saving.value"
        :save-error="creator.saveError.value"
        @change-kind="creator.open($event, creator.target.value.parent)"
        @create="creator.create"
        @cancel="creator.close()"
      />
    </AppModal>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import AppModal from '@/components/AppModal.vue';
  import GoalCreateForm from '@/components/goal/GoalCreateForm.vue';
  import GoalFilters from '@/components/goal/GoalFilters.vue';
  import GoalNode from '@/components/goal/GoalNode.vue';
  import PillarOverview from '@/components/goal/PillarOverview.vue';
  import RelatedItems from '@/components/goal/RelatedItems.vue';
  import { useGoalCreate } from '@/composables/useGoalCreate';
  import { useGoalPermissions } from '@/composables/useGoalPermissions';
  import { useStrategyTree } from '@/composables/useStrategyTree';
  import { saveTasks } from '@/services/goals.service';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import type { Goal } from '@/types/goal';
  import { compareGoals, KIND_LABELS, LEVELS, TASK_ICON } from '@/utils/hierarchy';

  const { creatableKinds } = useGoalPermissions();
  // New items open in a modal, then on their own page.
  const creator = useGoalCreate();
  const createTitle = computed(() =>
    creator.target.value ? `New ${KIND_LABELS[creator.target.value.kind].toLowerCase()}` : '',
  );
  const createSubtitle = computed(() => {
    const parent = creator.target.value?.parent;
    return parent
      ? `Under ${KIND_LABELS[parent.kind].toLowerCase()} ${parent.code} ${parent.title}`
      : `In the ${cycle.value} strategy`;
  });
  const {
    goals,
    cycle,
    loading,
    loaded,
    error,
    usersById,
    owners,
    treeEl,
    roots,
    activeGoal,
    filters,
    showCancelled,
    onRoadmap,
    onlyOverdue,
    active,
    setFilter,
    clear,
    matches,
    visibleGoals,
    tags,
    expanded,
    tabbableId,
    visible,
    toggle,
    setAll,
    focusNode,
    onKeydown,
    openGoal,
    canMove,
    reorder,
    reorderError,
    reorderNote,
  } = useStrategyTree();
  const { current, loaded: disciplinesLoaded } = storeToRefs(useDisciplinesStore());
  const { related } = storeToRefs(useGoalsStore());

  const live = computed(() => goals.value.filter((g) => g.status !== 'cancelled'));
  const pillars = computed(() => live.value.filter((g) => g.kind === 'pillar').sort(compareGoals));

  // "6 pillars · 18 objectives · 65 key results · 204 actions"
  const counts = computed(() =>
    LEVELS.map((l) => {
      const n = live.value.filter((g) => g.kind === l.kind).length;
      return n ? `${n} ${(n === 1 ? l.label : l.plural).toLowerCase()}` : null;
    })
      .filter(Boolean)
      .join(' · '),
  );

  const showPillar = (id: string) => void focusNode(id);

  // One row's related items open in place under it; the row stays selected while it's open.
  const relatedFor = ref<string | null>(null);
  const activeRelated = computed(() =>
    activeGoal.value ? (related.value.get(activeGoal.value.id)?.length ?? 0) : 0,
  );
  const relatedOpen = computed(
    () => !!activeGoal.value && relatedFor.value === activeGoal.value.id,
  );
  async function toggleRelated(id: string): Promise<void> {
    relatedFor.value = relatedFor.value === id ? null : id;
    await focusNode(id);
  }
  async function closeRelated(): Promise<void> {
    const id = relatedFor.value;
    if (!id) return;
    relatedFor.value = null;
    await focusNode(id);
  }

  const tasksFor = ref<string | null>(null);
  async function toggleTasks(id: string): Promise<void> {
    tasksFor.value = tasksFor.value === id ? null : id;
    await focusNode(id);
  }
  async function toggleTask(goal: Goal, index: number): Promise<void> {
    const next = goal.tasks.map((t, i) => (i === index ? { ...t, done: !t.done } : t));
    await saveTasks(goal.id, next);
  }
</script>

<style>
  @reference '../assets/main.css';

  .related-strip {
    @apply border-rule bg-content/[0.02] border-b py-2 pe-2;
  }
</style>
