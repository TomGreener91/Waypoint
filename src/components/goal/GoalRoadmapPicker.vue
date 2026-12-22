<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <label for="roadmap-search" class="sr-only">Search roadmaps</label>
        <input
          id="roadmap-search"
          v-model="query"
          type="search"
          class="field-input"
          placeholder="Search roadmaps…"
        />
      </div>
      <label class="checkbox-row shrink-0">
        <input v-model="showAll" type="checkbox" />
        All years &amp; disciplines
      </label>
    </div>

    <div class="grid max-h-80 gap-2 overflow-y-auto pe-1">
      <label class="choice-card">
        <input v-model="model" type="radio" name="roadmap" value="" class="sr-only" />
        <span class="choice-card-title">Not on a roadmap</span>
      </label>

      <template v-for="group in groups" :key="group.label">
        <p class="text-content-muted mt-2 font-mono text-[0.6875rem] tracking-wide uppercase">
          {{ group.label }}
        </p>
        <label v-for="r in group.roadmaps" :key="r.id" class="choice-card">
          <input v-model="model" type="radio" name="roadmap" :value="r.id" class="sr-only" />
          <span class="choice-card-title">
            {{ r.title }}
            <span class="text-content-muted ms-1.5 font-mono text-xs font-normal">{{
              r.cycle
            }}</span>
          </span>
          <span v-if="r.description" class="choice-card-hint line-clamp-1">
            {{ r.description }}
          </span>
        </label>
      </template>

      <p v-if="!groups.length" class="text-content-muted py-4 text-center text-sm">
        No matching roadmaps.
        <button
          v-if="!showAll"
          type="button"
          class="text-primary-ink underline"
          @click="showAll = true"
        >
          Show all years &amp; disciplines
        </button>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import type { Goal, Roadmap } from '@/types/goal';
  import { parseDue } from '@/utils/due';

  const props = defineProps<{ goal: Goal }>();
  const model = defineModel<string>({ required: true });

  const query = ref('');
  const showAll = ref(false);

  const { sorted: roadmaps } = storeToRefs(useRoadmapsStore());
  const { sorted: disciplines, byId: disciplineById } = storeToRefs(useDisciplinesStore());

  const targetYear = computed(() => {
    const due = parseDue(props.goal.due);
    return due ? String(due.year) : props.goal.cycle;
  });

  const filtered = computed(() => {
    const q = query.value.trim().toLowerCase();
    return roadmaps.value.filter((r) => {
      if (
        q &&
        !(r.title ?? '').toLowerCase().includes(q) &&
        !(r.description ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (showAll.value || r.id === model.value) return true;
      return (
        r.discipline === props.goal.discipline &&
        (r.cycle === targetYear.value || r.cycle === props.goal.cycle)
      );
    });
  });

  const groups = computed(() => {
    const byDisc = new Map<string, Roadmap[]>();
    for (const r of filtered.value) {
      byDisc.set(r.discipline, [...(byDisc.get(r.discipline) ?? []), r]);
    }
    const order = [
      ...(props.goal.discipline ? [props.goal.discipline] : []),
      ...disciplines.value.map((d) => d.id).filter((id) => id !== props.goal.discipline),
    ];
    return order
      .map((id) => ({
        label: disciplineById.value.get(id)?.name ?? id,
        roadmaps: byDisc.get(id) ?? [],
      }))
      .filter((g) => g.roadmaps.length > 0);
  });
</script>
