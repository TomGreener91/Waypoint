import { FirebaseError } from 'firebase/app';

const MESSAGES: Record<string, string> = {
  'permission-denied': "You don't have permission to do that.",
  unavailable: "Can't reach the server. Check your connection and try again.",
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Sign-in was cancelled.',
  'auth/popup-blocked': 'Your browser blocked the sign-in popup. Allow popups and try again.',
  'auth/network-request-failed': "Can't reach the sign-in service. Try again.",
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/wrong-password': 'Current password is incorrect.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/requires-recent-login': 'Please sign out and back in before changing your password.',
};

/** True when Firestore rejected a request on Security Rules grounds. */
export const isPermissionDenied = (error: unknown): boolean =>
  error instanceof FirebaseError && error.code === 'permission-denied';

/** Turns any thrown value into a short message fit for a banner. */
export function errorMessage(error: unknown): string {
  if (error instanceof FirebaseError) return MESSAGES[error.code] ?? error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
