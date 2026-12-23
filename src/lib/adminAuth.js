import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase.js';

/**
 * Server-backed admin check. Mirrors firestore.rules: a real account with an `admin` custom claim
 * or a document at /admins/<uid>. This only decides which UI to show; the rules do the enforcing.
 */
export async function isAdminUser(user) {
  if (!user || user.isAnonymous) return false;
  try {
    const token = await user.getIdTokenResult();
    if (token.claims.admin === true) return true;
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (err) {
    console.warn('Admin check failed:', err.code || err.message);
    return false;
  }
}

export async function isSuperAdminUser(user) {
  if (!user || user.isAnonymous) return false;
  try {
    const token = await user.getIdTokenResult();
    if (token.claims.superadmin === true) return true;
    const snap = await getDoc(doc(db, 'superadmins', user.uid));
    return snap.exists();
  } catch (err) {
    console.warn('Super-admin check failed:', err.code || err.message);
    return false;
  }
}
