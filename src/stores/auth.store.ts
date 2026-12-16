import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { User } from 'firebase/auth';
import {
  changeOwnPassword,
  readIsAdmin,
  sendPasswordReset,
  signInAsGuest,
  signInWithEmail,
  signOutUser,
  watchAuth,
} from '@/services/auth.service';
import { ensureProfile, saveTeams } from '@/services/users.service';
import type { Team, UserProfile } from '@/types/goal';
import { errorMessage, isPermissionDenied } from '@/utils/errors';
import { logger } from '@/utils/logger';

/** `denied`: signed in with Google but outside the company domain. */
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

  /** Signs in with email and password; errors are shown on the login view. */
  async function signIn(email: string, password: string): Promise<void> {
    error.value = null;
    try {
      await signInWithEmail(email, password);
    } catch (e) {
      error.value = errorMessage(e);
    }
  }

  /** Signs in as a temporary guest; `name` labels the new profile. */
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

  /** Sends a password reset email; errors are shown on the login view. */
  async function resetPassword(email: string): Promise<boolean> {
    error.value = null;
    try {
      await sendPasswordReset(email);
      return true;
    } catch (e) {
      error.value = errorMessage(e);
      return false;
    }
  }

  /** Changes the signed-in user's password after re-authenticating. */
  async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await changeOwnPassword(currentPassword, newPassword);
  }

  /** Saves the user's teams. */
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
    resetPassword,
    changePassword,
    signInGuest,
    signOut,
    setTeams,
    refreshClaims,
  };
});
