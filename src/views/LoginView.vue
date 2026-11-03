<template>
  <section class="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-16 sm:px-6">
    <div class="grid w-full gap-12 md:grid-cols-[minmax(0,1fr)_24rem] md:items-center">
      <div class="hidden md:block" aria-hidden="true">
        <!-- The year as a route: pillars as waypoints, the strategy as the destination. -->
        <svg viewBox="0 0 420 260" class="text-ink w-full max-w-md" fill="none">
          <path
            :d="`M${[...WAYPOINTS, [395, 40]].map((p) => p.join(' ')).join(' L')}`"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-dasharray="2 7"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="opacity-60"
          />
          <g v-for="(p, i) in WAYPOINTS" :key="i">
            <circle
              :cx="p[0]"
              :cy="p[1]"
              r="5"
              class="fill-paper"
              stroke="currentColor"
              stroke-width="2"
            />
            <text
              :x="p[0] + 10"
              :y="p[1] + 18"
              class="fill-ink-2 font-mono"
              font-size="11"
              letter-spacing="0.5"
            >
              {{ i + 1 }}
            </text>
          </g>
          <rect
            x="386"
            y="31"
            width="18"
            height="18"
            rx="2"
            transform="rotate(45 395 40)"
            class="fill-accent"
          />
        </svg>
      </div>

      <div>
        <template v-if="status === 'loading'">
          <p class="text-ink-2" role="status">Checking your sign-in…</p>
        </template>

        <template v-else-if="status === 'denied'">
          <h1>Access denied</h1>
          <p class="text-ink-2 mt-3" role="alert">
            {{ user?.email }} isn’t on an allowed company domain. Sign in with your work Google
            account.
          </p>
          <button type="button" class="btn-action mt-6" @click="signOut">
            <AppIcon name="log-out" /> Sign out
          </button>
        </template>

        <template v-else>
          <h1>The Dev and UX strategy, kept up to date.</h1>
          <p class="text-ink-2 mt-3">
            Pillars down to actions, with status that rolls up and roadmaps that show where it all
            leads.
          </p>
          <p v-if="error" class="alert-error mt-4" role="alert">{{ error }}</p>
          <button type="button" class="btn-action mt-6 px-4 py-2" :disabled="busy" @click="signIn">
            {{ busy ? 'Signing in…' : 'Sign in with Google' }}
          </button>
          <form
            v-if="GUEST_SIGNIN"
            class="border-rule-strong mt-8 border-t border-dashed pt-5"
            @submit.prevent="signInGuest"
          >
            <label for="guest-name" class="field-label">Or continue as a guest</label>
            <p class="field-hint">
              A temporary account for trying Waypoint before team sign-in is set up.
            </p>
            <div class="mt-2 flex gap-2">
              <input
                id="guest-name"
                v-model="guestName"
                class="field-input min-w-0 flex-1"
                placeholder="Your name"
                autocomplete="name"
                maxlength="60"
              />
              <button type="submit" class="btn-quiet" :disabled="busy">Continue as guest</button>
            </div>
          </form>
          <DevSignIn v-if="DevSignIn" />
        </template>
      </div>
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

  // AUTH-5 (temporary): anonymous guest sign-in, switched on per build.
  const GUEST_SIGNIN = import.meta.env.VITE_GUEST_SIGNIN === 'true';

  const WAYPOINTS: [number, number][] = [
    [20, 230],
    [96, 196],
    [150, 165],
    [218, 182],
    [270, 140],
    [322, 80],
  ];

  const authStore = useAuthStore();
  const { status, user, error } = storeToRefs(authStore);
  const route = useRoute();
  const router = useRouter();
  const busy = ref(false);
  const guestName = ref('');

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

  async function signInGuest(): Promise<void> {
    busy.value = true;
    await authStore.signInGuest(guestName.value);
    busy.value = false;
  }

  const signOut = () => authStore.signOut();
</script>
