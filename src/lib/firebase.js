import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAuth } from 'firebase/auth';
import { getFunctions } from 'firebase/functions';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection } from 'firebase/firestore';
import { firebaseConfig, APP_ID, FIREBASE_APPCHECK_SITE_KEY } from './config.js';

export const app = initializeApp(firebaseConfig);

// App Check is enabled when the public reCAPTCHA v3 site key is configured in the build environment.
export const appCheck = FIREBASE_APPCHECK_SITE_KEY
  ? (() => {
      try {
        return initializeAppCheck(app, { provider: new ReCaptchaV3Provider(FIREBASE_APPCHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
      } catch (error) {
        console.warn('Firebase App Check could not start:', error.code || error.message);
        return null;
      }
    })()
  : null;

export const auth = getAuth(app);
export const functions = getFunctions(app, 'europe-west1');

// Offline-first: cached catalog renders instantly on repeat visits and survives flaky networks.
// Long-polling auto-detect replaces the old forced long-polling (which was slow on good connections).
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  experimentalAutoDetectLongPolling: true,
});

export const col = (name) => collection(db, 'artifacts', APP_ID, 'public', 'data', name);
