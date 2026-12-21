import type { RouteRecordRaw } from 'vue-router';
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useDisciplinesStore } from '@/stores/disciplines.store';
import { useGoalsStore } from '@/stores/goals.store';

declare module 'vue-router' {
  interface RouteMeta {
    /** Reachable without signing in. */
    public?: boolean;
    /** Requires the admin custom claim. */
    admin?: boolean;
  }
}

// Lazy-loaded views (code-splitting-friendly)
const LoginView = () => import('@/views/LoginView.vue');
const HomeView = () => import('@/views/HomeView.vue');
const TreeView = () => import('@/views/TreeView.vue');
const GoalView = () => import('@/views/GoalView.vue');
const AttentionView = () => import('@/views/AttentionView.vue');
const MyGoalsView = () => import('@/views/MyGoalsView.vue');
const ProfileView = () => import('@/views/ProfileView.vue');
const AdminView = () => import('@/views/AdminView.vue');
const GuideView = () => import('@/views/GuideView.vue');
const RoadmapsView = () => import('@/views/RoadmapsView.vue');
const ProgressView = () => import('@/views/ProgressView.vue');
const RoadmapEditView = () => import('@/views/RoadmapEditView.vue');
const DisciplinesView = () => import('@/views/DisciplinesView.vue');

// The year being viewed leads every address that depends on it, e.g. /2027/d/dev.
const YEAR = ':year(\\d{4})';
const viewedYear = () => useGoalsStore().cycle;

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
  // Home: every discipline in a year. Each discipline's own space lives under
  // /:year/d/:discipline; without a year, the one last viewed.
  { path: `/${YEAR}?`, name: 'home', component: HomeView },
  { path: `/${YEAR}/d/:discipline`, name: 'tree', component: TreeView },
  { path: `/${YEAR}/d/:discipline/roadmaps`, name: 'roadmaps', component: RoadmapsView },
  { path: `/${YEAR}/d/:discipline/roadmaps/new`, name: 'roadmap-new', component: RoadmapEditView },
  {
    path: `/${YEAR}/d/:discipline/roadmaps/:id/edit`,
    name: 'roadmap-edit',
    component: RoadmapEditView,
  },
  { path: `/${YEAR}/d/:discipline/attention`, name: 'attention', component: AttentionView },
  { path: `/${YEAR}/d/:discipline/progress`, name: 'progress', component: ProgressView },
  { path: `/${YEAR}/d/:discipline/mine`, name: 'mine', component: MyGoalsView },
  // Links from before years were in the address open in the year last viewed.
  { path: '/d/:rest(.*)*', redirect: (to) => `/${viewedYear()}${to.fullPath}` },
  // Older links land in the last discipline used, or on the home page.
  ...['roadmaps', 'attention', 'progress', 'mine'].map((page) => ({
    path: `/${page}`,
    redirect: () => {
      const last = useDisciplinesStore().selected;
      return last ? `/${viewedYear()}/d/${last}/${page}` : '/';
    },
  })),
  { path: '/goals/:id', name: 'goal', component: GoalView },
  // Items are edited on their own page now; old edit links open it.
  { path: '/goals/:id/edit', redirect: (to) => `/goals/${String(to.params.id)}` },
  { path: '/profile', name: 'profile', component: ProfileView },
  { path: '/admin', name: 'admin', component: AdminView, meta: { admin: true } },
  { path: '/guide', name: 'guide', component: GuideView },
  { path: '/disciplines', name: 'disciplines', component: DisciplinesView },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // Example of scroll behavior
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  },
});

// Everything except /login needs a signed-in member.
router.beforeEach(async (to) => {
  const authStore = useAuthStore();
  await authStore.ready;
  if (to.meta.public || authStore.status === 'signedIn') {
    if (authStore.status === 'signedIn' && to.meta.admin && !authStore.isAdmin) {
      return { name: 'home' };
    }
    // The route says which year and discipline we're in; the header and views follow it.
    if (typeof to.params.discipline === 'string') {
      useDisciplinesStore().selected = to.params.discipline;
    }
    if (typeof to.params.year === 'string' && to.params.year) {
      useGoalsStore().cycle = to.params.year;
    }
    return true;
  }
  return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } };
});

export default router;
