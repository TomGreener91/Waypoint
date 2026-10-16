<template>
  <section class="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
    <h1 class="text-2xl md:text-3xl">My goals</h1>
    <p class="muted mt-1">Goals you own or contribute to, soonest update first.</p>

    <p v-if="error" class="alert-error mt-4" role="alert">Couldn't load goals: {{ error }}</p>
    <div v-if="!loaded" class="card mt-6" aria-busy="true">Loading…</div>
    <p v-else-if="mine.length === 0" class="card mt-6 text-center">
      You don't own or contribute to any goals in {{ cycle }} yet.
    </p>
    <div v-else class="card mt-6">
      <p v-if="overdueCount" class="text-status-bad mb-2 text-sm font-medium" role="status">
        {{ overdueCount }} update{{ overdueCount === 1 ? '' : 's' }} overdue
      </p>
      <ul class="divide-y divide-black/10 dark:divide-white/10">
        <GoalListItem
          v-for="g in mine"
          :key="g.id"
          :goal="g"
          :note="uid && g.ownerIds.includes(uid) ? 'Owner' : 'Contributor'"
        />
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import GoalListItem from '@/components/goal/GoalListItem.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { daysOverdue } from '@/utils/dates';

  const goalsStore = useGoalsStore();
  const { goals, loaded, error, cycle } = storeToRefs(goalsStore);
  const { uid } = storeToRefs(useAuthStore());
  onMounted(() => goalsStore.start());

  // VIEW-5: cancelled goals drop out; goals without a due date sort last.
  const mine = computed(() =>
    goals.value
      .filter(
        (g) =>
          g.status !== 'cancelled' &&
          uid.value !== null &&
          (g.ownerIds.includes(uid.value) || g.contributorIds.includes(uid.value)),
      )
      .sort(
        (a, b) =>
          (a.nextUpdateDue?.toMillis() ?? Infinity) - (b.nextUpdateDue?.toMillis() ?? Infinity),
      ),
  );
  const overdueCount = computed(() => mine.value.filter((g) => daysOverdue(g) > 0).length);
</script>
