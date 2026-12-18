<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="bg-ink text-paper sr-only z-50 rounded-[5px] px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
    >
      Skip to content
    </a>

    <header class="border-rule bg-paper/95 sticky top-0 z-40 border-b backdrop-blur-sm">
      <nav
        class="mx-auto flex h-14 max-w-[88rem] items-stretch justify-between gap-4 px-4 sm:px-6 lg:px-10"
        aria-label="Main"
      >
        <div class="flex min-w-0 items-stretch gap-4 sm:gap-8">
          <RouterLink
            to="/"
            class="text-ink flex shrink-0 items-center gap-2"
            aria-label="Waypoint, all disciplines"
          >
            <AppLogo :size="22" />
            <span
              class="font-display hidden text-[1.0625rem] font-semibold tracking-tight sm:inline"
            >
              Waypoint
            </span>
          </RouterLink>
          <div v-if="status === 'signedIn'" class="flex items-center">
            <YearSwitcher />
          </div>
          <!-- Inside a discipline: jump to another one, and its own tabs. -->
          <template v-if="inDiscipline">
            <div class="hidden items-center md:flex">
              <DisciplineSwitcher />
            </div>
            <ul
              class="-mb-px flex [scrollbar-width:none] items-stretch gap-4 overflow-x-auto text-sm whitespace-nowrap sm:gap-6"
            >
              <li v-for="item in nav" :key="item.name" class="flex">
                <RouterLink
                  :to="{ name: item.name, params: { year: cycle, discipline: selected } }"
                  class="nav-link"
                  :class="{ 'is-active': $route.name === item.name }"
                >
                  {{ item.label }}
                </RouterLink>
              </li>
            </ul>
          </template>
        </div>

        <div class="flex shrink-0 items-center gap-1 sm:gap-2">
          <template v-if="status === 'signedIn'">
            <RouterLink
              v-if="isAdmin"
              to="/admin"
              class="btn-icon"
              aria-label="User management"
              title="User management"
            >
              <AppIcon name="shield" />
            </RouterLink>
            <RouterLink
              to="/profile"
              class="text-ink hover:bg-ink/5 flex items-center gap-2 rounded-[5px] px-1.5 py-1 text-sm"
              active-class="bg-ink/5"
            >
              <UserAvatar :user="profile" decorative />
              <span class="hidden max-w-40 truncate md:inline">{{ profile?.name }}</span>
              <span class="sr-only md:hidden">Profile</span>
            </RouterLink>
            <button type="button" class="btn-icon" aria-label="Sign out" @click="signOut">
              <AppIcon name="log-out" />
            </button>
          </template>
          <RouterLink
            v-if="status === 'signedIn'"
            to="/guide"
            class="btn-icon"
            aria-label="User guide"
            title="User guide"
          >
            <AppIcon name="book-open" />
          </RouterLink>
          <button
            type="button"
            class="btn-icon"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleDarkMode"
          >
            <AppIcon :name="isDark ? 'sun' : 'moon'" />
          </button>
        </div>
      </nav>
    </header>

    <main id="main" class="flex w-full flex-grow flex-col" tabindex="-1">
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <AppFooter />
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import { useRoute } from 'vue-router';
  import AppFooter from '@/components/AppFooter.vue';
  import AppIcon from '@/components/AppIcon.vue';
  import AppLogo from '@/components/AppLogo.vue';
  import DisciplineSwitcher from '@/components/DisciplineSwitcher.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import YearSwitcher from '@/components/YearSwitcher.vue';
  import { useSession } from '@/composables/useSession';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';

  const { status, profile, isAdmin, signOut } = useSession();
  const { cycle } = storeToRefs(useGoalsStore());

  const route = useRoute();
  const { selected, current } = storeToRefs(useDisciplinesStore());
  const nav = [
    { name: 'tree', label: 'Strategy' },
    { name: 'roadmaps', label: 'Roadmaps' },
    { name: 'progress', label: 'Progress' },
    { name: 'attention', label: 'Attention' },
    { name: 'mine', label: 'My goals' },
  ];
  // The home page and account pages sit above the disciplines, so they show no discipline tabs.
  const ABOVE = ['home', 'disciplines', 'profile', 'admin', 'login', 'guide'];
  const inDiscipline = computed(
    () => status.value === 'signedIn' && !!current.value && !ABOVE.includes(String(route.name)),
  );

  const isDark = ref(false);

  const applyTheme = (dark: boolean) => {
    isDark.value = dark;
    document.documentElement.classList.toggle('dark', dark);
  };

  const toggleDarkMode = () => {
    applyTheme(!isDark.value);
    try {
      localStorage.setItem('theme', isDark.value ? 'dark' : 'light');
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  };

  onMounted(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('theme');
    } catch {
      saved = null;
    }
    applyTheme(
      saved === 'dark' ||
        (saved === null && window.matchMedia('(prefers-color-scheme: dark)').matches),
    );
  });
</script>

<style>
  @reference './assets/main.css';

  .nav-link {
    @apply text-ink-2 hover:text-ink relative flex items-center border-b-2 border-transparent;
  }

  .nav-link.is-active {
    @apply text-ink border-accent font-medium;
  }

  .fade-enter-active,
  .fade-leave-active {
    transition: opacity 0.15s ease;
  }

  .fade-enter-from,
  .fade-leave-to {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .fade-enter-active,
    .fade-leave-active {
      transition: none;
    }
  }
</style>
