import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, getFirestore, setLogLevel } from 'firebase/firestore';

// Silence non-error info logs from Firestore
try {
  setLogLevel('error');
} catch {}

const rawFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function hasValue(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

// True only when the three required Firebase web app values are present.
export const isFirebaseConfigured = hasValue(rawFirebaseConfig.apiKey)
  && hasValue(rawFirebaseConfig.projectId)
  && hasValue(rawFirebaseConfig.appId);

// When env values are missing in a local or preview build, fall back to inert
// placeholders so module initialization never throws and the UI can show a
// clear setup message instead of a blank screen.
const firebaseConfig = isFirebaseConfigured
  ? rawFirebaseConfig
  : {
      ...rawFirebaseConfig,
      apiKey: rawFirebaseConfig.apiKey || 'missing-api-key',
      authDomain: rawFirebaseConfig.authDomain || 'missing-project.firebaseapp.com',
      projectId: rawFirebaseConfig.projectId || 'missing-project',
      appId: rawFirebaseConfig.appId || 'missing-app-id',
    };

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const databaseId = import.meta.env.VITE_FIRESTORE_DATABASE_ID || '(default)';

let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, {
    localCache: persistentLocalCache({})
  }, databaseId);
} catch {
  firestoreDb = getFirestore(app, databaseId);
}

export const db = firestoreDb;
export const auth = getAuth(app);
export default app;
