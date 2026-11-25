<template>
  <section aria-labelledby="related-heading">
    <h2 id="related-heading" class="section-title">
      Related <span v-if="items.length" class="code">{{ items.length }}</span>
    </h2>
    <p v-if="!items.length" class="text-ink-2 mb-3 text-sm">
      Nothing linked yet. Link work in any discipline or year that this depends on, affects or
      continues, e.g. the Vis items behind an Unreal framework release, or last year's pillar.
    </p>
    <ul v-else class="border-rule mb-3 border-t">
      <li v-for="r in items" :key="r.id" class="border-rule flex items-center gap-3 border-b py-2">
        <span class="code w-28 shrink-0 text-xs">{{ label(r) }}</span>
        <RouterLink
          :to="{ name: 'goal', params: { id: r.id } }"
          class="text-ink min-w-0 flex-1 truncate hover:underline"
        >
          {{ r.title }}
        </RouterLink>
        <span class="tag hidden sm:inline-flex">{{ KIND_LABELS[r.kind] }}</span>
        <span class="hidden w-24 shrink-0 sm:inline"
          ><StatusChip :status="r.rolledUpStatus"
        /></span>
        <button
          type="button"
          class="btn-icon"
          :aria-label="`Unlink ${r.title}`"
          :disabled="busy"
          @click="unlink(r)"
        >
          <AppIcon name="x" :size="14" />
        </button>
      </li>
    </ul>

    <div class="max-w-xl">
      <label for="related-search" class="sr-only">Link a related item</label>
      <input
        id="related-search"
        v-model="query"
        class="field-input"
        type="search"
        autocomplete="off"
        :placeholder="`Link a related item: search by title or number, e.g. 1.1, VIS 2.1 or ${Number(goal.cycle) + 1} DEV 1`"
        :disabled="busy || items.length >= MAX"
        @keydown.enter.prevent="matches[0] && link(matches[0])"
      />
      <ul
        v-if="matches.length"
        class="border-rule bg-sheet mt-1 max-h-72 overflow-y-auto rounded-[5px] border"
      >
        <li v-for="m in matches" :key="m.id">
          <button
            type="button"
            class="hover:bg-ink/5 flex w-full items-center gap-3 px-3 py-2 text-start text-sm"
            :disabled="busy"
            @click="link(m)"
          >
            <span class="code w-28 shrink-0 text-xs">{{ m.cycle }} {{ prefixed(m) }}</span>
            <span class="text-ink min-w-0 flex-1 truncate">{{ m.title }}</span>
            <span class="tag">{{ KIND_LABELS[m.kind] }}</span>
          </button>
        </li>
      </ul>
      <p v-else-if="query.trim()" class="field-hint">No match.</p>
      <p v-if="items.length >= MAX" class="field-hint">Up to {{ MAX }} related items.</p>
    </div>
    <p v-if="error" class="field-error" role="alert">Couldn't save: {{ error }}</p>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { addRelated, removeRelated } from '@/services/goals.service';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import type { Goal } from '@/types/goal';
  import { errorMessage } from '@/utils/errors';
  import { KIND_LABELS } from '@/utils/hierarchy';

  const props = defineProps<{ goal: Goal }>();

  // Matches firestore.rules (relatedIds ≤ 20).
  const MAX = 20;
  // The goal's own year and its neighbours are loaded, so links can cross years (YEAR-3).
  const { all, byId, related } = storeToRefs(useGoalsStore());
  const { prefixed } = useDisciplinesStore();

  /** "VIS 2.1", or "2028 DEV 1.2" for an item in another year. */
  const label = (g: Goal) =>
    [g.cycle !== props.goal.cycle && g.cycle, prefixed(g)].filter(Boolean).join(' ');

  // Its own year first, then by year; "DEV 2.3" before "DEV 2.10", disciplines together.
  const byNumber = (a: Goal, b: Goal) =>
    Number(a.cycle !== props.goal.cycle) - Number(b.cycle !== props.goal.cycle) ||
    a.cycle.localeCompare(b.cycle) ||
    prefixed(a).localeCompare(prefixed(b), undefined, { numeric: true });

  const items = computed(() =>
    (related.value.get(props.goal.id) ?? [])
      .map((id) => byId.value.get(id))
      .filter((g): g is Goal => !!g)
      .sort(byNumber),
  );

  const query = ref('');
  /** Up to 12 candidates matching all search tokens across year, discipline, number and title. */
  const matches = computed(() => {
    const tokens = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const taken = new Set([props.goal.id, ...items.value.map((g) => g.id)]);
    return all.value
      .filter((g) => {
        if (taken.has(g.id) || g.status === 'cancelled') return false;
        const disc = prefixed(g).toLowerCase();
        const code = g.code.toLowerCase();
        const title = g.title.toLowerCase();
        return tokens.every(
          (t) =>
            g.cycle.startsWith(t) || code.startsWith(t) || disc.startsWith(t) || title.includes(t),
        );
      })
      .sort((a, b) => byNumber(a, b))
      .slice(0, 12);
  });

  const busy = ref(false);
  const error = ref<string | null>(null);

  async function run(action: () => Promise<void>): Promise<void> {
    busy.value = true;
    error.value = null;
    try {
      await action();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = false;
    }
  }

  const link = (other: Goal) =>
    run(async () => {
      await addRelated(props.goal, other.id);
      query.value = '';
    });
  const unlink = (other: Goal) => run(() => removeRelated(props.goal, other));
</script>
