import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { ChatMessage } from '../types';

/**
 * Newest 200 messages, newest-first (rendered with an inverted FlatList so
 * the view naturally sticks to the bottom — the Flutter app fought scroll
 * position with post-frame callbacks).
 */
export function subscribeMessages(
  familyId: string,
  onData: (messages: ChatMessage[]) => void,
  onError: (e: Error) => void
) {
  const q = query(
    collection(db, 'families', familyId, 'chat'),
    orderBy('timestamp', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            message: data.message ?? '',
            senderId: data.senderId ?? '',
            senderName: data.senderName ?? 'Unknown',
            timestamp: data.timestamp ?? null,
          };
        })
      );
    },
    onError
  );
}

export async function sendMessage(familyId: string, message: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You are not signed in.');
  const text = message.trim();
  if (!text) return;
  await addDoc(collection(db, 'families', familyId, 'chat'), {
    message: text,
    senderId: user.uid,
    senderName: user.displayName ?? user.email ?? 'Unknown',
    timestamp: serverTimestamp(),
  });
}
