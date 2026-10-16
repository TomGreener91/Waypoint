<template>
  <section class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
    <div class="card text-center">
      <template v-if="status === 'loading'">
        <p class="muted" role="status">Checking your sign-in…</p>
      </template>

      <template v-else-if="status === 'denied'">
        <h1 class="text-2xl md:text-3xl">Access denied</h1>
        <p class="muted mt-3" role="alert">
          {{ user?.email }} isn’t on an allowed company domain. Sign in with your work Google
          account.
        </p>
        <button type="button" class="btn-action mt-6" @click="signOut">
          <AppIcon name="log-out" /> Sign out
        </button>
      </template>

      <template v-else>
        <h1 class="text-2xl md:text-3xl">Waypoint</h1>
        <p class="muted mt-3">Dev and UX strategy, goals and progress.</p>
        <p v-if="error" class="alert-error mt-4 text-start" role="alert">{{ error }}</p>
        <button type="button" class="btn-action mt-6" :disabled="busy" @click="signIn">
          {{ busy ? 'Signing in…' : 'Sign in with Google' }}
        </button>
        <DevSignIn v-if="DevSignIn" />
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { defineAsyncComponent, ref, watch } from 'vue';
  import { storeToRefs } from 'pinia';
  import { useRoute, useRouter } from 'vue-router';
  import AppIcon from '@/components/AppIcon.vue';
  import { useAuthStore } from '@/stores/auth.store';

  // Dev-only shortcut; the static MODE check lets production builds drop the component entirely.
  const DevSignIn =
    import.meta.env.MODE === 'development'
      ? defineAsyncComponent(() => import('@/components/DevSignIn.vue'))
      : null;

  const authStore = useAuthStore();
  const { status, user, error } = storeToRefs(authStore);
  const route = useRoute();
  const router = useRouter();
  const busy = ref(false);

  // Only same-app paths, so ?redirect= can't send people off-site.
  const redirectTarget = () => {
    const r = route.query.redirect;
    return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/';
  };

  // AUTH-1: back to the page they asked for once signed in.
  watch(
    status,
    (s) => {
      if (s === 'signedIn') void router.replace(redirectTarget());
    },
    { immediate: true },
  );

  async function signIn(): Promise<void> {
    busy.value = true;
    await authStore.signIn();
    busy.value = false;
  }

  const signOut = () => authStore.signOut();
</script>
