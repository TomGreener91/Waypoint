<template>
  <div class="border-rule-strong mt-8 border-t border-dashed pt-5">
    <p class="text-content-muted font-mono text-[0.6875rem] tracking-wide uppercase">
      Development only: sign in as
    </p>
    <p class="field-hint">
      Fake accounts on the Auth emulator; not in production builds. Run the seed first so the
      strategy has owners.
    </p>
    <ul class="border-rule mt-3 border-t">
      <li v-for="account in DEV_ACCOUNTS" :key="account.email" class="border-rule border-b">
        <button
          type="button"
          class="hover:bg-content/[0.03] flex w-full items-baseline justify-between gap-3 px-1 py-2 text-start text-sm disabled:opacity-50"
          :disabled="busy !== null"
          @click="signInAs(account)"
        >
          <span class="text-content font-medium">{{
            busy === account.email ? 'Signing in…' : account.name
          }}</span>
          <span class="text-content-muted text-xs">{{ account.note }}</span>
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

  // Matches the owners in seed/strategy-sample.yaml (the seed creates them as Google accounts).
  const DEV_ACCOUNTS = [
    { email: 'head.of.dev@company.com', name: 'Head Of Dev', note: 'owns the Dev pillars · admin' },
    { email: 'head.of.ux@company.com', name: 'Head Of Ux', note: 'owns the UX pillars' },
    { email: 'dev.lead@company.com', name: 'Dev Lead', note: 'owns nothing yet' },
    { email: 'ux.lead@company.com', name: 'Ux Lead', note: 'owns nothing yet' },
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
