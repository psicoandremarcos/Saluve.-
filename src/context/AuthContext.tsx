import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  setPersistence,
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
const GOOGLE_REDIRECT_PENDING_KEY = 'saluve_google_redirect_pending';

function getLoginErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return 'Este endereço do Saluve ainda não está autorizado no Firebase Authentication. Adicione o domínio atual em Authentication > Settings > Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'O acesso com Google está desativado no Firebase Authentication. Ative o provedor Google em Authentication > Sign-in method.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Tente novamente ou permita pop-ups para este endereço.';
    case 'auth/popup-closed-by-user':
      return '';
    case 'auth/network-request-failed':
      return 'Falha de conexão com o serviço de autenticação do Google. Verifique a internet e tente novamente.';
    case 'auth/invalid-api-key':
      return 'A chave de configuração do Firebase foi recusada. Verifique a configuração do projeto.';
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return 'Este navegador não está permitindo salvar a sessão do Google. Abra o Saluve diretamente no Chrome, fora de uma janela interna de outro aplicativo.';
    default: {
      if (code) {
        return `Falha no login (${code}). Verifique a configuração do Google/Firebase para este endereço.`;
      }
      // Preserve actionable errors raised by the app itself (for example,
      // blocked sessionStorage on mobile) instead of hiding them behind a generic message.
      if (error instanceof Error && error.message.trim()) {
        return error.message;
      }
      return 'Não foi possível concluir o login com Google. Tente novamente.';
    }
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    testConnection();

    // Resolve Google's redirect callback BEFORE observing auth state.
    // This prevents the initial signed-out event from sending mobile users
    // back to the login screen while Firebase is still restoring the session.
    const initializeAuth = async () => {
      let returnedFromGoogleRedirect = false;
      try {
        returnedFromGoogleRedirect =
          window.sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
      } catch {
        // Storage may be unavailable in embedded browsers; continue auth restoration.
      }

      try {
        const redirectResult = await getRedirectResult(auth);
        if (returnedFromGoogleRedirect && !redirectResult && !auth.currentUser && !cancelled) {
          setAuthError(
            'O Google devolveu o navegador ao Saluve, mas o Firebase não recebeu uma credencial de login. Isso indica falha no retorno OAuth (domínio/handler do Firebase), antes da leitura do seu perfil.'
          );
        }
      } catch (error) {
        const message = getLoginErrorMessage(error);
        if (!cancelled && message) setAuthError(message);
      } finally {
        try {
          window.sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
        } catch {
          // Ignore unavailable session storage.
        }
      }

      if (cancelled) return;

      unsubscribe = onAuthStateChanged(auth, async (user) => {
        setFirebaseUser(user);

        if (!user) {
          setProfile(null);
          if (returnedFromGoogleRedirect) {
            setAuthError((current) =>
              current ||
              'O retorno do Google terminou, mas o Firebase não restaurou uma sessão autenticada. O problema está no fluxo OAuth/persistência, não na autorização do perfil.'
            );
          }
          setAuthReady(true);
          return;
        }

        setAuthError(null);
        setAuthReady(false);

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
            setAuthError('O Google autenticou sua conta, mas o Saluve não conseguiu sincronizar seu perfil no Firestore. Verifique as regras de acesso e tente novamente.');
          }
        } finally {
          setAuthReady(true);
        }
      });
    };

    void initializeAuth();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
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
        console.error('Falha ao carregar perfil do usuário:', err);
        setAuthError('Sua conta foi autenticada, mas não foi possível consultar sua autorização no Firestore. Verifique as regras de acesso.');
      }
    );
    return () => unsub();
  }, [authReady, uid]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const isMobileBrowser =
        typeof window !== 'undefined' &&
        /Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent);

      if (isMobileBrowser) {
        // Explicitly persist the Firebase session before leaving for Google.
        // Some Android browsers/webviews do not reliably retain the default
        // persistence across an OAuth redirect unless it is set first.
        await setPersistence(auth, browserLocalPersistence);
        try {
          window.sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
        } catch {
          throw new Error('O navegador bloqueou o armazenamento temporário necessário para concluir o retorno do Google.');
        }
        await signInWithRedirect(auth, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (err) {
      try {
        window.sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
      } catch {
        // Ignore unavailable session storage.
      }
      const message = getLoginErrorMessage(err);
      if (message) setAuthError(message);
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
