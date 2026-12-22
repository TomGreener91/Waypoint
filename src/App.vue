<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="bg-content text-background rounded-control sr-only z-50 px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
    >
      Skip to content
    </a>

    <header class="border-rule bg-background/95 sticky top-0 z-40 border-b backdrop-blur-sm">
      <nav
        class="mx-auto flex h-14 max-w-[1600px] items-stretch justify-between gap-4 px-[14px] sm:h-[58px] sm:px-6"
        aria-label="Main"
      >
        <div class="flex min-w-0 items-stretch gap-[14px] sm:gap-7">
          <RouterLink
            to="/"
            class="text-content flex shrink-0 items-center gap-2"
            :aria-label="`${brand.name}, all disciplines`"
          >
            <AppLogo :size="22" />
            <span
              class="font-display hidden text-[1.0625rem] font-semibold tracking-tight sm:inline"
            >
              {{ brand.name }}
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
              class="-mb-px flex [scrollbar-width:none] items-stretch gap-[14px] overflow-x-auto text-sm whitespace-nowrap sm:gap-5"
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
          <RouterLink
            v-if="status === 'signedIn'"
            to="/guide"
            class="btn-icon"
            aria-label="User guide"
            title="User guide"
          >
            <AppIcon name="book-open" />
          </RouterLink>
          <AccountMenu
            v-if="status === 'signedIn'"
            :profile="profile"
            :is-admin="isAdmin"
            @sign-out="signOut"
          />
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

<script setup lang="ts">
  import { brand } from '@/branding';
  import { computed, onMounted, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import { useRoute } from 'vue-router';
  import AccountMenu from '@/components/AccountMenu.vue';
  import AppFooter from '@/components/AppFooter.vue';
  import AppIcon from '@/components/AppIcon.vue';
  import AppLogo from '@/components/AppLogo.vue';
  import DisciplineSwitcher from '@/components/DisciplineSwitcher.vue';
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
    @apply text-content-muted hover:text-content relative flex items-center border-b-2 border-transparent;
  }

  .nav-link.is-active {
    @apply text-content border-primary font-medium;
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
