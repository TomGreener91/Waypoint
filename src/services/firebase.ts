import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { logger } from '@/utils/logger';

// Keep in sync with `emulators` in firebase.json.
const EMULATOR_HOST = '127.0.0.1';
const EMULATOR_PORTS = { auth: 9099, firestore: 8080, functions: 5001 } as const;

/** Firebase app built from VITE_FIREBASE_* env vars, so switching projects is config only. */
export const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

/** Shared Auth instance. */
export const auth = getAuth(app);

/** Shared Firestore instance. */
export const db = getFirestore(app);

/** Shared Cloud Functions instance (London). */
export const functions = getFunctions(app, 'europe-west2');

// Development mode always talks to the local emulators, never a real project.
if (import.meta.env.MODE === 'development') {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`, {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, EMULATOR_HOST, EMULATOR_PORTS.firestore);
  connectFunctionsEmulator(functions, EMULATOR_HOST, EMULATOR_PORTS.functions);
  logger.info(`Firebase emulators connected (project ${app.options.projectId})`);
}
