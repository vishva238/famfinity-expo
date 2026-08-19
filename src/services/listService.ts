import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { FamilyList } from '../types';

function listsCol(familyId: string) {
  return collection(db, 'families', familyId, 'lists');
}

export function subscribeLists(
  familyId: string,
  onData: (lists: FamilyList[]) => void,
  onError: (e: Error) => void
) {
  const q = query(listsCol(familyId), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name ?? 'Untitled list',
            createdAt: data.createdAt,
            createdBy: data.createdBy,
            items: (data.items ?? {}) as FamilyList['items'],
          };
        })
      );
    },
    onError
  );
}

export function subscribeList(
  familyId: string,
  listId: string,
  onData: (list: FamilyList | null) => void,
  onError: (e: Error) => void
) {
  return onSnapshot(
    doc(db, 'families', familyId, 'lists', listId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        id: snap.id,
        name: data.name ?? 'Untitled list',
        createdAt: data.createdAt,
        createdBy: data.createdBy,
        items: (data.items ?? {}) as FamilyList['items'],
      });
    },
    onError
  );
}

export async function createList(familyId: string, name: string): Promise<string> {
  const ref = await addDoc(listsCol(familyId), {
    name: name.trim(),
    createdAt: serverTimestamp(),
    createdBy: auth.currentUser?.uid ?? null,
    items: {},
  });
  return ref.id;
}

export async function deleteList(familyId: string, listId: string): Promise<void> {
  await deleteDoc(doc(db, 'families', familyId, 'lists', listId));
}

/**
 * Item names are map keys (kept for compatibility with existing data).
 * All updates use FieldPath segments so names containing "." no longer
 * corrupt the document (a real bug in the Flutter app, which built dotted
 * field-path strings like `items.<name>.completed`).
 */
export async function addItem(familyId: string, listId: string, itemName: string): Promise<void> {
  const name = itemName.trim();
  if (!name) return;
  await updateDoc(doc(db, 'families', familyId, 'lists', listId), new FieldPath('items', name), {
    addedBy: auth.currentUser?.uid ?? null,
    addedAt: serverTimestamp(),
    completed: false,
  });
}

export async function setItemCompleted(
  familyId: string,
  listId: string,
  itemName: string,
  completed: boolean
): Promise<void> {
  await updateDoc(
    doc(db, 'families', familyId, 'lists', listId),
    new FieldPath('items', itemName, 'completed'),
    completed
  );
}

export async function removeItem(familyId: string, listId: string, itemName: string): Promise<void> {
  await updateDoc(
    doc(db, 'families', familyId, 'lists', listId),
    new FieldPath('items', itemName),
    deleteField()
  );
}
