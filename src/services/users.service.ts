import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { Team, UserProfile } from '@/types/goal';

const toProfile = (snap: DocumentSnapshot): UserProfile => ({
  uid: snap.id,
  ...(snap.data() as Omit<UserProfile, 'uid'>),
});

/** Returns the user's profile, creating it on first sign-in (AUTH-3). Throws permission-denied for non-members. */
export async function ensureProfile(user: User): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return toProfile(snap);

  const profile = {
    name: user.displayName ?? user.email ?? 'Unknown',
    email: user.email ?? '',
    photoURL: user.photoURL,
    team: null,
  };
  await setDoc(ref, profile);
  return { uid: user.uid, ...profile };
}

/** Saves the user's own team. */
export function saveTeam(uid: string, team: Team | null): Promise<void> {
  return updateDoc(doc(db, 'users', uid), { team });
}

/** Listens to every profile (one query; fewer than 100 users) for owner names and pickers. */
export function listenUsers(
  onData: (users: UserProfile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'users'), (snap) => onData(snap.docs.map(toProfile)), onError);
}
