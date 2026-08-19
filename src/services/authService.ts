import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithCredential,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

/**
 * Register with email/password.
 * Fixes from the Flutter app:
 *  - displayName is set on the auth user (chat used to show "Anonymous")
 *  - the users/{uid} doc write is awaited (used to be fire-and-forget)
 */
export async function registerWithEmail(
  email: string,
  password: string,
  name: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: name.trim() });
  await setDoc(
    doc(db, 'users', cred.user.uid),
    {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

/** Complete a Google sign-in given an ID token from expo-auth-session. */
export async function signInWithGoogleIdToken(idToken: string): Promise<User> {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  const user = result.user;

  // Create the users/{uid} doc for first-time Google users.
  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists()) {
    await setDoc(doc(db, 'users', user.uid), {
      name: user.displayName ?? 'Google User',
      email: (user.email ?? '').toLowerCase(),
      photoUrl: user.photoURL ?? null,
      createdAt: serverTimestamp(),
    });
  }
  return user;
}

export async function signOut(): Promise<void> {
  await fbSignOut(auth);
}
