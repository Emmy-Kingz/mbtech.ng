import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '../lib/firebase.js';
import { APP_ID, COLLECTIONS } from '../lib/config.js';
import { normalizePhone } from '../lib/utils.js';
import { toast, withBusy, refreshIcons } from '../lib/ui.js';

const $ = (id) => document.getElementById(id);
let profileCreatedAt = null;

function waitForAuthUser() {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    let unsubscribe = () => {};
    unsubscribe = onAuthStateChanged(auth, (u) => {
      unsubscribe?.();
      resolve(u);
    });
  });
}

export async function loadProfile() {
  const u = await waitForAuthUser();
  if (!u || u.isAnonymous) {
    openProfileAuth();
    return;
  }

  $('profile-email').value = u.email || '';
  $('profile-name').value = u.displayName || '';

  try {
    const snap = await getDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', COLLECTIONS.users, u.uid));
    if (snap.exists()) {
      const profile = snap.data();
      profileCreatedAt = profile.createdAt || null;
      $('profile-name').value = profile.name || u.displayName || '';
      $('profile-phone').value = profile.phone || '';
      $('profile-address').value = profile.address || '';
    }
  } catch (err) {
    console.warn('Profile load failed:', err.code || err.message);
  }
  refreshIcons();
}

function openProfileAuth() {
  document.dispatchEvent(new CustomEvent('mbtech-open-auth'));
}

export function initProfile() {
  $('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = auth.currentUser;
    if (!u || u.isAnonymous) return openProfileAuth();

    const name = $('profile-name').value.trim();
    const phone = normalizePhone($('profile-phone').value);
    const address = $('profile-address').value.trim();
    if (name.length < 2) return toast('Please enter your full name.', 'error');
    if ($('profile-phone').value.trim() && !phone) return toast('Enter a valid Nigerian phone number.', 'error');
    if (address && address.length < 8) return toast('Enter a complete delivery address or leave it blank.', 'error');

    await withBusy($('profile-save'), 'Saving...', async () => {
      try {
        const profile = {
          email: u.email || '',
          name,
          phone: phone || '',
          address,
          updatedAt: serverTimestamp(),
          ...(!profileCreatedAt ? { createdAt: serverTimestamp() } : {}),
        };
        await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', COLLECTIONS.users, u.uid), profile, { merge: true });
        profileCreatedAt = profileCreatedAt || {};
        await updateProfile(u, { displayName: name });
        toast('Profile updated.');
      } catch (err) {
        console.warn('Profile save failed:', err.code || err.message);
        toast('Could not save your profile. Please try again.', 'error');
      }
    });
  });

  $('profile-password-reset')?.addEventListener('click', async () => {
    const u = auth.currentUser;
    if (!u?.email) return toast('Sign in to reset your password.', 'error');
    try {
      await sendPasswordResetEmail(auth, u.email);
      toast('Password reset email sent.');
    } catch (err) {
      console.warn('Password reset failed:', err.code || err.message);
      toast('Could not send a reset email. Please try again.', 'error');
    }
  });
}
