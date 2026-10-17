<template>
  <section class="page max-w-3xl">
    <header class="page-head">
      <div class="flex items-center gap-4">
        <UserAvatar :user="profile" size="md" decorative />
        <div>
          <h1 class="text-2xl md:text-3xl">{{ profile?.name ?? 'Profile' }}</h1>
          <p class="text-ink-2 mt-1 flex items-center gap-2 text-sm">
            {{ profile?.email }}
            <span v-if="isAdmin" class="tag">Admin</span>
          </p>
        </div>
      </div>
    </header>

    <form v-if="profile" class="form-stack" @submit.prevent="save">
      <section class="form-section" aria-labelledby="sec-teams">
        <h2 id="sec-teams" class="form-section-title">Your teams</h2>
        <fieldset>
          <legend class="sr-only">Your teams</legend>
          <p class="field-hint mt-0 mb-3">
            Pick every team you work in. New pillars you add start with these teams.
          </p>
          <div class="flex flex-wrap gap-2">
            <label v-for="t in TEAMS" :key="t" class="toggle-chip">
              <input v-model="teams" type="checkbox" class="sr-only" :value="t" />
              {{ TEAM_LABELS[t] }}
            </label>
          </div>
        </fieldset>
      </section>
      <div class="form-actions items-center">
        <button type="submit" class="btn-action" :disabled="saving || !changed">
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
        <p v-if="saved" class="muted" role="status">Saved.</p>
      </div>
      <p v-if="saveError" class="alert-error mt-4" role="alert">Couldn't save: {{ saveError }}</p>
    </form>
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
