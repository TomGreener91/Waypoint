<template>
  <section class="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl md:text-3xl">Strategy {{ cycle }}</h1>
        <p class="muted mt-1">
          Pillars, objectives, key results and initiatives with rolled-up status.
        </p>
      </div>
      <RouterLink
        v-if="creatableKinds(null).length"
        class="btn-action"
        :to="{ name: 'goal-new', query: { kind: 'pillar' } }"
      >
        <AppIcon name="plus" /> New pillar
      </RouterLink>
    </div>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load goals: {{ error }}</p>

    <div
      v-if="loading && !loaded"
      class="card space-y-3"
      aria-busy="true"
      aria-label="Loading goals"
    >
      <div
        v-for="n in 6"
        :key="n"
        class="h-6 rounded bg-black/5 motion-safe:animate-pulse dark:bg-white/10"
      ></div>
    </div>

    <div v-else-if="loaded && goals.length === 0" class="card text-center">
      <h2 class="text-lg md:text-xl">No goals for {{ cycle }} yet</h2>
      <p class="muted mt-2">
        {{
          isAdmin
            ? 'Add the first pillar, or seed the strategy with npm run seed.'
            : 'An admin needs to add the strategy first.'
        }}
      </p>
    </div>

    <template v-else-if="loaded">
      <GoalFilters
        :filters="filters"
        :show-cancelled="showCancelled"
        :on-roadmap="onRoadmap"
        :active="active"
        :tags="tags"
        :owners="owners"
        @set="setFilter"
        @clear="clear"
      />
      <p class="sr-only" aria-live="polite">{{ visibleGoals.length }} goals shown</p>

      <p v-if="roots.length === 0" class="card muted text-center">No goals match these filters.</p>

      <template v-else>
        <div
          v-if="activeGoal"
          class="card mb-3 flex flex-wrap items-center gap-2 py-3 sm:py-3"
          aria-label="Selected goal actions"
          role="group"
        >
          <span class="muted me-auto min-w-0 truncate">
            {{ KIND_LABELS[activeGoal.kind] }}:
            <span class="text-text-main">{{ activeGoal.title }}</span>
          </span>
          <RouterLink class="btn-action" :to="{ name: 'goal', params: { id: activeGoal.id } }">
            Open
          </RouterLink>
          <RouterLink
            v-if="canEdit(activeGoal)"
            class="btn-quiet"
            :to="{ name: 'goal-edit', params: { id: activeGoal.id } }"
          >
            <AppIcon name="pencil" /> Edit
          </RouterLink>
          <RouterLink
            v-for="kind in creatableKinds(activeGoal)"
            :key="kind"
            class="btn-quiet"
            :to="{ name: 'goal-new', query: { kind, parent: activeGoal.id } }"
          >
            <AppIcon name="plus" /> Add {{ KIND_LABELS[kind].toLowerCase() }}
          </RouterLink>
        </div>

        <div
          ref="treeEl"
          role="tree"
          :aria-label="`Strategy ${cycle}`"
          class="card space-y-0.5 p-2 sm:p-2"
          @keydown="onKeydown"
        >
          <GoalNode
            v-for="item in visible"
            :key="item.node.goal.id"
            :goal="item.node.goal"
            :owners="item.node.goal.ownerIds.map((id) => usersById.get(id))"
            :level="item.level"
            :set-size="item.setSize"
            :pos-in-set="item.posInSet"
            :has-children="item.node.children.length > 0"
            :expanded="expanded.has(item.node.goal.id)"
            :active="item.node.goal.id === tabbableId"
            :dimmed="active && !matches(item.node.goal)"
            @select="void focusNode(item.node.goal.id)"
            @toggle="toggle(item.node.goal.id)"
            @open="openGoal(item.node.goal.id)"
          />
        </div>
        <p class="muted mt-3">
          Keyboard: ↑ ↓ to move, → ← to expand or collapse, Enter or double-click to open, Home and
          End to jump.
        </p>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import GoalFilters from '@/components/goal/GoalFilters.vue';
  import GoalNode from '@/components/goal/GoalNode.vue';
  import { useGoalPermissions } from '@/composables/useGoalPermissions';
  import { useStrategyTree } from '@/composables/useStrategyTree';
  import { useAuthStore } from '@/stores/auth.store';
  import { KIND_LABELS } from '@/utils/hierarchy';

  const { isAdmin } = storeToRefs(useAuthStore());
  const { canEdit, creatableKinds } = useGoalPermissions();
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
    focusNode,
    onKeydown,
    openGoal,
  } = useStrategyTree();
</script>
