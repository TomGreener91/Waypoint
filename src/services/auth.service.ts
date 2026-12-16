import {
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/services/firebase';

/** Calls back with the signed-in user (or null) now and on every change. */
export function watchAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

/** Email and password sign-in. */
export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

/** Sends a password reset email to the given address. */
export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

/** Re-authenticates the current user and updates their password. */
export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('No email account is signed in.');
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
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

/** Temporary guest sign-in: an anonymous account, so the live site works before real sign-in. */
export async function signInAsGuest(): Promise<void> {
  await signInAnonymously(auth);
}

/** Signs the current user out. */
export function signOutUser(): Promise<void> {
  return signOut(auth);
}

/** Checks admin access via custom claim or a server/Console-managed `admins/{uid}` doc. */
export async function readIsAdmin(user: User, refresh = false): Promise<boolean> {
  const token = await user.getIdTokenResult(refresh);
  if (token.claims.admin === true) return true;
  const snap = await getDoc(doc(db, 'admins', user.uid));
  return snap.exists();
}
