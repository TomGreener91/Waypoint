import type { RouteRecordRaw } from 'vue-router';
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useDisciplinesStore } from '@/stores/disciplines.store';

declare module 'vue-router' {
  interface RouteMeta {
    /** Reachable without signing in. */
    public?: boolean;
  }
}

// Lazy-loaded views (code-splitting-friendly)
const LoginView = () => import('@/views/LoginView.vue');
const HomeView = () => import('@/views/HomeView.vue');
const TreeView = () => import('@/views/TreeView.vue');
const GoalView = () => import('@/views/GoalView.vue');
const GoalEditView = () => import('@/views/GoalEditView.vue');
const AttentionView = () => import('@/views/AttentionView.vue');
const MyGoalsView = () => import('@/views/MyGoalsView.vue');
const ProfileView = () => import('@/views/ProfileView.vue');
const RoadmapsView = () => import('@/views/RoadmapsView.vue');
const RoadmapEditView = () => import('@/views/RoadmapEditView.vue');
const DisciplinesView = () => import('@/views/DisciplinesView.vue');

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
  // Home: every discipline. Each discipline's own space lives under /d/:discipline (DISC-2).
  { path: '/', name: 'home', component: HomeView },
  { path: '/d/:discipline', name: 'tree', component: TreeView },
  { path: '/d/:discipline/roadmaps', name: 'roadmaps', component: RoadmapsView },
  { path: '/d/:discipline/roadmaps/new', name: 'roadmap-new', component: RoadmapEditView },
  { path: '/d/:discipline/roadmaps/:id/edit', name: 'roadmap-edit', component: RoadmapEditView },
  { path: '/d/:discipline/attention', name: 'attention', component: AttentionView },
  { path: '/d/:discipline/mine', name: 'mine', component: MyGoalsView },
  // Older links land in the last discipline used, or on the home page.
  ...['roadmaps', 'attention', 'mine'].map((page) => ({
    path: `/${page}`,
    redirect: () => {
      const last = useDisciplinesStore().selected;
      return last ? `/d/${last}/${page}` : '/';
    },
  })),
  { path: '/goals/new', name: 'goal-new', component: GoalEditView },
  { path: '/goals/:id', name: 'goal', component: GoalView },
  { path: '/goals/:id/edit', name: 'goal-edit', component: GoalEditView },
  { path: '/profile', name: 'profile', component: ProfileView },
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

// AUTH-1: everything except /login needs a signed-in member.
router.beforeEach(async (to) => {
  const authStore = useAuthStore();
  await authStore.ready;
  if (to.meta.public || authStore.status === 'signedIn') {
    // The route says which discipline we're in; the header and views follow it.
    if (typeof to.params.discipline === 'string') {
      useDisciplinesStore().selected = to.params.discipline;
    }
    return true;
  }
  return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } };
});

export default router;
