<template>
  <div class="mt-6 border-t border-dashed border-black/20 pt-4 text-start dark:border-white/20">
    <p class="text-text-main text-sm font-medium">Development only: sign in as</p>
    <p class="muted mt-1 text-xs">
      Fake accounts on the Auth emulator; not in production builds. Run the seed first so the goals
      have owners.
    </p>
    <ul class="mt-3 grid gap-2">
      <li v-for="account in DEV_ACCOUNTS" :key="account.email">
        <button
          type="button"
          class="btn-quiet w-full justify-between"
          :disabled="busy !== null"
          @click="signInAs(account)"
        >
          <span>{{ busy === account.email ? 'Signing in…' : account.name }}</span>
          <span class="muted text-xs">{{ account.note }}</span>
        </button>
      </li>
    </ul>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { devSignIn } from '@/services/auth.service';
  import { errorMessage } from '@/utils/errors';

  // Matches the owners in seed/strategy-2027.yaml (the seed creates them as Google accounts).
  const DEV_ACCOUNTS = [
    { email: 'head.of.dev@company.com', name: 'Head Of Dev', note: 'admin after set-admin' },
    { email: 'dev.lead@company.com', name: 'Dev Lead', note: 'owns Dev objective' },
    { email: 'head.of.ux@company.com', name: 'Head Of Ux', note: 'owns UX pillar' },
    { email: 'ux.lead@company.com', name: 'Ux Lead', note: 'owns UX objective' },
    { email: 'outsider@gmail.com', name: 'Outsider', note: 'tests Access denied' },
  ];

  const busy = ref<string | null>(null);
  const error = ref<string | null>(null);

  async function signInAs(account: { email: string; name: string }): Promise<void> {
    busy.value = account.email;
    error.value = null;
    try {
      await devSignIn(account.email, account.name);
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busy.value = null;
    }
  }
</script>
