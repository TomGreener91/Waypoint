<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>Roadmaps</h1>
        <p class="page-lede">
          Where the work is heading, quarter by quarter. Put an item on a roadmap from its edit
          form; its Due quarter decides the column, so progress on the tree moves the route along.
        </p>
      </div>
      <RouterLink class="btn-action" :to="{ name: 'roadmap-new' }">
        <AppIcon name="plus" /> New roadmap
      </RouterLink>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load roadmaps: {{ error }}</p>
    <div v-if="!loaded" class="text-ink-2" aria-busy="true">Loading…</div>
    <p v-else-if="!roadmaps.length" class="empty-state">
      No roadmaps in {{ current?.name ?? 'this discipline' }} yet. Add one; items from any
      discipline can join it.
    </p>

    <template v-else>
      <nav v-if="roadmaps.length > 1" aria-label="Roadmaps on this page" class="mb-10">
        <ul class="flex flex-wrap gap-2">
          <li v-for="r in roadmaps" :key="r.id">
            <a :href="`#${r.id}`" class="btn-quiet">
              {{ r.title }}
              <span class="code text-xs">{{ itemsOf(r.id).length }}</span>
            </a>
          </li>
        </ul>
      </nav>

      <div class="space-y-16">
        <section
          v-for="r in roadmaps"
          :id="r.id"
          :key="r.id"
          :aria-labelledby="`roadmap-${r.id}`"
          class="scroll-mt-20"
        >
          <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div class="max-w-3xl min-w-0">
              <h2 :id="`roadmap-${r.id}`" class="text-2xl md:text-[1.75rem]">{{ r.title }}</h2>
              <p v-if="r.description" class="text-ink-2 mt-2 whitespace-pre-line">
                {{ r.description }}
              </p>
              <p class="text-ink-2 mt-2 font-mono text-xs">
                Owned by
                {{ r.ownerIds.map((id) => usersById.get(id)?.name ?? 'Unknown').join(', ') }} ·
                {{ itemsOf(r.id).length }} item{{ itemsOf(r.id).length === 1 ? '' : 's' }}
              </p>
            </div>
            <RouterLink class="btn-quiet" :to="{ name: 'roadmap-edit', params: { id: r.id } }">
              <AppIcon name="pencil" /> Edit<span class="sr-only"> {{ r.title }}</span>
            </RouterLink>
          </div>

          <p v-if="!itemsOf(r.id).length" class="empty-state mt-6">
            Nothing on this roadmap yet. Edit a strategy item and choose this roadmap.
          </p>
          <ol v-else class="route mt-8">
            <li v-for="col in columnsOf(r.id)" :key="col.key" class="route-stage">
              <span
                class="route-node"
                :class="col.key === 'next' || col.key === 'none' ? 'border-dashed' : ''"
                aria-hidden="true"
              ></span>
              <h3 class="font-display text-lg leading-tight">
                {{ col.label }} <span class="code text-xs font-normal">{{ col.goals.length }}</span>
              </h3>
              <ul v-if="col.goals.length" class="mt-3 space-y-3 text-sm">
                <li v-for="g in col.goals" :key="g.id">
                  <RouterLink
                    :to="{ name: 'goal', params: { id: g.id } }"
                    class="group flex items-baseline gap-2"
                  >
                    <span v-if="g.code" class="code shrink-0 text-xs">{{
                      disciplinesStore.prefixed(g)
                    }}</span>
                    <span class="text-ink min-w-0 flex-1 group-hover:underline">{{ g.title }}</span>
                  </RouterLink>
                  <span class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StatusChip :status="g.rolledUpStatus" />
                    <span class="code text-xs">{{
                      g.progress === null ? '–' : `${Math.round(g.progress)}%`
                    }}</span>
                    <span v-if="g.type" class="tag" :title="TYPE[g.type].hint">{{
                      TYPE_LABELS[g.type]
                    }}</span>
                  </span>
                  <div v-if="related.get(g.id)?.length" class="mt-1.5 flex items-start gap-1.5">
                    <AppIcon name="link" :size="12" class="text-ink-2 mt-1 shrink-0" />
                    <span class="sr-only">Related:</span>
                    <RelatedItems :goal-id="g.id" :due="g.targetQuarter" compact />
                  </div>
                </li>
              </ul>
              <p v-else class="text-ink-2 mt-3 text-sm">Nothing due.</p>
            </li>
          </ol>
        </section>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import RelatedItems from '@/components/goal/RelatedItems.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { Goal } from '@/types/goal';
  import { compareGoals, QUARTERS, quarterLabel, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals, cycle, related } = storeToRefs(goalsStore);
  const disciplinesStore = useDisciplinesStore();
  const { current } = storeToRefs(disciplinesStore);
  const { sorted: allRoadmaps, loaded, error } = storeToRefs(useRoadmapsStore());
  const roadmaps = computed(() =>
    allRoadmaps.value.filter((r) => r.discipline === disciplinesStore.selected),
  );
  const { byId: usersById } = storeToRefs(useUsersStore());
  onMounted(() => goalsStore.start());

  // Items on each roadmap, in outline order; cancelled ones drop out.
  const byRoadmap = computed(() => {
    const out = new Map<string, Goal[]>();
    for (const g of [...goals.value].sort(compareGoals)) {
      if (!g.roadmapId || g.status === 'cancelled') continue;
      out.set(g.roadmapId, [...(out.get(g.roadmapId) ?? []), g]);
    }
    return out;
  });
  const itemsOf = (id: string) => byRoadmap.value.get(id) ?? [];

  /** One column per quarter plus next year; an "Undated" column only when something needs it. */
  const columnsOf = (id: string) => {
    const items = itemsOf(id);
    const cols = QUARTERS.map((q) => ({
      key: q,
      label: quarterLabel(q, cycle.value),
      goals: items.filter((g) => g.targetQuarter === q),
    }));
    const undated = items.filter((g) => !g.targetQuarter);
    return undated.length ? [...cols, { key: 'none', label: 'Undated', goals: undated }] : cols;
  };
</script>

<style>
  @reference '../assets/main.css';

  /* Quarters run left to right along a dashed route; on small screens the route runs down. */
  .route {
    @apply grid gap-x-6 md:auto-cols-[minmax(10.5rem,1fr)] md:grid-flow-col md:overflow-x-auto md:pt-2 md:pb-2;
  }

  .route-stage {
    @apply border-rule-strong relative border-s-2 border-dashed ps-6 pb-10 md:border-s-0 md:border-t-2 md:ps-0 md:pt-6 md:pb-0;
  }

  .route-stage:last-child {
    @apply pb-0;
  }

  .route-node {
    @apply bg-paper border-accent absolute -start-[8px] top-0 h-3.5 w-3.5 rotate-45 border-2 md:start-0 md:-top-[8px];
  }
</style>
