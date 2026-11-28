import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Firestore,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { EstimateProject } from '../types/furniture';

// Public Firebase Web App config: prefers Vercel / Vite env vars, falls back to user's modu3d-studioestimate config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAuz9dK1NeCc4MSyucwKHFchuOl6y4x0RI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'modu3d-studioestimate.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'modu3d-studioestimate',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'modu3d-studioestimate.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '649624795556',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:649624795556:web:a24f44b912ebae78dde931',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };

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

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; message?: string }> {
  if (!db) return { ok: false, message: 'Firebase is not configured.' };
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return { ok: false, message: 'Firestore client is offline. Check Firebase config or network.' };
    }
    // Permission denied on test/connection still confirms server reachability
    return { ok: true };
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) throw new Error('Firebase Authentication is not configured.');
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

const PROJECTS_COLLECTION = 'projects';

function sanitizeForFirestore<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function subscribeUserProjects(
  uid: string,
  onProjects: (projects: EstimateProject[]) => void,
  onError: (message: string) => void,
): () => void {
  if (!db) return () => {};
  const q = query(collection(db, PROJECTS_COLLECTION), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: EstimateProject[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as EstimateProject;
        if (data && data.id) {
          list.push(data);
        }
      });
      list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onProjects(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, PROJECTS_COLLECTION);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError(info.error);
    },
  );
}

export async function saveProjectToCloud(uid: string, project: EstimateProject): Promise<void> {
  if (!db) return;
  const path = `${PROJECTS_COLLECTION}/${project.id}`;
  const payload = sanitizeForFirestore({
    ...project,
    ownerUid: uid,
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, PROJECTS_COLLECTION, project.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProjectFromCloud(projectId: string): Promise<void> {
  if (!db) return;
  const path = `${PROJECTS_COLLECTION}/${projectId}`;
  try {
    await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function getFirebaseProjectId(): string {
  return firebaseConfig.projectId;
}
