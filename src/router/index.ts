import type { RouteRecordRaw } from 'vue-router';
import { createRouter, createWebHistory } from 'vue-router';

// Lazy-loaded views (code-splitting-friendly)
const HomeView = () => import('@/views/HomeView.vue');

const routes: RouteRecordRaw[] = [{ path: '/', name: 'home', component: HomeView }];

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // Example of scroll behavior
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  },
});

export default router;
