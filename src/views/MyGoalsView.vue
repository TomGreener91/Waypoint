<template>
  <section class="page max-w-6xl">
    <header class="page-head">
      <div>
        <h1>My goals</h1>
        <p class="page-lede">Everything you own or contribute to, soonest update first.</p>
      </div>
      <p
        v-if="overdueCount"
        class="text-status-bad flex items-center gap-1.5 text-sm font-medium"
        role="status"
      >
        <AppIcon name="triangle-alert" :size="14" />
        {{ overdueCount }} update{{ overdueCount === 1 ? '' : 's' }} overdue
      </p>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load goals: {{ error }}</p>
    <div v-if="!loaded" class="text-ink-2" aria-busy="true">Loading…</div>
    <p v-else-if="mine.length === 0" class="empty-state">
      You don't own or contribute to anything in {{ cycle }} yet. Add yourself as an owner or
      contributor from any item's edit form.
    </p>
    <ul v-else class="border-rule border-t">
      <GoalListItem
        v-for="g in mine"
        :key="g.id"
        :goal="g"
        :note="uid && g.ownerIds.includes(uid) ? 'Owner' : 'Contributor'"
      />
    </ul>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import GoalListItem from '@/components/goal/GoalListItem.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { daysOverdue } from '@/utils/dates';
  import { compareGoals } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals, loaded, error, cycle } = storeToRefs(goalsStore);
  const { uid } = storeToRefs(useAuthStore());
  const disciplinesStore = useDisciplinesStore();
  onMounted(() => goalsStore.start());

  // VIEW-5: cancelled goals drop out; goals without a due date sort last, in outline order.
  const mine = computed(() =>
    goals.value
      .filter(
        (g) =>
          g.status !== 'cancelled' &&
          disciplinesStore.shows(g) &&
          uid.value !== null &&
          (g.ownerIds.includes(uid.value) || g.contributorIds.includes(uid.value)),
      )
      .sort(
        (a, b) =>
          (a.nextUpdateDue?.toMillis() ?? Infinity) - (b.nextUpdateDue?.toMillis() ?? Infinity) ||
          compareGoals(a, b),
      ),
  );
  const overdueCount = computed(() => mine.value.filter((g) => daysOverdue(g) > 0).length);
</script>
