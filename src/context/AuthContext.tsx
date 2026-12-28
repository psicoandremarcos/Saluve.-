import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithCredential,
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
    case 'SIGN_IN_CANCELED':
    case 'auth/sign-in-canceled':
      return '';
    case 'CREDENTIAL_NOT_AVAILABLE':
      return 'Nenhuma conta Google disponivel neste aparelho. Adicione uma conta Google nas configuracoes do Android e tente novamente.';
    case 'DEVELOPER_ERROR':
      return 'Configuracao do login Google no Android incompleta (SHA-1/cliente OAuth). Avise o suporte.';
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

    // Recover any redirect flow started by an older app version, then observe
    // the authenticated user. New sign-ins use a popup to avoid storage-partitioned
    // redirect failures on mobile browsers.
    const initializeAuth = async () => {
      try {
        await getRedirectResult(auth);
      } catch (error) {
        const message = getLoginErrorMessage(error);
        if (!cancelled && message) setAuthError(message);
      }


      if (cancelled) return;

      unsubscribe = onAuthStateChanged(auth, async (user) => {
        setFirebaseUser(user);

        if (!user) {
          setProfile(null);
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
      if (Capacitor.isNativePlatform()) {
        // No APK o popup do Firebase fica em tela branca dentro da WebView;
        // usa o seletor de contas nativo do Android e entrega a credencial
        // ao SDK JS (skipNativeAuth), mantendo a sessao usada pelo Firestore.
        const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
        let result; try { result = await FirebaseAuthentication.signInWithGoogle(); } catch (nativeError) { const nativeMessage = nativeError instanceof Error ? nativeError.message : String(nativeError); if (!/no credentials|credential.*not available|CREDENTIAL_NOT_AVAILABLE/i.test(nativeMessage)) throw nativeError; result = await FirebaseAuthentication.signInWithGoogle({ useCredentialManager: false }); }
        const idToken = result.credential?.idToken;
        if (!idToken) throw new Error('O login nativo do Google nao retornou credencial.');
        await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (err) {
      const message = getLoginErrorMessage(err);
      if (message) setAuthError(message);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
        await FirebaseAuthentication.signOut();
      } catch { /* sessao JS e encerrada abaixo de qualquer forma */ }
    }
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

  const isAdmin = Boolean(firebaseUser && isMainAdminEmail(firebaseUser.email));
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
