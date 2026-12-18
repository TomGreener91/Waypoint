<template>
  <section class="page max-w-4xl">
    <header class="page-head">
      <div class="flex items-center gap-4">
        <UserAvatar :user="profile" size="md" decorative />
        <div>
          <h1 class="text-2xl md:text-3xl">{{ profile?.name ?? 'Profile' }}</h1>
          <p class="text-ink-2 mt-1 flex items-center gap-2 text-sm">
            {{ profile?.email }}
          </p>
        </div>
      </div>
    </header>

    <form v-if="profile && profile.email" class="form-stack" @submit.prevent="save">
      <section class="form-section" aria-labelledby="sec-password">
        <h2 id="sec-password" class="form-section-title">Change password</h2>
        <div class="max-w-sm space-y-4">
          <div>
            <label for="current-password" class="field-label">Current password</label>
            <input
              id="current-password"
              v-model="currentPassword"
              type="password"
              class="field-input"
              autocomplete="current-password"
              required
            />
          </div>
          <div>
            <label for="new-password" class="field-label">New password</label>
            <input
              id="new-password"
              v-model="newPassword"
              type="password"
              class="field-input"
              autocomplete="new-password"
              minlength="6"
              required
            />
            <p class="field-hint">At least 6 characters.</p>
          </div>
          <div>
            <label for="confirm-password" class="field-label">Confirm new password</label>
            <input
              id="confirm-password"
              v-model="confirmPassword"
              type="password"
              class="field-input"
              autocomplete="new-password"
              minlength="6"
              required
            />
          </div>
        </div>
      </section>

      <div class="form-actions items-center">
        <button type="submit" class="btn-action" :disabled="saving">
          {{ saving ? 'Updating…' : 'Update password' }}
        </button>
        <p v-if="saved" class="muted" role="status">Password updated.</p>
      </div>
      <p v-if="saveError" class="alert-error mt-4" role="alert">{{ saveError }}</p>
    </form>
  </section>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import UserAvatar from '@/components/UserAvatar.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import { errorMessage } from '@/utils/errors';

  const authStore = useAuthStore();
  const { profile } = storeToRefs(authStore);

  const currentPassword = ref('');
  const newPassword = ref('');
  const confirmPassword = ref('');
  const saving = ref(false);
  const saved = ref(false);
  const saveError = ref<string | null>(null);

  async function save(): Promise<void> {
    saved.value = false;
    saveError.value = null;

    if (newPassword.value.length < 6) {
      saveError.value = 'New password must be at least 6 characters.';
      return;
    }
    if (newPassword.value !== confirmPassword.value) {
      saveError.value = 'New passwords do not match.';
      return;
    }

    saving.value = true;
    try {
      await authStore.changePassword(currentPassword.value, newPassword.value);
      currentPassword.value = '';
      newPassword.value = '';
      confirmPassword.value = '';
      saved.value = true;
    } catch (e) {
      saveError.value = errorMessage(e);
    } finally {
      saving.value = false;
    }
  }
</script>
