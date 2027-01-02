import { addDoc, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult } from 'firebase/auth';
import { auth, col, db } from '../lib/firebase.js';
import { APP_ID, COLLECTIONS, WHATSAPP_NUM } from '../lib/config.js';
import { getState, commit } from '../lib/store.js';
import { toast, openModal, closeModal, withBusy } from '../lib/ui.js';
import { isEmail, normalizePhone, waLink, storage } from '../lib/utils.js';
import { track } from '../lib/consent.js';

const $ = (id) => document.getElementById(id);
const val = (id) => $(id)?.value.trim() ?? '';

/** Friendly Firebase auth errors (the original dumped raw SDK messages into toasts). */
const AUTH_ERRORS = {
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'No account found with that email.',
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
  'auth/weak-password': 'Use a password with at least 8 characters.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': 'Network error. Check your connection and retry.',
  'auth/popup-blocked': 'The Google sign-in window was blocked. Allow popups and try again.',
  'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
  'auth/account-exists-with-different-credential': 'An account already exists with this email. Sign in with your original method.',
};

async function saveUserProfile(u) {
  if (!u?.uid || !u.email) return;
  const ref = doc(db, 'artifacts', APP_ID, 'public', 'data', COLLECTIONS.users, u.uid);
  await runTransaction(db, async tx => {
    const existing = await tx.get(ref);
    if (!existing.exists()) {
      tx.set(ref, { email: u.email, name: u.displayName || u.email.split('@')[0],
        createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
  });
}

export function setAuthMode(login) {
  commit((st) => { st.authLoginMode = login; });
  $('authTitle').textContent = login ? 'Welcome Back' : 'Create Account';
  $('authDesc').textContent = login ? 'Sign in to manage your account and orders' : 'Join MBTECH NG Platform';
  $('authSubmitBtn').textContent = login ? 'Sign In' : 'Sign Up';
  $('authToggleText').textContent = login ? "Don't have an account?" : 'Already have an account?';
  $('authToggleBtn').textContent = login ? 'Register now' : 'Sign In';
  $('authName').classList.toggle('hidden-safely', login);
  $('authName').required = !login;
}

export const logout = async () => { await signOut(auth); toast('Logged out successfully'); };

export function initForms() {
  // Complete Google sign-in when a redirect fallback is used.
  getRedirectResult(auth).then(async (result) => {
    if (!result?.user) return;
    const u = result.user;
    await saveUserProfile(u).catch(() => {});
    track('login');
    closeModal('authModal');
    toast('Welcome!');
  }).catch((err) => {
    if (err?.code) toast(AUTH_ERRORS[err.code] || 'Google sign-in could not be completed. Please try again.', 'error');
  });

  // ---- Auth ----
  $('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = val('authEmail');
    const pass = $('authPass').value;
    const name = val('authName');
    if (!isEmail(email)) return toast('Enter a valid email address.', 'error');
    if (!getState().authLoginMode && pass.length < 8) return toast('Use a password with at least 8 characters.', 'error');
    await withBusy($('authSubmitBtn'), 'Processing…', async () => {
      try {
        if (getState().authLoginMode) {
          const credential = await signInWithEmailAndPassword(auth, email, pass);
          await saveUserProfile(credential.user).catch(() => {});
        }
        else {
          const credential = await createUserWithEmailAndPassword(auth, email, pass);
          await saveUserProfile({ uid: credential.user.uid, email: credential.user.email, displayName: name }).catch(() => {});
          track('sign_up');
        }
        closeModal('authModal');
        e.target.reset();
        toast(getState().authLoginMode ? 'Welcome back!' : 'Account created!');
      } catch (err) {
        toast(AUTH_ERRORS[err.code] || 'Something went wrong. Please try again.', 'error');
      }
    });
  });

  $('authGoogleBtn')?.addEventListener('click', async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await withBusy($('authGoogleBtn'), 'Connecting…', async () => {
      try {
        const credential = await signInWithPopup(auth, provider);
        await saveUserProfile(credential.user).catch(() => {});
        track('login');
        closeModal('authModal');
        toast('Welcome!');
      } catch (err) {
        if (err.code === 'auth/popup-blocked') {
          try {
            await signInWithRedirect(auth, provider);
            return;
          } catch (redirectErr) {
            toast(AUTH_ERRORS[redirectErr.code] || 'Could not open Google sign-in.', 'error');
            return;
          }
        }
        toast(AUTH_ERRORS[err.code] || 'Could not sign in with Google. Please try again.', 'error');
      }
    });
  });

  // Password reset (new): the original had no way to recover an account.
  $('authForgotBtn')?.addEventListener('click', async () => {
    const email = val('authEmail');
    if (!isEmail(email)) return toast('Enter your email above first, then tap "Forgot password".', 'error');
    try { await sendPasswordResetEmail(auth, email); } catch { /* do not reveal whether the account exists */ }
    toast('If that account exists, a reset link is on its way.');
  });

  const quote = $('solar-quote');
  quote.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submit = quote.querySelector('button[type="submit"]');
    if (submit.disabled || quote.classList.contains('hidden-safely')) return;
    const error = $('sq-error');
    const name = val('sq-name');
    const phone = normalizePhone(val('sq-phone'));
    const area = val('sq-area');
    const load = val('sq-load');
    const appliances = Array.from(quote.querySelectorAll('[name="sq-appliance"]:checked'))
      .map((input) => input.value);
    if (name.length < 2 || area.length < 2 || !phone || (!appliances.length && load.length < 3)) {
      error.textContent = 'Check your name, area, Nigerian mobile number, and select an appliance or add a note.';
      return;
    }
    error.textContent = '';
    const details = [
      'Solar quote request',
      `Service: ${val('sq-service')}`,
      `Area: ${area}`,
      ...(appliances.length ? ['Requirements:', ...appliances.map((item) => `• ${item}`)] : []),
      ...(load ? [`Backup time / other details: ${load}`] : []),
    ].join('\n');
    const campaign = new URLSearchParams(location.search).get('utm_campaign');
    const opportunity = campaign === 'solar_lagos_jan2027'
      ? `${details}\nCampaign: solar_lagos_jan2027`
      : details;
    await withBusy(submit, 'Saving…', async () => {
      try {
        await addDoc(col(COLLECTIONS.leads), { type: 'request', name, phone, opportunity, status: 'Pending', createdAt: serverTimestamp() });
      } catch {
        error.textContent = 'Your request wasn’t saved. Please try again or call 0708 467 2771.';
        return;
      }
      quote.reset();
      quote.classList.add('hidden-safely');
      $('sq-chat').href = waLink(WHATSAPP_NUM, `Hello MBTECH, I requested a quote. ${details}`);
      $('sq-success').classList.remove('hidden-safely');
      $('sq-success').focus();
      track('generate_lead', { lead_type: 'solar_quote' });
    });
  });

  // ---- Quick request / solar assessment ----
  const requestType = $('req-type');
  const solarSwapFields = $('solar-swap-fields');
  requestType?.addEventListener('change', () => {
    const isSolar = requestType.value.startsWith('solar-');
    solarSwapFields?.classList.toggle('hidden-safely', requestType.value !== 'solar-swap');
    $('req-desc').placeholder = isSolar
      ? 'List the appliances, backup goals or solar needs you want us to assess...'
      : 'Tell us what you need, including product specs, assignment details or tutor subject...';
  });

  $('req-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = val('req-name'); const phone = normalizePhone(val('req-phone')); const desc = val('req-desc');
    const typeLabels = {
      general: 'General request',
      'solar-new': 'New solar installation',
      'solar-upgrade': 'Solar upgrade or repair',
      'solar-swap': 'Solar swap: replace old setup',
    };
    const selectedType = requestType?.value || 'general';
    if (name.length < 2) return toast('Please enter your name.', 'error');
    if (!phone) return toast('Enter a valid Nigerian phone number.', 'error');
    if (desc.length < 10) return toast('Tell us a little more about what you need.', 'error');

    const solarDetails = selectedType === 'solar-swap'
      ? [
          `Existing inverter: ${val('req-solar-inverter') || 'Not provided'}`,
          `Battery: ${val('req-solar-battery') || 'Not provided'}`,
          `Panels: ${val('req-solar-panels') || 'Not provided'}`,
          `Current problem: ${val('req-solar-problem') || 'Not provided'}`,
        ].join('; ')
      : '';
    const opportunity = [typeLabels[selectedType] || 'General request', desc, solarDetails].filter(Boolean).join(' | ');

    await withBusy(e.target.querySelector('button[type="submit"]'), 'Sending…', async () => {
      try {
        await addDoc(col(COLLECTIONS.leads), { type: 'request', name, phone, opportunity, status: 'Pending', createdAt: serverTimestamp() });
      } catch { return toast('Request not saved. Please retry or contact us on WhatsApp.', 'error'); }
      track('generate_lead', { lead_type: selectedType === 'solar-swap' ? 'solar_swap' : 'request' });
      e.target.reset();
      solarSwapFields?.classList.add('hidden-safely');
      closeModal('requestModal');
      toast('Request logged! Opening WhatsApp…');
      window.location.href = waLink(WHATSAPP_NUM, `Hello! ${typeLabels[selectedType] || 'Request'} from ${name} (${phone}):\n${opportunity}`);
    });
  });

  // ---- Talent pool ----
  $('tf-skill').addEventListener('change', (e) => {
    const other = e.target.value === 'Other';
    $('tf-custom-skill').classList.toggle('hidden-safely', !other);
    $('tf-custom-skill').required = other;
  });
  $('talent-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = val('tf-name'); const email = val('tf-email'); const phone = normalizePhone(val('tf-phone'));
    if (name.length < 2) return toast('Please enter your full name.', 'error');
    if (!isEmail(email)) return toast('Enter a valid email address.', 'error');
    if (!phone) return toast('Enter a valid Nigerian phone number.', 'error');
    const raw = val('tf-skill');
    const skill = raw === 'Other' ? val('tf-custom-skill') : raw;
    await withBusy(e.target.querySelector('button[type="submit"]'), 'Submitting…', async () => {
      try {
        const marketingOptIn = e.target.querySelector('[name="marketingOptIn"]')?.checked === true;
        await addDoc(col(COLLECTIONS.leads), {
          type: 'talent', name, email, phone, status: val('tf-status'), skill, opportunity: val('tf-opportunity'),
          ...(marketingOptIn ? { marketingOptIn: true, marketingConsentAt: serverTimestamp(), marketingConsentSource: 'talent-form' } : {}),
          createdAt: serverTimestamp(),
        });
        track('generate_lead', { lead_type: 'talent' });
        openModal('successModal');
        e.target.reset();
        clearSelectedGig();
      } catch (err) {
        // The original showed "success" even when the save failed, silently losing the lead.
        console.warn('Talent save failed:', err.code || err.message);
        toast('We could not save your profile. Please try again or WhatsApp us.', 'error');
      }
    });
  });

  // ---- Contact (honeypot + local rate limit + CRM lead capture) ----
  $('contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get('honeypot')) return;
    const name = String(f.get('name') || '').trim();
    const email = String(f.get('email') || '').trim();
    const subject = String(f.get('subject') || 'General Inquiry').trim();
    const message = String(f.get('message') || '').trim();
    const last = storage.get('mbtech.lastContact', 0);
    if (Date.now() - last < 60000) return toast('Please wait a minute before sending another message.', 'error');
    if (name.length < 2) return toast('Enter your name.', 'error');
    if (!isEmail(email)) return toast('Enter a valid email address.', 'error');
    if (message.length < 10) return toast('Please add a little more detail.', 'error');

    await withBusy(e.target.querySelector('button[type="submit"]'), 'Sending…', async () => {
      try {
        const marketingOptIn = f.get('marketingOptIn') === 'on';
        await addDoc(col(COLLECTIONS.leads), {
          type: 'contact',
          name,
          email,
          subject,
          message,
          status: 'Pending',
          ...(marketingOptIn ? { marketingOptIn: true, marketingConsentAt: serverTimestamp(), marketingConsentSource: 'contact-form' } : {}),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Contact lead save failed:', err.code || err.message);
        return toast('We could not save your enquiry. Please try again.', 'error');
      }
      storage.set('mbtech.lastContact', Date.now());
      const msg = `*New Website Inquiry*\\nName: ${name}\\nEmail: ${email}\\nSubject: ${subject}\\nMessage: ${message}`;
      track('generate_lead', { lead_type: 'contact_form', lead_subject: subject });
      window.open(waLink(WHATSAPP_NUM, msg), '_blank', 'noopener');
      e.target.reset();
      toast('Message saved. Opening WhatsApp…');
    });
  });
}

export function applyGig(id) {
  const g = getState().data.gigs.find((x) => x.id === id);
  if (!g) return;
  $('tf-opportunity').value = g.title;
  $('selectedGigTitle').textContent = g.title;
  $('selectedGigAlert').classList.remove('hidden-safely');
  const y = $('talent-form').getBoundingClientRect().top + window.scrollY - 80;
  window.scrollTo({ top: y, behavior: 'smooth' });
}

export function clearSelectedGig() {
  $('selectedGigAlert').classList.add('hidden-safely');
  $('tf-opportunity').value = 'General Talent Pool';
}
