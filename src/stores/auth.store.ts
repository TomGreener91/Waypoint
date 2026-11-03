import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { User } from 'firebase/auth';
import {
  readIsAdmin,
  signInAsGuest,
  signInWithGoogle,
  signOutUser,
  watchAuth,
} from '@/services/auth.service';
import { ensureProfile, saveTeams } from '@/services/users.service';
import type { Team, UserProfile } from '@/types/goal';
import { errorMessage, isPermissionDenied } from '@/utils/errors';
import { logger } from '@/utils/logger';

/** `denied`: signed in with Google but outside the company domain (AUTH-2). */
export type AuthStatus = 'loading' | 'signedOut' | 'denied' | 'signedIn';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const profile = ref<UserProfile | null>(null);
  const isAdmin = ref(false);
  const status = ref<AuthStatus>('loading');
  const error = ref<string | null>(null);
  // Name typed on the login view, used once when the guest's profile is first created.
  let guestName: string | undefined;

  let markReady: () => void = () => {};
  /** Resolves once the first auth state is known; the router guard waits on it. */
  const ready = new Promise<void>((resolve) => (markReady = resolve));

  async function handleAuth(next: User | null): Promise<void> {
    user.value = next;
    profile.value = null;
    isAdmin.value = false;
    if (!next) {
      status.value = 'signedOut';
    } else {
      try {
        // Reading the profile doubles as the membership check: rules deny other domains.
        profile.value = await ensureProfile(next, guestName);
        isAdmin.value = await readIsAdmin(next);
        status.value = 'signedIn';
      } catch (e) {
        if (isPermissionDenied(e)) {
          status.value = 'denied';
        } else {
          logger.error('Loading profile failed', e);
          error.value = errorMessage(e);
          status.value = 'signedOut';
          await signOutUser();
        }
      }
    }
    markReady();
  }
  watchAuth((next) => void handleAuth(next));

  const uid = computed(() => user.value?.uid ?? null);

  /** Opens the Google popup; errors are shown on the login view. */
  async function signIn(): Promise<void> {
    error.value = null;
    try {
      await signInWithGoogle();
    } catch (e) {
      error.value = errorMessage(e);
    }
  }

  /** Signs in as a temporary guest (AUTH-5); `name` labels the new profile. */
  async function signInGuest(name: string): Promise<void> {
    error.value = null;
    guestName = name.trim() || undefined;
    try {
      await signInAsGuest();
    } catch (e) {
      error.value = errorMessage(e);
    }
  }

  /** Signs out and clears local state. */
  async function signOut(): Promise<void> {
    error.value = null;
    await signOutUser();
  }

  /** Saves the user's teams (AUTH-3). */
  async function setTeams(teams: Team[]): Promise<void> {
    if (!profile.value) return;
    await saveTeams(profile.value.uid, teams);
    profile.value = { ...profile.value, teams };
  }

  /** Re-reads claims, e.g. after an admin was granted in the Emulator UI or by set-admin. */
  async function refreshClaims(): Promise<void> {
    if (user.value) isAdmin.value = await readIsAdmin(user.value, true);
  }

  return {
    user,
    uid,
    profile,
    isAdmin,
    status,
    error,
    ready,
    signIn,
    signInGuest,
    signOut,
    setTeams,
    refreshClaims,
  };
});
