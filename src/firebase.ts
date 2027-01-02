import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'id';
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const firebaseProjectId = firebaseConfig.projectId;
export const firebaseAuthDomain = firebaseConfig.authDomain;

export interface ProvisionAccountResult {
  uid: string;
  mode: 'created' | 'linked_existing';
  verificationEmailSent: boolean;
  verificationEmailError?: string;
  alreadyEmailVerified: boolean;
}

export async function provisionUserAuthAccount(
  email: string,
  initialPassword: string
): Promise<ProvisionAccountResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const secondaryName = 'super-admin-user-provisioning';
  const secondaryApp =
    getApps().find((existingApp) => existingApp.name === secondaryName) ||
    initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  secondaryAuth.languageCode = 'id';

  try {
    let mode: 'created' | 'linked_existing' = 'created';
    let user;

    try {
      const credential = await createUserWithEmailAndPassword(
        secondaryAuth,
        normalizedEmail,
        initialPassword
      );
      user = credential.user;
    } catch (createErr) {
      const createCode =
        typeof createErr === 'object' && createErr !== null && 'code' in createErr
          ? String((createErr as { code?: string }).code || '')
          : '';
      if (createCode === 'auth/email-already-in-use') {
        try {
          const existingCred = await signInWithEmailAndPassword(
            secondaryAuth,
            normalizedEmail,
            initialPassword
          );
          user = existingCred.user;
          mode = 'linked_existing';
        } catch (signInErr) {
          const signInCode =
            typeof signInErr === 'object' && signInErr !== null && 'code' in signInErr
              ? String((signInErr as { code?: string }).code || '')
              : '';
          if (
            signInCode === 'auth/invalid-credential' ||
            signInCode === 'auth/wrong-password'
          ) {
            const wrapped = new Error('auth/email-already-in-use-wrong-password') as Error & {
              code?: string;
            };
            wrapped.code = 'auth/email-already-in-use-wrong-password';
            throw wrapped;
          }
          throw signInErr;
        }
      } else {
        throw createErr;
      }
    }

    const alreadyEmailVerified = Boolean(user.emailVerified);
    let verificationEmailSent = false;
    let verificationEmailError: string | undefined;

    if (!alreadyEmailVerified) {
      try {
        await sendEmailVerification(user);
        verificationEmailSent = true;
      } catch (verifyErr) {
        const verifyCode =
          typeof verifyErr === 'object' && verifyErr !== null && 'code' in verifyErr
            ? String((verifyErr as { code?: string }).code || '')
            : '';
        verificationEmailError =
          verifyCode || (verifyErr instanceof Error ? verifyErr.message : String(verifyErr));
      }
    }

    return {
      uid: user.uid,
      mode,
      verificationEmailSent,
      verificationEmailError,
      alreadyEmailVerified,
    };
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
  }
}

export interface ConnectionCheckResult {
  connected: boolean;
  databaseId: string;
  projectId: string;
  error?: string;
}

export async function testConnection(): Promise<ConnectionCheckResult> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      connected: true,
      databaseId: firebaseConfig.firestoreDatabaseId,
      projectId: firebaseConfig.projectId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return {
        connected: false,
        databaseId: firebaseConfig.firestoreDatabaseId,
        projectId: firebaseConfig.projectId,
        error: message,
      };
    }
    // A permission-denied response before sign-in confirms the named Firestore database is reachable and rules are active.
    if (message.includes('Missing or insufficient permissions') || message.includes('permission-denied')) {
      return {
        connected: true,
        databaseId: firebaseConfig.firestoreDatabaseId,
        projectId: firebaseConfig.projectId,
      };
    }
    console.error('Firebase connection check failed:', message);
    return {
      connected: false,
      databaseId: firebaseConfig.firestoreDatabaseId,
      projectId: firebaseConfig.projectId,
      error: message,
    };
  }
}

void testConnection();
