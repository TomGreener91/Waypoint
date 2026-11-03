<template>
  <section :aria-labelledby="embedded ? undefined : 'related-heading'">
    <h2 v-if="!embedded" id="related-heading" class="section-title">
      Related <span v-if="items.length" class="code">{{ items.length }}</span>
    </h2>
    <p v-else class="field-hint mb-3">
      Links save as you add or remove them, separately from Save changes.
    </p>
    <p v-if="!items.length" class="text-ink-2 mb-3 text-sm">
      Nothing linked yet. Link work in any discipline that this depends on or affects, e.g. the Vis
      items behind an Unreal framework release.
    </p>
    <ul v-else class="border-rule mb-3 border-t">
      <li v-for="r in items" :key="r.id" class="border-rule flex items-center gap-3 border-b py-2">
        <span class="code w-24 shrink-0 text-xs">{{ prefixed(r) }}</span>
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
        placeholder="Link a related item: search by title or number, e.g. VIS 2.1"
        :disabled="busy || items.length >= MAX"
        @keydown.enter.prevent="matches[0] && link(matches[0])"
      />
      <ul v-if="matches.length" class="border-rule bg-sheet mt-1 rounded-[5px] border">
        <li v-for="m in matches" :key="m.id">
          <button
            type="button"
            class="hover:bg-ink/5 flex w-full items-center gap-3 px-3 py-2 text-start text-sm"
            :disabled="busy"
            @click="link(m)"
          >
            <span class="code w-24 shrink-0 text-xs">{{ prefixed(m) }}</span>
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

  const props = defineProps<{
    goal: Goal;
    /** Inside the edit form: its section supplies the heading. */
    embedded?: boolean;
  }>();

  // Matches firestore.rules (relatedIds ≤ 20).
  const MAX = 20;
  const { goals, byId, related } = storeToRefs(useGoalsStore());
  const { prefixed } = useDisciplinesStore();

  // "DEV 2.3" before "DEV 2.10", disciplines together.
  const byNumber = (a: Goal, b: Goal) =>
    prefixed(a).localeCompare(prefixed(b), undefined, { numeric: true });

  const items = computed(() =>
    (related.value.get(props.goal.id) ?? [])
      .map((id) => byId.value.get(id))
      .filter((g): g is Goal => !!g)
      .sort(byNumber),
  );

  const query = ref('');
  /** Up to 8 candidates by title or number ("VIS 2.1"), excluding itself and existing links. */
  const matches = computed(() => {
    const q = query.value.trim().toLowerCase();
    if (!q) return [];
    const taken = new Set([props.goal.id, ...items.value.map((g) => g.id)]);
    return goals.value
      .filter(
        (g) =>
          !taken.has(g.id) &&
          g.status !== 'cancelled' &&
          (g.title.toLowerCase().includes(q) || prefixed(g).toLowerCase().startsWith(q)),
      )
      .sort((a, b) => byNumber(a, b))
      .slice(0, 8);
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
