import { getApps, initializeApp } from 'firebase/app';
// @ts-ignore - getReactNativePersistence is exported by the react-native build
// of firebase/auth but is missing from the public type definitions.
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig } from '../config';

const alreadyInitialized = getApps().length > 0;
const app = alreadyInitialized ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = alreadyInitialized
  ? getAuth(app)
  : initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });

export const db = alreadyInitialized
  ? getFirestore(app)
  : initializeFirestore(app, {
      // React Native networking sometimes breaks Firestore's streaming
      // transport; auto-detect and fall back to long polling.
      experimentalAutoDetectLongPolling: true,
    });

export const storage = getStorage(app);
export default app;
