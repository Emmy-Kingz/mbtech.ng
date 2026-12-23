import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const [uid, ...flags] = process.argv.slice(2).map((value) => value.trim());
const isSuperAdmin = flags.includes('--superadmin');

if (!uid) {
  console.error('Usage: npm run admin:add -- <AUTH_USER_UID> [--superadmin]');
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });

const db = getFirestore();

await db.collection('admins').doc(uid).set({
  isAdmin: true,
  updatedAt: FieldValue.serverTimestamp(),
}, { merge: true });

if (isSuperAdmin) {
  await db.collection('superadmins').doc(uid).set({
    isSuperAdmin: true,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });

  const user = await getAuth().getUser(uid);
  await getAuth().setCustomUserClaims(uid, {
    ...user.customClaims,
    admin: true,
    superadmin: true,
  });
}

console.log(`${isSuperAdmin ? 'Super-admin' : 'Admin'} ${uid} added.`);
