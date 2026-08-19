/**
 * App-level configuration.
 *
 * Firebase values are taken from the existing "famifinity" Firebase project
 * (same backend the old Flutter app used), so all existing Firestore data
 * keeps working.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyCZtKBN4g2IDMX4YDLjgDylYjlIqWt4SS4',
  authDomain: 'famifinity.firebaseapp.com',
  projectId: 'famifinity',
  storageBucket: 'famifinity.firebasestorage.app',
  messagingSenderId: '62454339484',
  appId: '1:62454339484:android:912d3a78a528838f751a59',
};

/**
 * Optional: native Google Sign-In via expo-auth-session.
 *
 * The Google button is hidden until these are filled in. See README.md
 * ("Enabling Google Sign-In") for how to create these OAuth client IDs.
 */
export const googleAuthConfig = {
  // Web client ID from the Firebase project (already exists):
  webClientId:
    '62454339484-8imdcuuqrms054dpll2u4ofbsoucn8le.apps.googleusercontent.com',
  // Create these in Google Cloud Console → Credentials, then paste here:
  androidClientId: '',
  iosClientId: '',
};

export const googleSignInEnabled = !!(
  googleAuthConfig.androidClientId || googleAuthConfig.iosClientId
);
