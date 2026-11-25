import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { Roadmap } from '@/types/goal';

export type RoadmapEditable = Pick<Roadmap, 'discipline' | 'title' | 'description' | 'ownerIds'>;

const roadmaps = collection(db, 'roadmaps');

/** Listens to every roadmap (one query; there are only a handful, and they span years). */
export function listenRoadmaps(
  onData: (roadmaps: Roadmap[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    roadmaps,
    (snap) => onData(snap.docs.map((d) => ({ ...(d.data() as Omit<Roadmap, 'id'>), id: d.id }))),
    onError,
  );
}

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

/** Creates a roadmap, noting the year it was started in. */
export async function createRoadmap(cycle: string, fields: RoadmapEditable): Promise<string> {
  const ref = await addDoc(roadmaps, {
    ...fields,
    cycle,
    slug: `${slugify(fields.title) || 'roadmap'}-${Math.random().toString(36).slice(2, 7)}`,
  });
  return ref.id;
}

/** Saves a roadmap's title, description and owners. */
export function updateRoadmap(id: string, fields: RoadmapEditable): Promise<void> {
  return updateDoc(doc(roadmaps, id), { ...fields });
}
