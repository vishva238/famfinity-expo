import * as Location from 'expo-location';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { MemberLocation } from '../types';

let subscription: Location.LocationSubscription | null = null;
let trackingFor: string | null = null;

export function subscribeFamilyLocations(
  familyId: string,
  onData: (locations: MemberLocation[]) => void,
  onError: (e: Error) => void
) {
  return onSnapshot(
    collection(db, 'families', familyId, 'latest_locations'),
    (snap) => {
      onData(
        snap.docs
          .map((d) => d.data() as MemberLocation)
          .filter(
            (l) =>
              typeof l.latitude === 'number' && typeof l.longitude === 'number'
          )
      );
    },
    onError
  );
}

async function saveLocation(
  familyId: string,
  userId: string,
  coords: { latitude: number; longitude: number }
): Promise<void> {
  await setDoc(
    doc(db, 'families', familyId, 'latest_locations', userId),
    {
      latitude: coords.latitude,
      longitude: coords.longitude,
      userId,
      timestamp: serverTimestamp(),
    },
    { merge: true }
  );
}

/**
 * Foreground location sharing. Returns true if tracking is active.
 * Unlike the Flutter app this never throws into the UI for a denied
 * permission — the map screen shows a friendly banner instead.
 */
export async function startTracking(familyId: string, userId: string): Promise<boolean> {
  if (subscription && trackingFor === `${familyId}/${userId}`) return true;
  stopTracking();

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== Location.PermissionStatus.GRANTED) return false;

  try {
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    await saveLocation(familyId, userId, current.coords);
  } catch {
    // First fix can fail (e.g. location services off); the watcher below
    // still delivers positions once available.
  }

  subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      distanceInterval: 50,
      timeInterval: 60_000,
    },
    (position) => {
      saveLocation(familyId, userId, position.coords).catch(() => undefined);
    }
  );
  trackingFor = `${familyId}/${userId}`;
  return true;
}

export function stopTracking(): void {
  subscription?.remove();
  subscription = null;
  trackingFor = null;
}
