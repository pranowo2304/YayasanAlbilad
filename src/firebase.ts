import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const firebaseProjectId = firebaseConfig.projectId;

export async function provisionUserAuthAccount(email: string, initialPassword: string): Promise<void> {
  const secondaryName = 'super-admin-user-provisioning';
  const secondaryApp =
    getApps().find((existingApp) => existingApp.name === secondaryName) ||
    initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim().toLowerCase(),
      initialPassword
    );
    await sendEmailVerification(credential.user);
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
