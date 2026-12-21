import { httpsCallable } from 'firebase/functions';
import { functions } from '@/services/firebase';

export interface AdminUserRecord {
  uid: string;
  email: string;
  name: string;
  admin: boolean;
  disabled: boolean;
  lastSignInAt?: string | null;
}

/** Lists all Firebase Auth users and their admin claim status. */
export async function listManagedUsers(): Promise<AdminUserRecord[]> {
  const fn = httpsCallable<undefined, { users: AdminUserRecord[] }>(functions, 'adminListUsers');
  const res = await fn();
  return res.data.users;
}

/** Creates a new user in Firebase Auth and Firestore. */
export async function createManagedUser(input: {
  email: string;
  name: string;
  password: string;
  admin: boolean;
}): Promise<AdminUserRecord> {
  const fn = httpsCallable<typeof input, { user: AdminUserRecord }>(functions, 'adminCreateUser');
  const res = await fn(input);
  return res.data.user;
}

/** Sets a new password for a user. */
export async function resetManagedUserPassword(uid: string, password: string): Promise<void> {
  const fn = httpsCallable<{ uid: string; password: string }, { ok: true }>(
    functions,
    'adminResetPassword',
  );
  await fn({ uid, password });
}

/** Grants or revokes admin access for a user. */
export async function setManagedUserAdmin(uid: string, admin: boolean): Promise<void> {
  const fn = httpsCallable<{ uid: string; admin: boolean }, { ok: true }>(
    functions,
    'adminSetUserAdmin',
  );
  await fn({ uid, admin });
}

/** Deletes a user from Firebase Auth and Firestore. */
export async function deleteManagedUser(uid: string): Promise<void> {
  const fn = httpsCallable<{ uid: string }, { ok: true }>(functions, 'adminDeleteUser');
  await fn({ uid });
}
