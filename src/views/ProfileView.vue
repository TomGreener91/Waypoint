<template>
  <section class="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
    <h1 class="text-2xl md:text-3xl">Profile</h1>
    <div v-if="profile" class="card mt-6 space-y-6">
      <div class="flex items-center gap-4">
        <UserAvatar :user="profile" size="md" decorative />
        <div>
          <p class="text-text-main font-medium">
            {{ profile.name }}
            <span
              v-if="isAdmin"
              class="border-primary/40 text-primary ms-2 rounded-full border px-2 py-0.5 text-xs"
              >Admin</span
            >
          </p>
          <p class="muted">{{ profile.email }}</p>
        </div>
      </div>

      <form class="space-y-4" @submit.prevent="save">
        <fieldset>
          <legend class="field-label">Your teams</legend>
          <p class="muted mb-2">Pick every team you work in.</p>
          <div class="flex flex-wrap gap-x-4 gap-y-2">
            <label v-for="t in TEAMS" :key="t" class="flex items-center gap-2 text-sm">
              <input v-model="teams" type="checkbox" class="rounded" :value="t" />
              {{ TEAM_LABELS[t] }}
            </label>
          </div>
        </fieldset>
        <div class="flex flex-wrap items-center gap-3">
          <button type="submit" class="btn-action" :disabled="saving || !changed">
            {{ saving ? 'Saving…' : 'Save' }}
          </button>
          <p v-if="saved" class="muted" role="status">Saved.</p>
        </div>
        <p v-if="saveError" class="alert-error" role="alert">Couldn't save: {{ saveError }}</p>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import UserAvatar from '@/components/UserAvatar.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import type { Team } from '@/types/goal';
  import { errorMessage } from '@/utils/errors';
  import { TEAM_LABELS, TEAMS } from '@/utils/hierarchy';

  const authStore = useAuthStore();
  const { profile, isAdmin } = storeToRefs(authStore);

  const teams = ref<Team[]>([...(profile.value?.teams ?? [])]);
  const sorted = (list: Team[]) => TEAMS.filter((t) => list.includes(t)).join();
  const changed = computed(() => sorted(teams.value) !== sorted(profile.value?.teams ?? []));
  const saving = ref(false);
  const saved = ref(false);
  const saveError = ref<string | null>(null);

  async function save(): Promise<void> {
    saving.value = true;
    saved.value = false;
    saveError.value = null;
    try {
      await authStore.setTeams(TEAMS.filter((t) => teams.value.includes(t)));
      saved.value = true;
    } catch (e) {
      saveError.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }
</script>
