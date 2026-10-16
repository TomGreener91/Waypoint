import { FirebaseError } from 'firebase/app';

const MESSAGES: Record<string, string> = {
  'permission-denied': "You don't have permission to do that.",
  unavailable: "Can't reach the server. Check your connection and try again.",
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Sign-in was cancelled.',
  'auth/popup-blocked': 'Your browser blocked the sign-in popup. Allow popups and try again.',
  'auth/network-request-failed': "Can't reach the sign-in service. Try again.",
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
