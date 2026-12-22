<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>
          Strategy <span class="text-content-muted font-normal">{{ cycle }}</span>
        </h1>
        <p class="page-lede">
          Each discipline runs its own strategy, from pillars down to actions. Pick one to work in;
          related items link the disciplines together.
        </p>
      </div>
      <RouterLink class="btn-quiet" :to="{ name: 'disciplines' }">
        <AppIcon name="pencil" /> Manage disciplines
      </RouterLink>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load: {{ error }}</p>
    <div v-if="!loaded || !disciplinesLoaded" class="text-content-muted" aria-busy="true">
      Loading…
    </div>

    <ol v-else class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      <li v-for="s in summaries" :key="s.discipline.id" class="flex">
        <article
          class="border-content group hover:bg-content/[0.03] relative flex w-full flex-col gap-4 border-t-2 pt-4 pb-2"
        >
          <header class="flex items-baseline gap-3">
            <span class="tag">{{ s.discipline.short }}</span>
            <h2 class="text-2xl">
              <!-- The whole card opens the discipline; the title carries the link for screen readers. -->
              <RouterLink
                :to="{ name: 'tree', params: { year: cycle, discipline: s.discipline.id } }"
                class="group-hover:underline after:absolute after:inset-0"
              >
                {{ s.discipline.name }}
              </RouterLink>
            </h2>
          </header>

          <template v-if="s.pillars">
            <p class="text-content-muted font-mono text-xs tracking-wide">{{ s.counts }}</p>
            <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
              <StatusChip :status="s.status" />
              <span class="w-48"
                ><ProgressBar :value="s.progress" :label="`${s.discipline.name} progress`" wide
              /></span>
            </div>
            <ul class="text-content-muted space-y-1 text-sm">
              <li v-if="s.attention" class="text-warning flex items-center gap-1.5">
                <AppIcon name="triangle-alert" :size="13" />
                {{ s.attention }} need{{ s.attention === 1 ? 's' : '' }} attention
              </li>
              <li v-if="s.roadmaps">{{ s.roadmaps }} roadmap{{ s.roadmaps === 1 ? '' : 's' }}</li>
              <li v-for="l in s.links" :key="l.short" class="flex items-center gap-1.5">
                <AppIcon name="link" :size="13" />
                {{ l.count }} related to {{ l.short }}
              </li>
            </ul>
          </template>
          <p v-else class="text-content-muted text-sm">
            No strategy yet. Open it to add the first pillar.
          </p>
        </article>
      </li>

      <li class="flex">
        <RouterLink
          :to="{ name: 'disciplines' }"
          class="empty-state hover:border-content-muted hover:text-content flex w-full flex-col items-center justify-center gap-2"
        >
          <AppIcon name="plus" />
          Add a discipline
        </RouterLink>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import ProgressBar from '@/components/goal/ProgressBar.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import type { Goal, Status } from '@/types/goal';
  import { daysOverdue } from '@/utils/dates';
  import { LEVELS } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals, byId, related, cycle, loaded, error } = storeToRefs(goalsStore);
  const {
    sorted: disciplines,
    byId: disciplinesById,
    loaded: disciplinesLoaded,
  } = storeToRefs(useDisciplinesStore());
  const { roadmaps } = storeToRefs(useRoadmapsStore());
  onMounted(() => goalsStore.start());

  const SEVERITY: Record<Status, number> = {
    blocked: 4,
    off_track: 3,
    at_risk: 2,
    on_track: 1,
    done: 0,
    paused: 0,
    cancelled: 0,
  };

  /** One card per discipline: size, overall status and progress, and what links it to others. */
  const summaries = computed(() =>
    disciplines.value.map((discipline) => {
      const mine = goals.value.filter(
        (g) => g.discipline === discipline.id && g.status !== 'cancelled',
      );
      const pillars = mine.filter((g) => g.kind === 'pillar');
      const progresses = pillars.map((p) => p.progress).filter((p): p is number => p !== null);
      const status = pillars.reduce<Status>(
        (worst, p) => (SEVERITY[p.rolledUpStatus] > SEVERITY[worst] ? p.rolledUpStatus : worst),
        'on_track',
      );
      // Related items in other disciplines, counted per discipline.
      const links = new Map<string, number>();
      for (const g of mine) {
        for (const id of related.value.get(g.id) ?? []) {
          const other: Goal | undefined = byId.value.get(id);
          if (other?.discipline && other.discipline !== discipline.id) {
            links.set(other.discipline, (links.get(other.discipline) ?? 0) + 1);
          }
        }
      }
      return {
        discipline,
        pillars: pillars.length,
        counts: LEVELS.map((l) => {
          const n = mine.filter((g) => g.kind === l.kind).length;
          return n ? `${n} ${(n === 1 ? l.label : l.plural).toLowerCase()}` : null;
        })
          .filter(Boolean)
          .join(' · '),
        status,
        progress: progresses.length
          ? progresses.reduce((a, b) => a + b, 0) / progresses.length
          : null,
        attention: mine.filter(
          (g) => g.status === 'at_risk' || g.status === 'off_track' || daysOverdue(g) > 0,
        ).length,
        roadmaps: roadmaps.value.filter((r) => r.discipline === discipline.id).length,
        links: [...links].map(([id, count]) => ({
          short: disciplinesById.value.get(id)?.short ?? id,
          count,
        })),
      };
    }),
  );
</script>
