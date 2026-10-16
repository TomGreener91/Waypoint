import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';

// Imported by every function module before it defines functions, so these apply to all of them.
// Run every function in London, next to Firestore.
setGlobalOptions({ region: 'europe-west2' });

initializeApp();

/** Admin Firestore; bypasses Security Rules, so only server-owned fields are written here. */
export const db = getFirestore();
