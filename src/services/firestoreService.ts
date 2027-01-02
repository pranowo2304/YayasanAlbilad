import { auth, db, testConnection, ConnectionCheckResult } from '../firebase';
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  getDoc,
  query,
  where,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { DonationEvent, SystemUser, UserAccess } from '../types';

export function normalizeUserEmailKey(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/@/g, '__at__')
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 128);
}

export function buildUserAccessRecord(user: SystemUser): UserAccess {
  const normalizedEmail = user.email.trim().toLowerCase();
  return {
    id: normalizeUserEmailKey(normalizedEmail),
    userId: user.id,
    name: user.name.trim(),
    email: normalizedEmail,
    role: user.role,
    unit: user.unit,
    status: user.status,
    ...(user.authUid ? { authUid: user.authUid } : {}),
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function stripUndefined<T extends Record<string, unknown>>(item: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(item)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export async function checkFirestoreConnection(): Promise<ConnectionCheckResult> {
  return await testConnection();
}

export async function fetchCollection<T>(collectionName: string, maxItems = 500): Promise<T[]> {
  try {
    const q = query(collection(db, collectionName), limit(maxItems));
    const querySnapshot = await getDocs(q);
    const items: T[] = [];
    querySnapshot.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...docSnap.data() } as T);
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function fetchActiveDonationEvents(): Promise<DonationEvent[]> {
  const path = 'donationEvents';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'Aktif'),
      limit(50)
    );
    const querySnapshot = await getDocs(q);
    const items: DonationEvent[] = [];
    querySnapshot.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...docSnap.data() } as DonationEvent);
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchDocument<T>(collectionName: string, docId: string): Promise<T | null> {
  const path = `${collectionName}/${docId}`;
  try {
    const docSnap = await getDoc(doc(db, collectionName, docId));
    if (docSnap.exists()) {
      return docSnap.data() as T;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDocument<T extends { id?: string }>(
  collectionName: string,
  item: T,
  customId?: string
): Promise<void> {
  const docId = customId || item.id || 'main';
  const path = `${collectionName}/${docId}`;
  try {
    const payload = stripUndefined(item as unknown as Record<string, unknown>);
    await setDoc(doc(db, collectionName, docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocument(collectionName: string, id: string): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDocumentsBatch<T extends { id: string }>(
  collectionName: string,
  items: T[]
): Promise<void> {
  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const chunk = items.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((item) => {
        const payload = stripUndefined(item as unknown as Record<string, unknown>);
        batch.set(doc(db, collectionName, item.id), payload);
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, collectionName);
  }
}
