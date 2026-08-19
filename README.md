# FamFinity (React Native / Expo)

Family organizer app — shared lists, family chat, calendar, documents and live
location sharing. This is the React Native (Expo) rewrite of the original
Flutter app, using the **same Firebase backend** (`famifinity` project), so all
existing users, families and data keep working.

## Features

- **Auth** — email/password sign-in and registration (Google Sign-In optional, see below)
- **Family** — create a family or join with an invite code; invite by email; member management
- **Lists** — shared lists with checkable items (long-press to delete)
- **Chat** — real-time family chat with day separators and sender colors
- **Calendar** — month view with event dots and a per-day agenda (long-press an event to delete)
- **Documents** — upload any file to Firebase Storage, open/download, delete
- **Location** — live family map (OpenStreetMap/Leaflet) with member markers

## Bugs from the Flutter app fixed in this rewrite

1. **Calendar showed no events** — the data source was an empty stub; events now render.
2. **Creating a family left you stuck** on the invite screen; navigation is now reactive.
3. **Joining with a wrong invite code** produced a cryptic crash; the code is validated first.
4. **Document download was unimplemented**; documents now open properly.
5. **Documents were AES-encrypted with a device-local key**, so no other family member could ever open them. New uploads store normal Storage URLs (protect them with security rules — see `firestore.rules`). Old uploads are flagged as legacy and need re-uploading.
6. **Chat showed "Anonymous"** for email users because registration never set the display name.
7. **Profile name edits were overwritten** by background reloads while typing.
8. **Profile photo got wiped** on every profile save that didn't include a new photo.
9. **Removing a member left them with full access** (their `familyId` still pointed at the family); now cleaned up, and enforceable via the included security rules.
10. **List items containing a dot** corrupted the Firestore document (dotted field paths); updates now use safe field paths.
11. **Removing a member crashed** the profile screen (missing Provider scope in Flutter).
12. **Geolocator API mismatch** that no longer compiled with the pinned version; replaced by `expo-location`.
13. Assorted: no error surfacing (silent `print`), stuck spinners on slow loads, scroll-jumping in chat.

## Project layout

```
App.tsx                  Navigation root (auth → family setup → tabs, all reactive)
src/config.ts            Firebase + Google OAuth configuration
src/lib/firebase.ts      Firebase initialization (Auth persistence, Firestore, Storage)
src/context/AuthContext  Auth/profile/family/members state, location tracking lifecycle
src/services/            Firestore/Storage logic per feature
src/screens/             UI screens
.github/workflows/       CI builds (Android APK + unsigned iOS IPA)
firestore.rules          Suggested Firestore security rules
```

## Building with GitHub Actions (no local setup needed)

1. Push this folder to a GitHub repository (as the repo root, or as a
   `famfinity-expo/` subfolder — the workflow auto-detects both). If you use a
   subfolder, move `.github/` to the repo root.
2. GitHub → **Actions** tab → the "Build FamFinity apps" workflow runs on every
   push to `main`/`master` (or trigger it manually via **Run workflow**).
3. Download from the run's **Artifacts** section:
   - **FamFinity-android-apk** — installable APK. Send it to any Android phone,
     open it, allow "install unknown apps", done.
   - **FamFinity-ios-unsigned-ipa** — an *unsigned* iOS build.

### About iOS installation

Apple does not allow installing unsigned apps directly. To run the iOS build on
a phone you need one of:

- **Sideloading** the unsigned IPA with a tool like AltStore/Sideloadly (uses
  your free Apple ID, re-sign lasts 7 days), or
- **A paid Apple Developer account ($99/yr)** for TestFlight distribution — the
  cleanest path is then [EAS Build](https://docs.expo.dev/build/setup/):
  `npm i -g eas-cli && eas build -p ios`, which handles certificates for you.

## Running locally (if you ever can)

```bash
npm install
npx expo start        # scan the QR code with the Expo Go app
```

Everything except location permissions on iOS works in Expo Go.

## Firebase setup notes

- Config lives in `src/config.ts` and points at the existing **famifinity**
  Firebase project. No `google-services.json` / `GoogleService-Info.plist` is
  needed — the app uses the Firebase JS SDK.
- **Strongly recommended:** apply `firestore.rules` in the Firebase console
  (Firestore → Rules). Also lock down Storage rules similarly
  (Storage → Rules): allow reads/writes only for authenticated users.
- Make sure **Email/Password** is enabled in Firebase console →
  Authentication → Sign-in method.

## Enabling Google Sign-In (optional)

The Google button is hidden until configured:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   (project *famifinity*) create OAuth client IDs:
   - **Android**: package `com.famifinity.family_organizer`, SHA-1 = the value
     printed in the Android CI build log (step "Print signing certificate SHA-1").
   - **iOS**: bundle ID `com.famifinity.familyorganizer`.
2. Paste both IDs into `googleAuthConfig` in `src/config.ts` and rebuild.

## Not carried over (by design)

- **Push notifications** — the Flutter app only logged an FCM token; real
  notifications need a server/Cloud Function to send them. Can be added later
  with `expo-notifications`.
- **In-app purchases, confetti/shimmer effects** — unused dependencies in the
  Flutter app with no wired-up functionality.
