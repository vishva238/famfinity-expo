import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Family, UserProfile } from '../types';
import { startTracking, stopTracking } from '../services/locationService';

interface AuthContextValue {
  /** Firebase auth user (undefined while restoring the session). */
  user: User | null;
  /** users/{uid} document. */
  profile: UserProfile | null;
  /** families/{familyId} document, when the user belongs to one. */
  family: Family | null;
  /** Profiles of all family members, in the family's member order. */
  members: UserProfile[];
  /** True until auth state AND the user doc have loaded. */
  initializing: boolean;
  /** True when location sharing is running. */
  locationSharing: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  family: null,
  members: [],
  initializing: true,
  locationSharing: false,
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [locationSharing, setLocationSharing] = useState(false);
  const memberCacheRef = useRef<Map<string, UserProfile>>(new Map());

  // 1. Auth state.
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  // 2. users/{uid} doc — reactive, so joining/creating/leaving a family
  //    automatically switches screens (the Flutter app read this once in
  //    initState and got stuck on stale state).
  useEffect(() => {
    setProfile(null);
    setProfileReady(false);
    if (!user) {
      setProfileReady(true);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setProfile(
          snap.exists()
            ? ({ id: snap.id, ...snap.data() } as UserProfile)
            : { id: user.uid, name: user.displayName ?? '', email: user.email ?? '' }
        );
        setProfileReady(true);
      },
      () => setProfileReady(true)
    );
    return unsub;
  }, [user?.uid]);

  // 3. families/{familyId} doc.
  const familyId = profile?.familyId ?? null;
  useEffect(() => {
    setFamily(null);
    if (!familyId) return;
    const unsub = onSnapshot(
      doc(db, 'families', familyId),
      (snap) => {
        if (!snap.exists()) {
          setFamily(null);
          return;
        }
        const data = snap.data();
        setFamily({
          id: snap.id,
          name: data.name ?? 'My Family',
          createdAt: data.createdAt,
          createdBy: data.createdBy,
          members: (data.members ?? []) as string[],
          pendingMembers: (data.pendingMembers ?? []) as string[],
        });
      },
      () => setFamily(null)
    );
    return unsub;
  }, [familyId]);

  // 4. Member profiles (cached; refreshed when the member list changes).
  const membersKey = family ? family.members.join(',') : '';
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!family) {
        setMembers([]);
        return;
      }
      const results = await Promise.all(
        family.members.map(async (uid) => {
          try {
            const snap = await getDoc(doc(db, 'users', uid));
            const p: UserProfile = snap.exists()
              ? ({ id: uid, ...snap.data() } as UserProfile)
              : { id: uid, name: 'Unknown member' };
            memberCacheRef.current.set(uid, p);
            return p;
          } catch {
            return memberCacheRef.current.get(uid) ?? { id: uid, name: 'Unknown member' };
          }
        })
      );
      if (!cancelled) setMembers(results);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [membersKey]);

  // 5. Location sharing follows family membership.
  useEffect(() => {
    let cancelled = false;
    if (user && familyId && family?.members.includes(user.uid)) {
      startTracking(familyId, user.uid)
        .then((ok) => {
          if (!cancelled) setLocationSharing(ok);
        })
        .catch(() => {
          if (!cancelled) setLocationSharing(false);
        });
    } else {
      stopTracking();
      setLocationSharing(false);
    }
    return () => {
      cancelled = true;
    };
  }, [user?.uid, familyId, family ? family.members.includes(user?.uid ?? '') : false]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      family,
      members,
      initializing: !authReady || (!!user && !profileReady),
      locationSharing,
    }),
    [user, profile, family, members, authReady, profileReady, locationSharing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
