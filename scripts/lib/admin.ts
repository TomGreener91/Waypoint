import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Admin SDK for scripts. Targets the local emulators unless FIREBASE_PROJECT names a real
 * project (which then needs Application Default Credentials).
 */
export function initAdmin() {
  const realProject = process.env.FIREBASE_PROJECT;
  if (!realProject) {
    // Ports match firebase.json.
    process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
  }
  const projectId = realProject ?? 'demo-waypoint';
  initializeApp({ projectId });
  return { projectId, emulator: !realProject, auth: getAuth(), db: getFirestore() };
}
