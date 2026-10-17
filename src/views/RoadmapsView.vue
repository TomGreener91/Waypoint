<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>Roadmaps</h1>
        <p class="page-lede">
          Where the work is heading, stage by stage. Strategy items link to the stage they deliver,
          so progress on the tree moves the route along.
        </p>
      </div>
      <RouterLink v-if="isAdmin" class="btn-action" :to="{ name: 'roadmap-new' }">
        <AppIcon name="plus" /> New roadmap
      </RouterLink>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load roadmaps: {{ error }}</p>
    <div v-if="!loaded" class="text-ink-2" aria-busy="true">Loading…</div>
    <p v-else-if="!roadmaps.length" class="empty-state">
      No roadmaps yet.{{ isAdmin ? ' Add one, or load them with npm run seed.' : '' }}
    </p>

    <template v-else>
      <nav v-if="roadmaps.length > 1" aria-label="Roadmaps on this page" class="mb-10">
        <ul class="flex flex-wrap gap-2">
          <li v-for="r in roadmaps" :key="r.id">
            <a :href="`#${r.id}`" class="btn-quiet">
              {{ r.title }}
              <span class="code text-xs">{{ r.stages.length }}</span>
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
                {{ linkedCount(r) }} strategy item{{ linkedCount(r) === 1 ? '' : 's' }} linked
              </p>
            </div>
            <RouterLink
              v-if="canEditRoadmap(r)"
              class="btn-quiet"
              :to="{ name: 'roadmap-edit', params: { id: r.id } }"
            >
              <AppIcon name="pencil" /> Edit<span class="sr-only"> {{ r.title }}</span>
            </RouterLink>
          </div>

          <ol class="route mt-8">
            <li v-for="(s, i) in r.stages" :key="s.id" class="route-stage">
              <span class="route-node" :class="NODE[s.horizon ?? 'none']" aria-hidden="true"></span>
              <p class="flex items-center gap-2">
                <span class="code text-xs">{{ String(i + 1).padStart(2, '0') }}</span>
                <span v-if="s.horizon" class="tag" :class="s.horizon === 'now' ? 'tag-now' : ''">
                  {{ HORIZON_LABELS[s.horizon] }}
                </span>
              </p>
              <h3 class="font-display mt-2 text-lg leading-tight">{{ s.name }}</h3>
              <p v-if="s.description" class="text-ink-2 mt-1 text-sm whitespace-pre-line">
                {{ s.description }}
              </p>

              <ul v-if="s.items.length" class="mt-4 space-y-1.5 text-sm">
                <li v-for="(item, j) in s.items" :key="j" class="flex gap-2">
                  <span
                    class="bg-ink-3 mt-[0.55em] h-1 w-1 shrink-0 rotate-45"
                    aria-hidden="true"
                  ></span>
                  <span>
                    <span class="text-ink">{{ item.title }}</span>
                    <span v-if="item.notes" class="text-ink-2 block text-xs">{{ item.notes }}</span>
                  </span>
                </li>
              </ul>

              <div v-if="linked(r.id, s.id).length" class="border-rule mt-4 border-t pt-3">
                <h4
                  class="text-ink-2 mb-2 font-mono text-[0.6875rem] font-normal tracking-wide uppercase"
                >
                  Delivered by
                </h4>
                <ul class="space-y-2 text-sm">
                  <li v-for="g in linked(r.id, s.id)" :key="g.id">
                    <RouterLink
                      :to="{ name: 'goal', params: { id: g.id } }"
                      class="group flex items-baseline gap-2"
                    >
                      <span v-if="g.code" class="code shrink-0 text-xs">{{ g.code }}</span>
                      <span class="text-ink min-w-0 flex-1 group-hover:underline">{{
                        g.title
                      }}</span>
                    </RouterLink>
                    <span class="mt-1 flex items-center gap-3" :class="g.code ? 'ps-11' : ''">
                      <StatusChip :status="g.rolledUpStatus" />
                      <span class="code text-xs">{{
                        g.progress === null ? '–' : `${Math.round(g.progress)}%`
                      }}</span>
                    </span>
                  </li>
                </ul>
              </div>
            </li>
          </ol>
        </section>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { Horizon, Roadmap } from '@/types/goal';
  import { compareGoals, HORIZON_LABELS } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals } = storeToRefs(goalsStore);
  const { sorted: roadmaps, loaded, error } = storeToRefs(useRoadmapsStore());
  const { byId: usersById } = storeToRefs(useUsersStore());
  const { uid, isAdmin } = storeToRefs(useAuthStore());
  onMounted(() => goalsStore.start());

  // Waypoint markers: filled for what's happening now, outlined for what's coming.
  const NODE: Record<Horizon | 'none', string> = {
    now: 'bg-accent border-accent',
    next: 'bg-paper border-accent',
    later: 'bg-paper border-ink-2',
    none: 'bg-paper border-rule-strong border-dashed',
  };

  const canEditRoadmap = (r: Roadmap) =>
    isAdmin.value || (uid.value !== null && r.ownerIds.includes(uid.value));

  /** Strategy items that deliver one stage (cancelled ones drop out). */
  const linked = (roadmapId: string, stageId: string) =>
    goals.value
      .filter(
        (g) =>
          g.status !== 'cancelled' &&
          g.roadmapLinks.some((l) => l.roadmapId === roadmapId && l.stageId === stageId),
      )
      .sort(compareGoals);

  const linkedCount = (r: Roadmap) =>
    goals.value.filter(
      (g) => g.status !== 'cancelled' && g.roadmapLinks.some((l) => l.roadmapId === r.id),
    ).length;
</script>

<style>
  @reference '../assets/main.css';

  /* Stages run left to right along a dashed route; on small screens the route runs down. */
  .route {
    @apply grid gap-x-8 md:auto-cols-[minmax(15rem,1fr)] md:grid-flow-col md:overflow-x-auto md:pt-2 md:pb-2;
  }

  .route-stage {
    @apply border-rule-strong relative border-s-2 border-dashed ps-6 pb-10 md:border-s-0 md:border-t-2 md:ps-0 md:pt-6 md:pb-0;
  }

  .route-stage:last-child {
    @apply pb-0;
  }

  .route-node {
    @apply absolute -start-[8px] top-0 h-3.5 w-3.5 rotate-45 border-2 md:start-0 md:-top-[8px];
  }

  .tag-now {
    @apply border-accent text-accent-ink;
  }
</style>
