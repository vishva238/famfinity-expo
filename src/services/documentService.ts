import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from '../lib/firebase';
import { FamilyDocument } from '../types';

export function subscribeDocuments(
  familyId: string,
  onData: (docs: FamilyDocument[]) => void,
  onError: (e: Error) => void
) {
  const q = query(
    collection(db, 'families', familyId, 'documents'),
    orderBy('uploadedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name ?? 'Untitled document',
            url: data.url ?? '',
            uploadedBy: data.uploadedBy,
            uploadedAt: data.uploadedAt,
            contentType: data.contentType,
          };
        })
      );
    },
    onError
  );
}

/**
 * The Flutter app stored AES-encrypted URLs whose key lived only in that one
 * device's secure storage — so no other family member (or reinstall) could
 * ever open a document. New uploads store the plain Storage download URL;
 * access control belongs in Firestore/Storage security rules, not in
 * device-local encryption.
 */
export function isLegacyEncryptedUrl(url: string): boolean {
  return !!url && !url.startsWith('http');
}

export async function uploadDocument(
  familyId: string,
  fileUri: string,
  name: string,
  contentType?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You are not signed in.');

  const response = await fetch(fileUri);
  const blob = await response.blob();

  const path = `families/${familyId}/documents/${Date.now()}_${name.replace(/[^\w.\-]+/g, '_')}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob, contentType ? { contentType } : undefined);
  const url = await getDownloadURL(storageRef);

  await addDoc(collection(db, 'families', familyId, 'documents'), {
    name: name.trim(),
    url,
    storagePath: path,
    contentType: contentType ?? blob.type ?? null,
    uploadedBy: uid,
    uploadedAt: serverTimestamp(),
  });
}

export async function deleteDocument(familyId: string, document: FamilyDocument): Promise<void> {
  await deleteDoc(doc(db, 'families', familyId, 'documents', document.id));
  if (document.url && !isLegacyEncryptedUrl(document.url)) {
    try {
      await deleteObject(ref(storage, document.url));
    } catch {
      // Storage object may already be gone; the listing entry is what matters.
    }
  }
}
