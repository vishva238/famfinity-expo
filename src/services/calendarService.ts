import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { CalendarEvent } from '../types';

export function subscribeEvents(
  familyId: string,
  onData: (events: CalendarEvent[]) => void,
  onError: (e: Error) => void
) {
  const q = query(
    collection(db, 'families', familyId, 'calendar'),
    orderBy('date', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title ?? 'Untitled event',
              description: data.description ?? '',
              date: data.date as Timestamp,
              createdAt: data.createdAt,
              createdBy: data.createdBy,
            };
          })
          // Guard against malformed legacy docs without a date.
          .filter((e) => !!e.date)
      );
    },
    onError
  );
}

export async function addEvent(
  familyId: string,
  title: string,
  date: Date,
  description: string
): Promise<void> {
  await addDoc(collection(db, 'families', familyId, 'calendar'), {
    title: title.trim(),
    date: Timestamp.fromDate(date),
    description: description.trim(),
    createdAt: serverTimestamp(),
    createdBy: auth.currentUser?.uid ?? null,
  });
}

export async function deleteEvent(familyId: string, eventId: string): Promise<void> {
  await deleteDoc(doc(db, 'families', familyId, 'calendar', eventId));
}
