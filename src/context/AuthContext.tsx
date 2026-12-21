import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isMainAdminEmail,
  OperationType,
  testConnection,
} from '../lib/firebase';
import type { UserProfile } from '../types/saluve';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authError: string | null;
  isAdmin: boolean;
  isApproved: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateMyProfile: (displayName: string, specialty: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        const mainAdmin = isMainAdminEmail(user.email);

        if (!snap.exists()) {
          const initialProfile = {
            uid: user.uid,
            email: (user.email || '').toLowerCase(),
            displayName: (user.displayName || user.email?.split('@')[0] || 'Profissional').slice(0, 120),
            specialty: mainAdmin ? 'Administração Principal' : '',
            role: mainAdmin ? 'admin' : 'professional',
            status: mainAdmin ? 'approved' : 'pending',
            requestedAt: serverTimestamp(),
            ...(mainAdmin ? { approvedAt: serverTimestamp() } : {}),
            lastAccessAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
        } else {
          await updateDoc(userRef, {
            lastAccessAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        } catch {
          setAuthError('Não foi possível sincronizar seu perfil de acesso. Tente novamente.');
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Live subscription to current user's profile so suspension/approval takes effect immediately
  const uid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const userRef = doc(db, 'users', uid);
    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    );
    return () => unsub();
  }, [authReady, uid]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) return;
      setAuthError('Não foi possível concluir o login com Google. Tente novamente.');
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setProfile(null);
  }, []);

  const updateMyProfile = useCallback(
    async (displayName: string, specialty: string) => {
      if (!firebaseUser) return;
      const ref = doc(db, 'users', firebaseUser.uid);
      try {
        await updateDoc(ref, {
          displayName: displayName.trim().slice(0, 120) || 'Profissional',
          specialty: specialty.trim().slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser]
  );

  const isAdmin =
    Boolean(firebaseUser && isMainAdminEmail(firebaseUser.email)) ||
    (profile?.role === 'admin' && profile?.status === 'approved');
  const isApproved = isAdmin || profile?.status === 'approved';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        authError,
        isAdmin,
        isApproved,
        signInWithGoogle,
        signOut,
        updateMyProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
