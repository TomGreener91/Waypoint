import { computed, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { Goal, Team } from '@/types/goal';
import { daysOverdue } from '@/utils/dates';
import { dueBucket } from '@/utils/due';

export const FILTER_KEYS = ['team', 'quarter', 'owner', 'status', 'type', 'tag'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

/** VIEW-2: filters live in the URL query so filtered views can be shared; cancelled goals are hidden by default (GOAL-7). */
export function useGoalFilters(goals: Ref<Goal[]>, year: Ref<string>) {
  const route = useRoute();
  const router = useRouter();

  const filters = computed(() => {
    const out: Partial<Record<FilterKey, string>> = {};
    for (const key of FILTER_KEYS) {
      const v = route.query[key];
      if (typeof v === 'string' && v) out[key] = v;
    }
    return out;
  });
  const showCancelled = computed(() => route.query.cancelled === '1');
  /** Roadmap focus: only items that deliver a roadmap stage (plus their ancestors). */
  const onRoadmap = computed(() => route.query.roadmap === '1');
  const onlyOverdue = computed(() => route.query.overdue === '1');
  const active = computed(
    () => Object.keys(filters.value).length > 0 || onRoadmap.value || onlyOverdue.value,
  );

  /** Sets one filter (empty clears it); replaces history so Back leaves the page. */
  function setFilter(key: FilterKey | 'cancelled' | 'roadmap' | 'overdue', value: string): void {
    void router.replace({ query: { ...route.query, [key]: value || undefined, focus: undefined } });
  }

  function clear(): void {
    void router.replace({ query: {} });
  }

  const matches = (g: Goal) => {
    const f = filters.value;
    return (
      (!f.team || g.teams.includes(f.team as Team)) &&
      (!f.quarter || dueBucket(g.due, year.value) === f.quarter) &&
      (!f.owner || g.ownerIds.includes(f.owner)) &&
      (!f.status || g.rolledUpStatus === f.status) &&
      (!f.tag || g.tags.includes(f.tag)) &&
      (!f.type || g.type === f.type) &&
      (!onRoadmap.value || g.roadmapId !== null) &&
      (!onlyOverdue.value || daysOverdue(g) > 0)
    );
  };

  /** Goals to show: matches plus their ancestors for context, minus cancelled subtrees unless asked. */
  const visibleGoals = computed(() => {
    const byId = new Map(goals.value.map((g) => [g.id, g]));
    const cancelled = new Set(goals.value.filter((g) => g.status === 'cancelled').map((g) => g.id));
    const hidden = (g: Goal) =>
      !showCancelled.value && (cancelled.has(g.id) || g.ancestorIds.some((a) => cancelled.has(a)));
    const keep = new Set<string>();
    for (const g of goals.value) {
      if (hidden(g) || !matches(g)) continue;
      keep.add(g.id);
      if (active.value) g.ancestorIds.forEach((a) => byId.has(a) && keep.add(a));
    }
    return goals.value.filter((g) => keep.has(g.id));
  });

  const tags = computed(() => [...new Set(goals.value.flatMap((g) => g.tags))].sort());
  const ownerIds = computed(() => [...new Set(goals.value.flatMap((g) => g.ownerIds))]);

  return {
    filters,
    showCancelled,
    onRoadmap,
    onlyOverdue,
    active,
    setFilter,
    clear,
    matches,
    visibleGoals,
    tags,
    ownerIds,
  };
}
