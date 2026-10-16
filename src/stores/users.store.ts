import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { listenUsers } from '@/services/users.service';
import type { UserProfile } from '@/types/goal';
import { errorMessage } from '@/utils/errors';

export const useUsersStore = defineStore('users', () => {
  const users = ref<UserProfile[]>([]);
  const error = ref<string | null>(null);
  let stop: Unsubscribe | null = null;

  const byId = computed(() => new Map(users.value.map((u) => [u.uid, u])));
  const sorted = computed(() => [...users.value].sort((a, b) => a.name.localeCompare(b.name)));

  /** Starts the users listener once per session. */
  function start(): void {
    if (stop) return;
    stop = listenUsers(
      (next) => {
        users.value = next;
        error.value = null;
      },
      (e) => (error.value = errorMessage(e)),
    );
  }

  /** Stops listening (on sign-out) so no reads run without access. */
  function stopListening(): void {
    stop?.();
    stop = null;
    users.value = [];
  }

  return { users, sorted, byId, error, start, stopListening };
});
