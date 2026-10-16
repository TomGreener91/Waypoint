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
          <legend class="field-label">Your team</legend>
          <div class="flex flex-wrap gap-4">
            <label
              v-for="option in TEAM_OPTIONS"
              :key="option.label"
              class="flex items-center gap-2 text-sm"
            >
              <input v-model="team" type="radio" name="team" :value="option.value" />
              {{ option.label }}
            </label>
          </div>
        </fieldset>
        <div class="flex flex-wrap items-center gap-3">
          <button type="submit" class="btn-action" :disabled="saving || team === profile.team">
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
  import { ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import UserAvatar from '@/components/UserAvatar.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import type { Team } from '@/types/goal';
  import { errorMessage } from '@/utils/errors';
  import { TEAM_LABELS } from '@/utils/goalKinds';

  const authStore = useAuthStore();
  const { profile, isAdmin } = storeToRefs(authStore);

  const TEAM_OPTIONS: { value: Team | null; label: string }[] = [
    { value: 'dev', label: TEAM_LABELS.dev },
    { value: 'ux', label: TEAM_LABELS.ux },
    { value: 'both', label: TEAM_LABELS.both },
    { value: null, label: 'Not set' },
  ];

  const team = ref<Team | null>(profile.value?.team ?? null);
  const saving = ref(false);
  const saved = ref(false);
  const saveError = ref<string | null>(null);

  async function save(): Promise<void> {
    saving.value = true;
    saved.value = false;
    saveError.value = null;
    try {
      await authStore.setTeam(team.value);
      saved.value = true;
    } catch (e) {
      saveError.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }
</script>
