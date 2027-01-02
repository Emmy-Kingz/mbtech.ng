import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, getFirestore, limit, query, terminate, where } from 'firebase/firestore';

const env = process.env;
for (const name of ['FIREBASE_WORKER_EMAIL', 'FIREBASE_WORKER_PASSWORD', 'FIREBASE_WEB_API_KEY', 'FIREBASE_PROJECT_ID']) {
  if (!env[name]) throw new Error('Missing configuration: ' + name);
}

const app = initializeApp({
  apiKey: env.FIREBASE_WEB_API_KEY,
  projectId: env.FIREBASE_PROJECT_ID,
  authDomain: env.FIREBASE_PROJECT_ID + '.firebaseapp.com',
});
const auth = getAuth(app);
const db = getFirestore(app);
const base = ['artifacts', 'mbtech-public-store', 'public', 'data'];
const path = (name) => collection(db, ...base, name);
const passed = [];

async function allowed(label, collectionName, constraints = []) {
  await getDocs(query(path(collectionName), ...constraints));
  passed.push(label);
}

async function denied(label, collectionName) {
  try {
    await getDocs(query(path(collectionName), limit(1)));
  } catch (error) {
    if (error?.code === 'permission-denied') {
      passed.push(label);
      return;
    }
    throw error;
  }
  throw new Error(label + ' unexpectedly succeeded');
}

let stage = 'authentication';
try {
  await signInWithEmailAndPassword(auth, env.FIREBASE_WORKER_EMAIL, env.FIREBASE_WORKER_PASSWORD);

  stage = 'worker queue read';
  await allowed('queue read allowed', 'mbtech_email_jobs', [limit(1)]);

  stage = 'worker consent-filtered lead read';
  await allowed('consented lead query allowed', 'mbtech_connect_leads', [
    where('marketingOptIn', '==', true),
    limit(1),
  ]);

  stage = 'worker sync ledger read';
  await allowed('sync ledger read allowed', 'mbtech_brevo_sync', [limit(1)]);

  stage = 'unfiltered lead denial';
  await denied('unfiltered lead query denied', 'mbtech_connect_leads');

  stage = 'admin-only follow-up denial';
  await denied('admin-only follow-ups denied', 'mbtech_chat_followups');

  stage = 'order denial';
  await denied('order reads denied', 'mbtech_orders');

  stage = 'CRM note denial';
  await denied('CRM note reads denied', 'mbtech_crm_notes');

  console.log(JSON.stringify({ verified: true, checks: passed }));
} catch (error) {
  console.error('Restricted worker verification failed at ' + stage + (error?.code ? ' (' + error.code + ')' : '') + '.');
  process.exitCode = 1;
} finally {
  await signOut(auth).catch(() => {});
  await terminate(db).catch(() => {});
  await deleteApp(app).catch(() => {});
}
