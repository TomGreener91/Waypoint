<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1 class="text-2xl md:text-3xl">Your profile</h1>
        <div class="mt-2.5 flex flex-wrap items-center gap-2.5 text-sm">
          <span
            class="border-rule-strong bg-surface text-content-muted inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[0.6875rem] font-medium"
            aria-hidden="true"
          >
            {{ initials }}
          </span>
          <span class="text-content font-medium">{{ profile?.name ?? 'User' }}</span>
          <span v-if="profile?.email" class="text-content-muted">{{ profile.email }}</span>
          <span
            class="rounded-tag inline-flex items-center px-2 py-0.5 font-mono text-[0.6875rem] font-medium uppercase"
            :class="
              isAdmin
                ? 'bg-primary-wash text-primary-ink'
                : 'border-rule bg-background text-content-muted border'
            "
          >
            {{ isAdmin ? 'Admin' : 'Member' }}
          </span>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <RouterLink
          v-if="isAdmin"
          to="/admin"
          class="btn-quiet border-primary/40 text-primary-ink hover:border-primary"
        >
          <AppIcon name="shield" :size="15" />
          <span>Admin panel</span>
        </RouterLink>
        <button type="button" class="btn-quiet text-danger" @click="signOut">
          <AppIcon name="log-out" :size="15" />
          <span>Sign out</span>
        </button>
      </div>
    </header>

    <p v-if="saveError" class="alert-error mb-6 max-w-xl" role="alert">{{ saveError }}</p>
    <p v-if="saved" class="alert-success mb-6 max-w-xl" role="status">Password updated.</p>

    <section class="card max-w-xl" aria-labelledby="sec-password">
      <div class="mb-5 flex items-center gap-2">
        <AppIcon name="lock" :size="18" class="text-primary-ink" />
        <h2 id="sec-password" class="font-display text-content text-lg font-semibold">Security</h2>
      </div>

      <form v-if="profile && profile.email" class="space-y-4" @submit.prevent="save">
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

        <button type="submit" class="btn-action" :disabled="saving">
          {{ saving ? 'Updating…' : 'Update password' }}
        </button>
      </form>
      <p v-else class="muted">Password changes are only available for email accounts.</p>
    </section>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import { errorMessage } from '@/utils/errors';

  const authStore = useAuthStore();
  const { profile, isAdmin } = storeToRefs(authStore);

  const initials = computed(() =>
    (profile.value?.name || profile.value?.email || '?')
      .split(/[\s.@]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join(''),
  );

  const currentPassword = ref('');
  const newPassword = ref('');
  const confirmPassword = ref('');
  const saving = ref(false);
  const saved = ref(false);
  const saveError = ref<string | null>(null);

  async function signOut(): Promise<void> {
    await authStore.signOut();
  }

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
