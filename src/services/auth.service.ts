import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { auth } from '@/services/firebase';

/** Calls back with the signed-in user (or null) now and on every change. */
export function watchAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

/** Google popup sign-in (AUTH-1); the domain check happens in Security Rules (AUTH-2). */
export async function signInWithGoogle(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}

/**
 * Development only: signs in as a fake Google account on the Auth emulator, skipping the popup.
 * The emulator accepts an unsigned ID token; production Auth would reject it, and the call is
 * refused outside development mode anyway.
 */
export async function devSignIn(email: string, name: string): Promise<void> {
  if (import.meta.env.MODE !== 'development') throw new Error('Dev sign-in is disabled here.');
  // `sub` = email matches the Google provider ID the seed gives its accounts.
  const idToken = JSON.stringify({ sub: email, email, email_verified: true, name });
  await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}

/** Temporary guest sign-in (AUTH-5): an anonymous account, so the live site works before real sign-in. */
export async function signInAsGuest(): Promise<void> {
  await signInAnonymously(auth);
}

/** Signs the current user out. */
export function signOutUser(): Promise<void> {
  return signOut(auth);
}

/** Reads the admin custom claim (AUTH-4); `refresh` picks up claims set since sign-in. */
export async function readIsAdmin(user: User, refresh = false): Promise<boolean> {
  const token = await user.getIdTokenResult(refresh);
  return token.claims.admin === true;
}
