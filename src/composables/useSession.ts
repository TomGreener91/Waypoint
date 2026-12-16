import { watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useDisciplinesStore } from '@/stores/disciplines.store';
import { useGoalsStore } from '@/stores/goals.store';
import { useRoadmapsStore } from '@/stores/roadmaps.store';
import { useUsersStore } from '@/stores/users.store';

/** App-level session wiring: data listeners follow sign-in, and signing out returns to /login. */
export function useSession() {
  const authStore = useAuthStore();
  const goalsStore = useGoalsStore();
  const usersStore = useUsersStore();
  const roadmapsStore = useRoadmapsStore();
  const disciplinesStore = useDisciplinesStore();
  const { status, profile, isAdmin } = storeToRefs(authStore);
  const route = useRoute();
  const router = useRouter();

  watch(
    status,
    (s) => {
      if (s === 'signedIn') {
        usersStore.start();
        // Roadmaps are few and show up on goal pages and in the tree, so load them up front.
        roadmapsStore.start();
        disciplinesStore.start();
        return;
      }
      goalsStore.stopListening();
      usersStore.stopListening();
      roadmapsStore.stopListening();
      disciplinesStore.stopListening();
      if ((s === 'signedOut' || s === 'denied') && route.name && !route.meta.public) {
        void router.replace({ name: 'login' });
      }
    },
    { immediate: true },
  );

  return { status, profile, isAdmin, signOut: () => authStore.signOut() };
}
