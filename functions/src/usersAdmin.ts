import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { db } from './admin.js';

export interface AdminUserRecord {
  uid: string;
  email: string;
  name: string;
  admin: boolean;
  disabled: boolean;
  lastSignInAt: string | null;
}

async function requireAdmin(req: CallableRequest): Promise<string> {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  if (req.auth.token.admin === true) return req.auth.uid;
  const snap = await db.collection('users').doc(req.auth.uid).get();
  if (snap.data()?.isAdmin === true) return req.auth.uid;
  throw new HttpsError('permission-denied', 'Admins only.');
}

/** Lists Firebase Auth users with their admin status (custom claim or `users/{uid}.isAdmin`). */
export const adminListUsers = onCall(async (req): Promise<{ users: AdminUserRecord[] }> => {
  await requireAdmin(req);
  const [res, adminsSnap] = await Promise.all([
    getAuth().listUsers(1000),
    db.collection('users').where('isAdmin', '==', true).get(),
  ]);
  const adminUids = new Set(adminsSnap.docs.map((d) => d.id));
  const users: AdminUserRecord[] = res.users
    .map((u) => ({
      uid: u.uid,
      email: u.email ?? '',
      name: u.displayName || u.email || 'Unnamed',
      admin: u.customClaims?.admin === true || adminUids.has(u.uid),
      disabled: u.disabled,
      lastSignInAt: u.metadata.lastSignInTime ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { users };
});

/** Creates a new Email/Password user in Auth and their Firestore profile. */
export const adminCreateUser = onCall(
  async (
    req: CallableRequest<{ email?: string; name?: string; password?: string; admin?: boolean }>,
  ): Promise<{ user: AdminUserRecord }> => {
    await requireAdmin(req);
    const email = req.data?.email?.trim().toLowerCase() ?? '';
    const name = req.data?.name?.trim() ?? '';
    const password = req.data?.password ?? '';
    const isAdmin = Boolean(req.data?.admin);

    if (!email || !email.includes('@')) {
      throw new HttpsError('invalid-argument', 'Enter a valid email address.');
    }
    if (!name) {
      throw new HttpsError('invalid-argument', 'Enter a display name.');
    }
    if (password.length < 6) {
      throw new HttpsError('invalid-argument', 'Password must be at least 6 characters.');
    }

    const auth = getAuth();
    let created;
    try {
      created = await auth.createUser({
        email,
        displayName: name,
        password,
        emailVerified: true,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new HttpsError('already-exists', msg);
    }

    if (isAdmin) {
      await auth.setCustomUserClaims(created.uid, { admin: true });
    }

    await db
      .collection('users')
      .doc(created.uid)
      .set({
        uid: created.uid,
        email,
        name,
        photoURL: null,
        teams: [],
        ...(isAdmin ? { isAdmin: true } : {}),
      });

    return {
      user: {
        uid: created.uid,
        email,
        name,
        admin: isAdmin,
        disabled: false,
        lastSignInAt: null,
      },
    };
  },
);

/** Sets a new password for an existing user. */
export const adminResetPassword = onCall(
  async (req: CallableRequest<{ uid?: string; password?: string }>): Promise<{ ok: true }> => {
    await requireAdmin(req);
    const uid = req.data?.uid?.trim() ?? '';
    const password = req.data?.password ?? '';
    if (!uid) throw new HttpsError('invalid-argument', 'Missing user id.');
    if (password.length < 6) {
      throw new HttpsError('invalid-argument', 'Password must be at least 6 characters.');
    }
    await getAuth().updateUser(uid, { password });
    return { ok: true };
  },
);

/** Grants or revokes admin access for a user (custom claim + `users/{uid}.isAdmin`). */
export const adminSetUserAdmin = onCall(
  async (req: CallableRequest<{ uid?: string; admin?: boolean }>): Promise<{ ok: true }> => {
    const callerUid = await requireAdmin(req);
    const uid = req.data?.uid?.trim() ?? '';
    const makeAdmin = Boolean(req.data?.admin);
    if (!uid) throw new HttpsError('invalid-argument', 'Missing user id.');
    if (uid === callerUid && !makeAdmin) {
      throw new HttpsError('failed-precondition', 'You cannot remove your own admin access.');
    }
    const auth = getAuth();
    const user = await auth.getUser(uid);
    const { admin: _prev, ...rest } = user.customClaims ?? {};
    await auth.setCustomUserClaims(uid, makeAdmin ? { ...rest, admin: true } : rest);
    await db
      .collection('users')
      .doc(uid)
      .set({ isAdmin: makeAdmin ? true : FieldValue.delete() }, { merge: true });
    return { ok: true };
  },
);

/** Deletes a user from Firebase Auth and removes their Firestore profile. */
export const adminDeleteUser = onCall(
  async (req: CallableRequest<{ uid?: string }>): Promise<{ ok: true }> => {
    const callerUid = await requireAdmin(req);
    const uid = req.data?.uid?.trim() ?? '';
    if (!uid) throw new HttpsError('invalid-argument', 'Missing user id.');
    if (uid === callerUid) {
      throw new HttpsError('failed-precondition', 'You cannot delete your own account.');
    }
    await getAuth().deleteUser(uid);
    await db.collection('users').doc(uid).delete();
    return { ok: true };
  },
);
