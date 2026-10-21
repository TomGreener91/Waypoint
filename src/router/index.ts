import type { RouteRecordRaw } from 'vue-router';
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

declare module 'vue-router' {
  interface RouteMeta {
    /** Reachable without signing in. */
    public?: boolean;
  }
}

// Lazy-loaded views (code-splitting-friendly)
const LoginView = () => import('@/views/LoginView.vue');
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
  { path: '/', name: 'tree', component: TreeView },
  { path: '/attention', name: 'attention', component: AttentionView },
  { path: '/mine', name: 'mine', component: MyGoalsView },
  { path: '/goals/new', name: 'goal-new', component: GoalEditView },
  { path: '/goals/:id', name: 'goal', component: GoalView },
  { path: '/goals/:id/edit', name: 'goal-edit', component: GoalEditView },
  { path: '/roadmaps', name: 'roadmaps', component: RoadmapsView },
  { path: '/roadmaps/new', name: 'roadmap-new', component: RoadmapEditView },
  { path: '/roadmaps/:id/edit', name: 'roadmap-edit', component: RoadmapEditView },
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
  if (to.meta.public || authStore.status === 'signedIn') return true;
  return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } };
});

export default router;
