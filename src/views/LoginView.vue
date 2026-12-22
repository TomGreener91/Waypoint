<template>
  <section class="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-16 sm:px-6">
    <div class="grid w-full gap-12 md:grid-cols-[minmax(0,1fr)_24rem] md:items-center">
      <div class="hidden md:block" aria-hidden="true">
        <!-- The year as a route: pillars as waypoints, the strategy as the destination. -->
        <svg viewBox="0 0 420 260" class="text-content w-full max-w-md" fill="none">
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
              class="fill-background"
              stroke="currentColor"
              stroke-width="2"
            />
            <text
              :x="p[0] + 10"
              :y="p[1] + 18"
              class="fill-content-muted font-mono"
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
            class="fill-primary"
          />
        </svg>
      </div>

      <div>
        <template v-if="status === 'loading'">
          <p class="text-content-muted" role="status">Checking your sign-in…</p>
        </template>

        <template v-else-if="status === 'denied'">
          <h1>Access denied</h1>
          <p class="text-content-muted mt-3" role="alert">
            {{ user?.email }} isn’t on an allowed company domain.
          </p>
          <button type="button" class="btn-action mt-6" @click="signOut">
            <AppIcon name="log-out" /> Sign out
          </button>
        </template>

        <template v-else>
          <h1>The Dev and UX strategy, kept up to date.</h1>
          <p class="text-content-muted mt-3">
            Pillars down to actions, with status that rolls up and roadmaps that show where it all
            leads.
          </p>
          <p v-if="error" class="alert-error mt-4" role="alert">{{ error }}</p>
          <p
            v-if="resetSent"
            class="border-rule-strong bg-surface mt-4 rounded-md border px-3 py-2 text-sm"
            role="status"
          >
            If an account exists for {{ email }}, a password reset email has been sent.
          </p>

          <form v-if="resetMode" class="mt-6 space-y-4" @submit.prevent="sendReset">
            <div>
              <label for="reset-email" class="field-label">Email</label>
              <input
                id="reset-email"
                v-model="email"
                type="email"
                class="field-input"
                autocomplete="email"
                required
              />
            </div>
            <div class="flex items-center gap-3">
              <button type="submit" class="btn-action px-4 py-2" :disabled="busy">
                {{ busy ? 'Sending…' : 'Send reset link' }}
              </button>
              <button type="button" class="btn-quiet" :disabled="busy" @click="toggleReset(false)">
                Back to sign in
              </button>
            </div>
          </form>

          <form v-else class="mt-6 space-y-4" @submit.prevent="signIn">
            <div>
              <label for="login-email" class="field-label">Email</label>
              <input
                id="login-email"
                v-model="email"
                type="email"
                class="field-input"
                autocomplete="email"
                required
              />
            </div>
            <div>
              <label for="login-password" class="field-label">Password</label>
              <input
                id="login-password"
                v-model="password"
                type="password"
                class="field-input"
                autocomplete="current-password"
                required
              />
            </div>
            <div class="flex items-center justify-between gap-3">
              <button type="submit" class="btn-action px-4 py-2" :disabled="busy">
                {{ busy ? 'Signing in…' : 'Sign in' }}
              </button>
              <button
                type="button"
                class="text-content-muted hover:text-content text-sm underline underline-offset-2"
                :disabled="busy"
                @click="toggleReset(true)"
              >
                Forgot password?
              </button>
            </div>
          </form>
          <form
            v-if="GUEST_SIGNIN"
            class="border-rule-strong mt-8 border-t border-dashed pt-5"
            @submit.prevent="signInGuest"
          >
            <label for="guest-name" class="field-label">Or continue as a guest</label>
            <p class="field-hint">
              A temporary account for trying {{ brand.name }} before team sign-in is set up.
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
  import { brand } from '@/branding';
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

  // Temporary: anonymous guest sign-in, switched on per build.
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
  const email = ref('');
  const password = ref('');
  const guestName = ref('');
  const resetMode = ref(false);
  const resetSent = ref(false);

  // Only same-app paths, so ?redirect= can't send people off-site.
  const redirectTarget = () => {
    const r = route.query.redirect;
    return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/';
  };

  // Back to the page they asked for once signed in.
  watch(
    status,
    (s) => {
      if (s === 'signedIn') void router.replace(redirectTarget());
    },
    { immediate: true },
  );

  function toggleReset(next: boolean): void {
    resetMode.value = next;
    resetSent.value = false;
    authStore.error = null;
  }

  async function signIn(): Promise<void> {
    busy.value = true;
    resetSent.value = false;
    await authStore.signIn(email.value, password.value);
    busy.value = false;
  }

  async function sendReset(): Promise<void> {
    busy.value = true;
    resetSent.value = false;
    if (await authStore.resetPassword(email.value)) {
      resetSent.value = true;
    }
    busy.value = false;
  }

  async function signInGuest(): Promise<void> {
    busy.value = true;
    await authStore.signInGuest(guestName.value);
    busy.value = false;
  }

  const signOut = () => authStore.signOut();
</script>
