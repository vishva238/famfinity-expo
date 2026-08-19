import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You are not signed in.');
  return uid;
}

/**
 * Create a family and point the current user at it.
 * (In the Flutter app the home screen never refreshed after this, leaving the
 * user stuck on the invite screen — the new AuthContext listens to the user
 * doc so navigation reacts automatically.)
 */
export async function createFamily(name: string): Promise<string> {
  const uid = requireUid();
  const familyRef = await addDoc(collection(db, 'families'), {
    name: name.trim() || 'My Family',
    createdAt: serverTimestamp(),
    createdBy: uid,
    members: [uid],
  });
  await setDoc(doc(db, 'users', uid), { familyId: familyRef.id }, { merge: true });
  return familyRef.id;
}

/**
 * Join a family by invite code (the family document ID).
 * Fixes: the code is validated first — the old app blindly ran an update that
 * failed with a cryptic Firestore error for a bad code.
 */
export async function joinFamily(inviteCode: string): Promise<void> {
  const uid = requireUid();
  const code = inviteCode.trim();
  const familyRef = doc(db, 'families', code);
  const snap = await getDoc(familyRef);
  if (!snap.exists()) {
    throw new Error('No family found for that invite code. Double-check it and try again.');
  }
  await updateDoc(familyRef, {
    members: arrayUnion(uid),
    pendingMembers: arrayRemove(auth.currentUser?.email?.toLowerCase() ?? ''),
  });
  await setDoc(doc(db, 'users', uid), { familyId: code }, { merge: true });
}

/** Record an email invite on the family document. */
export async function inviteByEmail(
  familyId: string,
  email: string,
  currentMembers: UserProfile[]
): Promise<void> {
  const cleaned = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
    throw new Error('Please enter a valid email address.');
  }
  if (currentMembers.some((m) => m.email?.toLowerCase() === cleaned)) {
    throw new Error('That person is already a family member.');
  }
  await updateDoc(doc(db, 'families', familyId), {
    pendingMembers: arrayUnion(cleaned),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Remove a member. Also clears the removed user's familyId and their shared
 * location (the old app left both dangling, so removed members kept access).
 */
export async function removeMember(familyId: string, memberId: string): Promise<void> {
  await updateDoc(doc(db, 'families', familyId), {
    members: arrayRemove(memberId),
  });
  try {
    await setDoc(doc(db, 'users', memberId), { familyId: null }, { merge: true });
    await deleteDoc(doc(db, 'families', familyId, 'latest_locations', memberId));
  } catch {
    // Best effort — security rules may prevent editing another user's doc.
  }
}

/** Leave the family yourself. */
export async function leaveFamily(familyId: string): Promise<void> {
  const uid = requireUid();
  await updateDoc(doc(db, 'families', familyId), { members: arrayRemove(uid) });
  try {
    await deleteDoc(doc(db, 'families', familyId, 'latest_locations', uid));
  } catch {
    // best effort
  }
  await setDoc(doc(db, 'users', uid), { familyId: null }, { merge: true });
}

export async function renameFamily(familyId: string, name: string): Promise<void> {
  await updateDoc(doc(db, 'families', familyId), { name: name.trim() });
}
