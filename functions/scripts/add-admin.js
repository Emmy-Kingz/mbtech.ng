import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const uid = process.argv[2]?.trim();

if (!uid) {
  console.error('Usage: npm run admin:add -- <AUTH_USER_UID>');
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });

const db = getFirestore();

await db.collection('admins').doc(uid).set({
  isAdmin: true,
  updatedAt: FieldValue.serverTimestamp(),
}, { merge: true });

console.log(`Admin ${uid} added.`);
