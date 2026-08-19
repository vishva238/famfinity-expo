import { updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from '../lib/firebase';

/**
 * Update the current user's name and (optionally) profile photo.
 * Fix from the Flutter app: updatePhotoURL was called even when no new photo
 * was picked, wiping the existing photo. Here the photo is only touched when
 * a new image was chosen.
 */
export async function updateMyProfile(name: string, newImageUri?: string | null): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You are not signed in.');

  let photoUrl: string | undefined;
  if (newImageUri) {
    const response = await fetch(newImageUri);
    const blob = await response.blob();
    const storageRef = ref(storage, `profile_pictures/${user.uid}`);
    await uploadBytes(storageRef, blob, { contentType: blob.type || 'image/jpeg' });
    photoUrl = await getDownloadURL(storageRef);
  }

  await setDoc(
    doc(db, 'users', user.uid),
    {
      name: name.trim(),
      ...(photoUrl ? { photoUrl } : {}),
    },
    { merge: true }
  );

  await updateProfile(user, {
    displayName: name.trim(),
    ...(photoUrl ? { photoURL: photoUrl } : {}),
  });
}
