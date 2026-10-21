import { collection, doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { db } from '@/services/firebase';
import type { Discipline } from '@/types/goal';

export type DisciplineFields = Omit<Discipline, 'id'>;

const disciplines = collection(db, 'disciplines');

/** Listens to every discipline (a handful; not tied to a cycle). */
export function listenDisciplines(
  onData: (list: Discipline[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    disciplines,
    (snap) => onData(snap.docs.map((d) => ({ ...(d.data() as DisciplineFields), id: d.id }))),
    onError,
  );
}

/** Adds a discipline, or renames one; the id is a short slug such as 'vis'. */
export function saveDiscipline(id: string, fields: DisciplineFields): Promise<void> {
  return setDoc(doc(disciplines, id), fields);
}
