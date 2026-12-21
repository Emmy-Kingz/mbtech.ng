import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection } from 'firebase/firestore';
import { firebaseConfig, APP_ID } from './config.js';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Offline-first: cached catalog renders instantly on repeat visits and survives flaky networks.
// Long-polling auto-detect replaces the old forced long-polling (which was slow on good connections).
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  experimentalAutoDetectLongPolling: true,
});

export const col = (name) => collection(db, 'artifacts', APP_ID, 'public', 'data', name);
