import { setGlobalOptions } from 'firebase-functions/v2';

// Run every function in London, next to Firestore.
setGlobalOptions({ region: 'europe-west2' });
