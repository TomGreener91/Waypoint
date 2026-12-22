<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>Needs attention</h1>
        <p class="page-lede">
          Anything at risk, off track or overdue an update. Slipping projects come first: they hold
          protected days and the roadmap depends on them.
        </p>
      </div>
      <p v-if="loaded && flagged.length" class="text-content-muted font-mono text-xs tracking-wide">
        {{ summary }}
      </p>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load goals: {{ error }}</p>
    <div v-if="!loaded" class="text-content-muted" aria-busy="true">Loading…</div>
    <p v-else-if="flagged.length === 0" class="empty-state">
      Nothing needs attention. Everything active is on track and up to date.
    </p>

    <div v-else class="space-y-10">
      <section v-for="group in groups" :key="group.key" :aria-labelledby="`group-${group.key}`">
        <h2 :id="`group-${group.key}`" class="section-title">
          {{ group.label }} <span class="code">{{ group.goals.length }}</span>
        </h2>
        <p class="text-content-muted -mt-2 mb-3 text-sm">{{ group.hint }}</p>
        <ul class="border-rule border-t">
          <GoalListItem
            v-for="g in group.goals"
            :key="g.id"
            :goal="g"
            :owner-names="g.ownerIds.map((id) => usersById.get(id)?.name ?? 'Unknown').join(', ')"
          />
        </ul>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import GoalListItem from '@/components/goal/GoalListItem.vue';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { Goal } from '@/types/goal';
  import { daysOverdue } from '@/utils/dates';
  import { scheduleHealth } from '@/utils/health';
  import { TYPE } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals, loaded, error } = storeToRefs(goalsStore);
  const { byId: usersById } = storeToRefs(useUsersStore());
  const disciplinesStore = useDisciplinesStore();
  onMounted(() => goalsStore.start());

  const SEVERITY: Partial<Record<Goal['status'], number>> = {
    blocked: 3,
    off_track: 2,
    at_risk: 1,
  };

  // Own status at risk / off track, overdue update (past 5d grace), or schedule health flag.
  const flagged = computed(() =>
    goals.value.filter(
      (g) =>
        disciplinesStore.shows(g) &&
        (g.status in SEVERITY || daysOverdue(g) > 0 || scheduleHealth(g) !== null),
    ),
  );

  const GROUPS = [
    {
      key: 'projects',
      label: 'Projects and research',
      hint: 'Key results with a named owner and protected days.',
      test: (g: Goal) => g.kind === 'key_result' && !!g.type && TYPE[g.type].effort,
    },
    {
      key: 'quick-wins',
      label: 'Other key results',
      hint: 'Quick wins, measures and ongoing practices; they can slide within their quarter.',
      test: (g: Goal) => g.kind === 'key_result' && !(g.type && TYPE[g.type].effort),
    },
    {
      key: 'actions',
      label: 'Actions',
      hint: 'The deliverables the team updates.',
      test: (g: Goal) => g.kind === 'action',
    },
    {
      key: 'direction',
      label: 'Objectives and pillars',
      hint: 'Set by hand, rather than rolled up from below.',
      test: (g: Goal) => g.kind === 'objective' || g.kind === 'pillar',
    },
  ];

  // Worst first within each group.
  const groups = computed(() =>
    GROUPS.map((group) => ({
      ...group,
      goals: flagged.value
        .filter(group.test)
        .sort(
          (a, b) =>
            (SEVERITY[b.status] ?? 0) - (SEVERITY[a.status] ?? 0) ||
            daysOverdue(b) - daysOverdue(a),
        ),
    })).filter((group) => group.goals.length),
  );

  const summary = computed(() => {
    const count = (s: Goal['status']) => flagged.value.filter((g) => g.status === s).length;
    const overdue = flagged.value.filter((g) => daysOverdue(g) > 0).length;
    return [
      count('off_track') && `${count('off_track')} off track`,
      count('at_risk') && `${count('at_risk')} at risk`,
      overdue && `${overdue} overdue`,
    ]
      .filter(Boolean)
      .join(' · ');
  });
</script>
