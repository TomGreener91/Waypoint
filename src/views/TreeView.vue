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

    <div v-else-if="loaded && roots.length === 0" class="card text-center">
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
          :owner="usersById.get(item.node.goal.ownerId)"
          :level="item.level"
          :set-size="item.setSize"
          :pos-in-set="item.posInSet"
          :has-children="item.node.children.length > 0"
          :expanded="expanded.has(item.node.goal.id)"
          :active="item.node.goal.id === tabbableId"
          @select="void focusNode(item.node.goal.id)"
          @toggle="toggle(item.node.goal.id)"
        />
      </div>
      <p class="muted mt-3">
        Keyboard: ↑ ↓ to move, → ← to expand or collapse, Home and End to jump.
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref, watch } from 'vue';
  import { storeToRefs } from 'pinia';
  import { useRoute } from 'vue-router';
  import AppIcon from '@/components/AppIcon.vue';
  import GoalNode from '@/components/goal/GoalNode.vue';
  import { useGoalPermissions } from '@/composables/useGoalPermissions';
  import { useGoalTree } from '@/composables/useGoalTree';
  import { useTreeNavigation } from '@/composables/useTreeNavigation';
  import { useAuthStore } from '@/stores/auth.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useUsersStore } from '@/stores/users.store';
  import { KIND_LABELS } from '@/utils/goalKinds';

  const goalsStore = useGoalsStore();
  const { goals, byId, cycle, loading, loaded, error } = storeToRefs(goalsStore);
  const { byId: usersById } = storeToRefs(useUsersStore());
  const { isAdmin } = storeToRefs(useAuthStore());
  const { canEdit, creatableKinds } = useGoalPermissions();
  const route = useRoute();

  const treeEl = ref<HTMLElement | null>(null);
  const { roots } = useGoalTree(goals);
  const { expanded, tabbableId, visible, toggle, focusNode, onKeydown } = useTreeNavigation(
    roots,
    treeEl,
  );

  const activeGoal = computed(() =>
    tabbableId.value ? byId.value.get(tabbableId.value) : undefined,
  );

  // After saving, the form sends us back with ?focus=<id> so focus lands on that goal.
  function focusFromQuery(): void {
    const focus = route.query.focus;
    const goal = typeof focus === 'string' && loaded.value ? byId.value.get(focus) : undefined;
    if (goal) void focusNode(goal.id, goal.ancestorIds);
  }

  onMounted(() => {
    goalsStore.start();
    focusFromQuery();
  });
  watch([() => route.query.focus, loaded], focusFromQuery, { flush: 'post' });
</script>
