<template>
  <section class="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
    <h1 class="text-2xl md:text-3xl">Needs attention</h1>
    <p class="muted mt-1">
      Goals that are at risk, off track or overdue an update, grouped by owner.
    </p>

    <p v-if="error" class="alert-error mt-4" role="alert">Couldn't load goals: {{ error }}</p>
    <div v-if="!loaded" class="card mt-6" aria-busy="true">Loading…</div>
    <p v-else-if="groups.length === 0" class="card mt-6 text-center">
      Nothing needs attention. Everything active is on track and up to date.
    </p>

    <div v-else class="mt-6 space-y-6">
      <section
        v-for="group in groups"
        :key="group.ownerId"
        class="card"
        :aria-labelledby="`owner-${group.ownerId}`"
      >
        <h2 :id="`owner-${group.ownerId}`" class="flex items-center gap-2 text-lg md:text-xl">
          <UserAvatar :user="usersById.get(group.ownerId)" size="md" decorative />
          {{ usersById.get(group.ownerId)?.name ?? 'Unknown owner' }}
          <span class="muted text-sm font-normal">({{ group.goals.length }})</span>
        </h2>
        <ul class="mt-2 divide-y divide-black/10 dark:divide-white/10">
          <GoalListItem v-for="g in group.goals" :key="g.id" :goal="g" />
        </ul>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import UserAvatar from '@/components/UserAvatar.vue';
  import GoalListItem from '@/components/goal/GoalListItem.vue';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { Goal } from '@/types/goal';
  import { daysOverdue } from '@/utils/dates';

  const goalsStore = useGoalsStore();
  const { goals, loaded, error } = storeToRefs(goalsStore);
  const { byId: usersById } = storeToRefs(useUsersStore());
  onMounted(() => goalsStore.start());

  const SEVERITY: Partial<Record<Goal['status'], number>> = { off_track: 2, at_risk: 1 };

  // VIEW-4: own status at risk / off track, or an overdue update; worst first within each owner.
  const groups = computed(() => {
    const flagged = goals.value.filter((g) => g.status in SEVERITY || daysOverdue(g) > 0);
    const byOwner = new Map<string, Goal[]>();
    // A co-owned goal appears under each of its owners.
    for (const g of flagged) {
      for (const id of g.ownerIds) byOwner.set(id, [...(byOwner.get(id) ?? []), g]);
    }
    return [...byOwner]
      .map(([ownerId, list]) => ({
        ownerId,
        goals: list.sort(
          (a, b) =>
            (SEVERITY[b.status] ?? 0) - (SEVERITY[a.status] ?? 0) ||
            daysOverdue(b) - daysOverdue(a),
        ),
      }))
      .sort((a, b) =>
        (usersById.value.get(a.ownerId)?.name ?? '').localeCompare(
          usersById.value.get(b.ownerId)?.name ?? '',
        ),
      );
  });
</script>
