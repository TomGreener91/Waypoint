import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { createRoadmap, updateRoadmap } from '@/services/roadmaps.service';
import { useAuthStore } from '@/stores/auth.store';
import { DEFAULT_CYCLE } from '@/stores/goals.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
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
  const errors = ref<Record<string, string>>({});
  const saving = ref(false);
  const saveError = ref<string | null>(null);

  // Fill the form once the roadmap (or the signed-in user, for a new one) is known.
  watch(
    [existing, uid],
    ([r, me]) => {
      if (title.value) return;
      if (r) {
        title.value = r.title;
        description.value = r.description;
        ownerIds.value = [...r.ownerIds];
      } else if (me && route.name === 'roadmap-new') {
        ownerIds.value = [me];
      }
    },
    { immediate: true },
  );

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.value.trim()) e['roadmap-title'] = 'Enter a title.';
    if (!ownerIds.value.length || ownerIds.value.length > 5) {
      e['roadmap-owners'] = 'Choose one to five owners.';
    }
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
    errors,
    saving,
    saveError,
    save,
  };
}
