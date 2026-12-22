<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>
          Roadmaps <span class="text-content-muted font-normal">{{ cycle }}</span>
        </h1>
        <p class="page-lede">
          Where the work is heading, quarter by quarter. Put an item on a roadmap from its page; its
          due date decides the column and expands the roadmap's span across years when needed.
        </p>
      </div>
      <RouterLink class="btn-action" :to="{ name: 'roadmap-new' }">
        <AppIcon name="plus" /> New roadmap
      </RouterLink>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load roadmaps: {{ error }}</p>
    <div v-if="!loaded" class="text-content-muted" aria-busy="true">Loading…</div>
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
              <span class="code text-xs">{{ yearItemsOf(r.id).length }}</span>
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
              <p v-if="r.description" class="text-content-muted mt-2 whitespace-pre-line">
                {{ r.description }}
              </p>
              <p class="text-content-muted mt-2 font-mono text-xs">
                {{ spanLabel(r) }} · Owned by
                {{ r.ownerIds.map((id) => usersById.get(id)?.name ?? 'Unknown').join(', ') }} ·
                {{ yearItemsOf(r.id).length }} item{{
                  yearItemsOf(r.id).length === 1 ? '' : 's'
                }}
                in {{ cycle }}
              </p>
              <div v-if="otherYearCounts(r.id).length" class="mt-2 flex flex-wrap gap-2">
                <RouterLink
                  v-for="oy in otherYearCounts(r.id)"
                  :key="oy.year"
                  :to="{
                    name: 'roadmaps',
                    params: { year: oy.year, discipline: current?.id ?? r.discipline },
                    hash: `#${r.id}`,
                  }"
                  class="tag hover:underline"
                >
                  {{ oy.year }}: {{ oy.count }} item{{ oy.count === 1 ? '' : 's' }}
                </RouterLink>
              </div>
            </div>
            <RouterLink class="btn-quiet" :to="{ name: 'roadmap-edit', params: { id: r.id } }">
              <AppIcon name="pencil" /> Edit<span class="sr-only"> {{ r.title }}</span>
            </RouterLink>
          </div>

          <p v-if="!itemsOf(r.id).length" class="empty-state mt-6">
            Nothing on this roadmap yet. Open a strategy item and choose this roadmap.
          </p>
          <ol v-else class="route mt-8">
            <li v-for="col in columnsOf(r.id)" :key="col.key" class="route-stage">
              <span
                class="route-node"
                :class="col.dashed ? 'border-dashed' : ''"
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
                    <span v-if="g.code" class="code shrink-0 text-xs">{{ codeOf(g) }}</span>
                    <span class="text-content min-w-0 flex-1 group-hover:underline">{{
                      g.title
                    }}</span>
                  </RouterLink>
                  <span class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StatusChip :status="g.rolledUpStatus" />
                    <span class="code text-xs">{{
                      g.progress === null ? '–' : `${Math.round(g.progress)}%`
                    }}</span>
                    <span class="tag inline-flex items-center gap-1" :title="KIND_LABELS[g.kind]">
                      <AppIcon :name="LEVEL[g.kind].icon" :size="12" />
                      <span class="sr-only">{{ KIND_LABELS[g.kind] }}</span>
                    </span>
                    <span
                      v-if="g.type"
                      class="tag inline-flex items-center gap-1"
                      :title="`${TYPE_LABELS[g.type]} — ${TYPE[g.type].hint}`"
                    >
                      <AppIcon :name="TYPE[g.type].icon" :size="12" />
                      <span class="sr-only">{{ TYPE_LABELS[g.type] }}</span>
                    </span>
                    <span v-if="col.showDue" class="text-content-muted font-mono text-xs">
                      {{ dueLabel(g.due, cycle) }}
                    </span>
                  </span>
                  <div v-if="related.get(g.id)?.length" class="mt-1.5 flex items-start gap-1.5">
                    <AppIcon name="link" :size="12" class="text-content-muted mt-1 shrink-0" />
                    <span class="sr-only">Related:</span>
                    <RelatedItems :goal-id="g.id" :due="g.due" compact />
                  </div>
                </li>
              </ul>
              <p v-else class="text-content-muted mt-3 text-sm">Nothing due.</p>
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
  import type { Goal, Roadmap } from '@/types/goal';
  import { compareDue, dueBucket, dueLabel, parseDue } from '@/utils/due';
  import { compareGoals, KIND_LABELS, LEVEL, TYPE, TYPE_LABELS } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { all, cycle, related } = storeToRefs(goalsStore);
  const disciplinesStore = useDisciplinesStore();
  const { current } = storeToRefs(disciplinesStore);
  const { sorted: allRoadmaps, loaded, error } = storeToRefs(useRoadmapsStore());
  const { byId: usersById } = storeToRefs(useUsersStore());
  onMounted(() => goalsStore.start());

  // Items on each roadmap from the loaded years, by due date then outline order; cancelled
  // ones drop out, and so does finished work due before the year being viewed.
  const byRoadmap = computed(() => {
    const out = new Map<string, Goal[]>();
    const sorted = [...all.value].sort(
      (a, b) => compareDue(a.due, b.due) || a.cycle.localeCompare(b.cycle) || compareGoals(a, b),
    );
    for (const g of sorted) {
      if (!g.roadmapId || g.status === 'cancelled') continue;
      if (g.status === 'done' && dueBucket(g.due, cycle.value) === 'earlier') continue;
      out.set(g.roadmapId, [...(out.get(g.roadmapId) ?? []), g]);
    }
    return out;
  });
  const itemsOf = (id: string) => byRoadmap.value.get(id) ?? [];

  /** Start/end quarter derived from items (min 1 year), falling back to the roadmap's cycle. */
  const spanOf = (r: Roadmap) => {
    const dated = itemsOf(r.id)
      .map((g) => parseDue(g.due))
      .filter((p): p is NonNullable<typeof p> => p !== null)
      .map((p) => ({ year: p.year, q: p.quarter ?? 4, idx: p.year * 4 + (p.quarter ?? 4) - 1 }));
    if (!dated.length) {
      const y = Number(r.cycle);
      return { startYear: y, startQ: 1, endYear: y, endQ: 4 };
    }
    const min = dated.reduce((a, b) => (a.idx <= b.idx ? a : b));
    const max = dated.reduce((a, b) => (a.idx >= b.idx ? a : b));
    if (min.year === max.year)
      return { startYear: min.year, startQ: 1, endYear: min.year, endQ: 4 };
    if (max.idx - min.idx + 1 < 4) {
      const endIdx = min.idx + 3;
      return {
        startYear: min.year,
        startQ: min.q,
        endYear: Math.floor(endIdx / 4),
        endQ: (endIdx % 4) + 1,
      };
    }
    return { startYear: min.year, startQ: min.q, endYear: max.year, endQ: max.q };
  };

  const spanLabel = (r: Roadmap) => {
    const s = spanOf(r);
    return `Q${s.startQ} ${s.startYear} – Q${s.endQ} ${s.endYear}`;
  };

  const roadmaps = computed(() => {
    const y = Number(cycle.value);
    return allRoadmaps.value.filter((r) => {
      if (r.discipline !== disciplinesStore.selected) return false;
      const s = spanOf(r);
      return y >= s.startYear && y <= s.endYear;
    });
  });

  const yearItemsOf = (id: string) =>
    itemsOf(id).filter((g) => {
      const b = dueBucket(g.due, cycle.value);
      return b !== 'earlier' && b !== 'later';
    });

  const otherYearCounts = (id: string) => {
    const counts = new Map<string, number>();
    for (const g of itemsOf(id)) {
      const b = dueBucket(g.due, cycle.value);
      if (b !== 'earlier' && b !== 'later') continue;
      const y = String(parseDue(g.due)!.year);
      counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([year, count]) => ({ year, count }));
  };

  /** "2026 DEV 1.2" for items from another year's strategy, else "DEV 1.2". */
  const codeOf = (g: Goal) =>
    [g.cycle !== cycle.value && g.cycle, disciplinesStore.prefixed(g)].filter(Boolean).join(' ');

  interface Column {
    key: string;
    label: string;
    goals: Goal[];
    /** Dashed node: outside the year's quarters. */
    dashed: boolean;
    /** Show each item's due date (when the column alone doesn't say it). */
    showDue: boolean;
  }

  /**
   * The viewed year's four quarters plus undated items; items in other years are summarised as
   * year count links above the route.
   */
  const columnsOf = (id: string): Column[] => {
    const items = itemsOf(id);
    const year = cycle.value;
    const inBucket = (b: string) => items.filter((g) => dueBucket(g.due, year) === b);
    const quarters = (['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => ({
      key: q,
      label: `${q} ${year}`,
      goals: inBucket(q),
      dashed: false,
      showDue: inBucket(q).some((g) => parseDue(g.due)?.precision !== 'quarter'),
    }));
    const none = inBucket('none');
    return [
      ...quarters,
      ...(none.length
        ? [{ key: 'none', label: 'No due date', goals: none, dashed: true, showDue: false }]
        : []),
    ];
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
    @apply bg-background border-primary absolute -start-[8px] top-0 h-3.5 w-3.5 rotate-45 border-2 md:start-0 md:-top-[8px];
  }
</style>
