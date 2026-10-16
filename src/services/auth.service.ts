import {
  GoogleAuthProvider,
  onAuthStateChanged,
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

/** Signs the current user out. */
export function signOutUser(): Promise<void> {
  return signOut(auth);
}

/** Reads the admin custom claim (AUTH-4); `refresh` picks up claims set since sign-in. */
export async function readIsAdmin(user: User, refresh = false): Promise<boolean> {
  const token = await user.getIdTokenResult(refresh);
  return token.claims.admin === true;
}
