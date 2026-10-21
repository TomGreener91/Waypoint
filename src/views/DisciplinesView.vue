<template>
  <section class="page max-w-4xl">
    <header class="page-head">
      <div>
        <h1>Disciplines</h1>
        <p class="page-lede">
          Each discipline has its own strategy: pillars down to actions. Add a discipline when
          another team joins; items in different disciplines can be linked as related.
        </p>
      </div>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load: {{ error }}</p>

    <section aria-labelledby="list-heading" class="mb-10">
      <h2 id="list-heading" class="section-title">Current</h2>
      <p v-if="!disciplines.length" class="empty-state">No disciplines yet. Add the first below.</p>
      <ul v-else class="border-rule border-t">
        <li
          v-for="d in disciplines"
          :key="d.id"
          class="border-rule grid items-end gap-3 border-b py-3 sm:grid-cols-[1fr_7rem_auto_auto]"
        >
          <div>
            <label :for="`name-${d.id}`" class="field-label">Name</label>
            <input
              :id="`name-${d.id}`"
              v-model="drafts[d.id]!.name"
              class="field-input"
              maxlength="40"
            />
          </div>
          <div>
            <label :for="`short-${d.id}`" class="field-label">Prefix</label>
            <input
              :id="`short-${d.id}`"
              v-model="drafts[d.id]!.short"
              class="field-input font-mono uppercase"
              maxlength="6"
            />
          </div>
          <span class="code pb-2 text-xs">{{ pillarCount(d.id) }} pillars</span>
          <button
            type="button"
            class="btn-quiet"
            :disabled="busy || !changed(d.id)"
            @click="rename(d.id)"
          >
            Save<span class="sr-only"> {{ d.name }}</span>
          </button>
        </li>
      </ul>
    </section>

    <form class="card max-w-xl space-y-4" novalidate @submit.prevent="add">
      <h2 class="section-title mb-0">Add a discipline</h2>
      <div class="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <div>
          <label for="new-name" class="field-label">Name</label>
          <input
            id="new-name"
            v-model="name"
            class="field-input"
            maxlength="40"
            placeholder="e.g. Motion"
          />
        </div>
        <div>
          <label for="new-short" class="field-label">Prefix</label>
          <input
            id="new-short"
            v-model="short"
            class="field-input font-mono uppercase"
            maxlength="6"
            placeholder="MOT"
            aria-describedby="new-short-hint"
          />
        </div>
      </div>
      <p id="new-short-hint" class="field-hint">
        The prefix appears before outline numbers when disciplines are mixed, e.g. MOT 2.1.
      </p>
      <p v-if="formError" class="field-error" role="alert">{{ formError }}</p>
      <button type="submit" class="btn-action" :disabled="busy">
        <AppIcon name="plus" /> Add discipline
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">
  import { reactive, ref, watch } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import { saveDiscipline } from '@/services/disciplines.service';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { errorMessage } from '@/utils/errors';

  const disciplinesStore = useDisciplinesStore();
  const { sorted: disciplines, byId, error } = storeToRefs(disciplinesStore);
  const { goals } = storeToRefs(useGoalsStore());
  useGoalsStore().start();

  // Editable copies of each discipline's name and prefix.
  const drafts = reactive<Record<string, { name: string; short: string }>>({});
  watch(
    disciplines,
    (list) => {
      for (const d of list) drafts[d.id] ??= { name: d.name, short: d.short };
    },
    { immediate: true },
  );

  const pillarCount = (id: string) =>
    goals.value.filter((g) => g.kind === 'pillar' && g.discipline === id).length;
  const changed = (id: string) => {
    const d = byId.value.get(id);
    const draft = drafts[id];
    return (
      !!d &&
      !!draft &&
      (draft.name.trim() !== d.name || draft.short.trim().toUpperCase() !== d.short)
    );
  };

  const busy = ref(false);
  const formError = ref<string | null>(null);
  const name = ref('');
  const short = ref('');

  async function run(action: () => Promise<void>): Promise<void> {
    busy.value = true;
    formError.value = null;
    try {
      await action();
    } catch (e) {
      formError.value = `Couldn't save: ${errorMessage(e)}`;
    } finally {
      busy.value = false;
    }
  }

  /** Saves a new name or prefix (the id never changes, so pillars keep pointing at it). */
  const rename = (id: string) =>
    run(async () => {
      const d = byId.value.get(id);
      const draft = drafts[id];
      if (!d || !draft?.name.trim() || !draft.short.trim()) {
        formError.value = 'A discipline needs a name and a prefix.';
        return;
      }
      await saveDiscipline(id, {
        name: draft.name.trim(),
        short: draft.short.trim().toUpperCase(),
        order: d.order,
      });
    });

  /** Adds a discipline at the end of the switcher; its id is the prefix in lower case. */
  const add = () =>
    run(async () => {
      const prefix = short.value.trim().toUpperCase();
      const id = prefix.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!name.value.trim() || !id) {
        formError.value = 'Enter a name and a prefix (letters or numbers).';
        return;
      }
      if (byId.value.has(id)) {
        formError.value = `There's already a discipline with the prefix ${prefix}.`;
        return;
      }
      const order = Math.max(0, ...disciplines.value.map((d) => d.order)) + 1;
      await saveDiscipline(id, { name: name.value.trim(), short: prefix, order });
      name.value = '';
      short.value = '';
    });
</script>
