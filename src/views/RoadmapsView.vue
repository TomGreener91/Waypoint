<template>
  <section class="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl md:text-3xl">Roadmaps</h1>
        <p class="muted mt-1">
          Each roadmap moves in stages. Strategy items link to the stage they deliver.
        </p>
      </div>
      <RouterLink v-if="isAdmin" class="btn-action" :to="{ name: 'roadmap-new' }">
        <AppIcon name="plus" /> New roadmap
      </RouterLink>
    </div>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load roadmaps: {{ error }}</p>
    <div v-if="!loaded" class="card" aria-busy="true">Loading…</div>
    <p v-else-if="!roadmaps.length" class="card text-center">
      No roadmaps yet.{{ isAdmin ? ' Add one, or load them with npm run seed.' : '' }}
    </p>

    <div v-else class="space-y-10">
      <section
        v-for="r in roadmaps"
        :id="r.id"
        :key="r.id"
        :aria-labelledby="`roadmap-${r.id}`"
        class="scroll-mt-20"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 :id="`roadmap-${r.id}`" class="text-xl md:text-2xl">{{ r.title }}</h2>
            <p v-if="r.description" class="text-text-main mt-1 whitespace-pre-line">
              {{ r.description }}
            </p>
            <p class="muted mt-1 text-sm">
              Owned by {{ r.ownerIds.map((id) => usersById.get(id)?.name ?? 'Unknown').join(', ') }}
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

        <ol class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <li v-for="s in r.stages" :key="s.id" class="card flex flex-col gap-3">
            <div>
              <p class="muted text-xs font-medium tracking-wide uppercase">
                {{ s.horizon ? HORIZON_LABELS[s.horizon] : 'Stage' }}
              </p>
              <h3 class="text-lg md:text-lg">{{ s.name }}</h3>
              <p v-if="s.description" class="text-text-main mt-1 text-sm whitespace-pre-line">
                {{ s.description }}
              </p>
            </div>
            <div v-if="s.items.length">
              <h4 class="field-label">What this stage delivers</h4>
              <ul class="space-y-1 text-sm">
                <li v-for="(item, i) in s.items" :key="i">
                  <span class="text-text-main">{{ item.title }}</span>
                  <span v-if="item.notes" class="muted"> · {{ item.notes }}</span>
                </li>
              </ul>
            </div>
            <div class="mt-auto border-t border-black/10 pt-3 dark:border-white/10">
              <h4 class="field-label">Strategy items</h4>
              <ul v-if="linked(r.id, s.id).length" class="space-y-1.5 text-sm">
                <li
                  v-for="g in linked(r.id, s.id)"
                  :key="g.id"
                  class="flex items-center justify-between gap-2"
                >
                  <RouterLink
                    :to="{ name: 'goal', params: { id: g.id } }"
                    class="text-primary min-w-0 truncate hover:underline"
                  >
                    {{ g.title }}
                  </RouterLink>
                  <StatusChip :status="g.rolledUpStatus" />
                </li>
              </ul>
              <p v-else class="muted text-sm">No strategy item links to this stage yet.</p>
            </div>
          </li>
        </ol>
      </section>
    </div>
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
  import type { Roadmap } from '@/types/goal';
  import { HORIZON_LABELS } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals } = storeToRefs(goalsStore);
  const { sorted: roadmaps, loaded, error } = storeToRefs(useRoadmapsStore());
  const { byId: usersById } = storeToRefs(useUsersStore());
  const { uid, isAdmin } = storeToRefs(useAuthStore());
  onMounted(() => goalsStore.start());

  const canEditRoadmap = (r: Roadmap) =>
    isAdmin.value || (uid.value !== null && r.ownerIds.includes(uid.value));

  /** Strategy items that deliver one stage (cancelled ones drop out). */
  const linked = (roadmapId: string, stageId: string) =>
    goals.value.filter(
      (g) =>
        g.status !== 'cancelled' &&
        g.roadmapLinks.some((l) => l.roadmapId === roadmapId && l.stageId === stageId),
    );
</script>
