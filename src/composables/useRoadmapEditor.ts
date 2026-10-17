import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { createRoadmap, updateRoadmap } from '@/services/roadmaps.service';
import { useAuthStore } from '@/stores/auth.store';
import { DEFAULT_CYCLE } from '@/stores/goals.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
import type { RoadmapStage } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

/** Drives RoadmapEditView: new roadmap (admins) or edit (admins and its owners). */
export function useRoadmapEditor() {
  const route = useRoute();
  const router = useRouter();
  const roadmapsStore = useRoadmapsStore();
  const { loaded } = storeToRefs(roadmapsStore);
  const { uid, isAdmin } = storeToRefs(useAuthStore());

  const existing = computed(() =>
    typeof route.params.id === 'string' ? roadmapsStore.byId.get(route.params.id) : undefined,
  );
  const problem = computed(() => {
    if (route.name === 'roadmap-new') return isAdmin.value ? null : 'Only admins can add roadmaps.';
    if (!existing.value) return 'That roadmap doesn’t exist.';
    const owner = uid.value !== null && existing.value.ownerIds.includes(uid.value);
    return isAdmin.value || owner ? null : 'Only its owners or an admin can edit this roadmap.';
  });

  const title = ref('');
  const description = ref('');
  const ownerIds = ref<string[]>([]);
  const stages = ref<RoadmapStage[]>([]);
  const errors = ref<Record<string, string>>({});
  const saving = ref(false);
  const saveError = ref<string | null>(null);

  // Fill the form once the roadmap (or the signed-in user, for a new one) is known.
  watch(
    [existing, uid],
    ([r, me]) => {
      if (title.value || stages.value.length) return;
      if (r) {
        title.value = r.title;
        description.value = r.description;
        ownerIds.value = [...r.ownerIds];
        stages.value = r.stages.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) }));
      } else if (me && route.name === 'roadmap-new') {
        ownerIds.value = [me];
        addStage();
      }
    },
    { immediate: true },
  );

  /** Adds a stage with an id unique within this roadmap. */
  function addStage(): void {
    let n = stages.value.length + 1;
    while (stages.value.some((s) => s.id === `stage-${n}`)) n++;
    stages.value.push({
      id: `stage-${n}`,
      name: `Stage ${n}`,
      horizon: null,
      description: '',
      items: [],
    });
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.value.trim()) e['roadmap-title'] = 'Enter a title.';
    if (!ownerIds.value.length || ownerIds.value.length > 5) {
      e['roadmap-owners'] = 'Choose one to five owners.';
    }
    if (stages.value.length > 20) e.stages = 'Use at most 20 stages.';
    stages.value.forEach((s, i) => {
      if (!s.name.trim()) e[`stage-name-${i}`] = 'Name the stage.';
    });
    errors.value = e;
    return Object.keys(e).length === 0;
  }

  async function save(): Promise<void> {
    if (!validate()) {
      document.getElementById(Object.keys(errors.value)[0] ?? '')?.focus();
      return;
    }
    saving.value = true;
    saveError.value = null;
    const fields = {
      title: title.value.trim(),
      description: description.value.trim(),
      ownerIds: ownerIds.value,
      stages: stages.value.map((s) => ({
        ...s,
        name: s.name.trim(),
        description: s.description.trim(),
        items: s.items
          .map((i) => ({ title: i.title.trim(), notes: i.notes.trim() }))
          .filter((i) => i.title),
      })),
    };
    try {
      const id = existing.value?.id ?? (await createRoadmap(DEFAULT_CYCLE, fields));
      if (existing.value) await updateRoadmap(id, fields);
      await router.push({ name: 'roadmaps', hash: `#${id}` });
    } catch (e) {
      saveError.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }

  return {
    loaded,
    existing,
    problem,
    title,
    description,
    ownerIds,
    stages,
    errors,
    saving,
    saveError,
    addStage,
    save,
  };
}
