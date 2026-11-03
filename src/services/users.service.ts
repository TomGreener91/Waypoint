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

const toProfile = (snap: DocumentSnapshot): UserProfile => {
  const data = snap.data() as Omit<UserProfile, 'uid'>;
  return { ...data, uid: snap.id, teams: data.teams ?? [] };
};

/** Returns the user's profile, creating it on first sign-in (AUTH-3). Throws permission-denied for non-members. */
export async function ensureProfile(user: User, guestName?: string): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return toProfile(snap);

  const profile = {
    name: user.displayName ?? user.email ?? guestName ?? `Guest ${user.uid.slice(0, 4)}`,
    email: user.email ?? '',
    photoURL: user.photoURL,
    teams: [],
  };
  await setDoc(ref, profile);
  return { uid: user.uid, ...profile };
}

/** Saves the user's own teams. */
export function saveTeams(uid: string, teams: Team[]): Promise<void> {
  return updateDoc(doc(db, 'users', uid), { teams });
}

/** Listens to every profile (one query; fewer than 100 users) for owner names and pickers. */
export function listenUsers(
  onData: (users: UserProfile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'users'), (snap) => onData(snap.docs.map(toProfile)), onError);
}
