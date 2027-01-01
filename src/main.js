import './styles/site.css';
import { onAuthStateChanged } from 'firebase/auth';
import { registerSW } from 'virtual:pwa-register';
import { auth } from './lib/firebase.js';
import { commit } from './lib/store.js';
import { refreshIcons, toggleMobileMenu, openModal } from './lib/ui.js';
import { debounce } from './lib/utils.js';
import { initConsent } from './lib/consent.js';
import { load } from './features/catalog.js';
import { handleRoute } from './features/router.js';
import { initActions } from './features/actions.js';
import { initForms, setAuthMode } from './features/forms.js';
import { ensureAssistant } from './features/assistant-loader.js';
import { initPwaExperience } from './features/pwa.js';
import { initProfile, loadProfile } from './features/profile.js';
import { isAdminUser } from './lib/adminAuth.js';
import { initLiteMode } from './lib/lite.js';

const $ = (id) => document.getElementById(id);
const liteMode = initLiteMode();

// ---- Broken images fall back to the logo (replaces per-image inline onerror) ----
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t.tagName === 'IMG' && !t.dataset.failed) { t.dataset.failed = '1'; t.src = '/logo.png'; }
}, true);

// ---- Auth-aware nav ----
function paintAuth(u) {
  const authed = !!u && !u.isAnonymous;
  const displayName = u?.displayName || u?.email?.split('@')[0] || 'My Profile';
  const profileBubble = $('mobile-profile-bubble');
  if (profileBubble) {
    profileBubble.classList.toggle('hidden-safely', !authed);
    profileBubble.classList.toggle('flex', authed);
  }
  for (const [view, btn, email, flex] of [['nav-user-view', 'nav-login-btn', 'nav-user-email', true], ['mobile-user-view', 'mobile-login-btn', 'mobile-user-email', true]]) {
    const v = $(view); const b = $(btn);
    if (!v || !b) continue;
    v.classList.toggle('hidden-safely', !authed);
    v.classList.toggle('flex', authed && flex);
    b.classList.toggle('hidden-safely', authed);
    if (authed) $(email).textContent = u.email || '';
  }
  if (authed) {
    if ($('nav-user-email')) $('nav-user-email').textContent = displayName;
    if ($('mobile-profile-name')) $('mobile-profile-name').textContent = displayName;
  }
  if (authed && $('co-email') && !$('co-email').value) $('co-email').value = u.email;
}
onAuthStateChanged(auth, async (u) => {
  commit((st) => { st.user = u; });
  paintAuth(u);
  if (u && !u.isAnonymous && location.hash === '#profile') loadProfile();
  if (u && !u.isAnonymous) {
    const admin = await isAdminUser(u);
    if (admin && !/\/admin\.html$/.test(location.pathname)) {
      location.replace('/admin.html');
    }
  }
});

document.addEventListener('mbtech-open-auth', () => openModal('authModal'));

// ---- Data: essentials immediately, the rest when idle (no more fixed 2.5s timer) ----
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
function initData() {
  load('products'); load('updates');
  if (!liteMode) idle(() => ['courses', 'events', 'gigs'].forEach(load));
  else ['courses', 'gigs'].forEach(load);
}
initData();

// ---- Controls ----
const bind = (id, fn, ev = 'input') => $(id)?.addEventListener(ev, fn);
bind('store-search', debounce((e) => {
  commit((st) => { st.filters.store.q = e.target.value; });
  if (e.target.value.trim()) window.mbtechBot?.observe('store_search', e.target.value.trim());
}));
bind('store-sort', (e) => commit((st) => { st.filters.store.sort = e.target.value; }), 'change');
bind('course-search', debounce((e) => {
  commit((st) => { st.filters.course.q = e.target.value; });
  if (e.target.value.trim()) window.mbtechBot?.observe('course_search', e.target.value.trim());
}));

// ---- Animated counters ----
function initCounters() {
  const els = document.querySelectorAll('.counter');
  if (!els.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target; const target = +el.dataset.target; io.unobserve(el);
    if (reduce) return (el.textContent = target);
    const t0 = performance.now();
    const tick = (t) => { const p = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(target * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: 0.5 });
  els.forEach((c) => io.observe(c));
}

// ---- Boot ----
if (!liteMode) idle(() => { void ensureAssistant(); });
initActions();
initForms();
// A verified Brevo hosted DOI form is the only public marketing enrolment path.
const newsletter = document.getElementById('newsletter-link');
try {
  const form = new URL(import.meta.env.VITE_BREVO_SIGNUP_URL || '');
  if (form.protocol === 'https:' && (form.hostname === 'sibforms.com' || form.hostname.endsWith('.sibforms.com')) && !form.username && !form.password && newsletter) {
    newsletter.href = form.href;
    newsletter.removeAttribute('hidden');
  }
} catch { /* no public form configured */ }
initProfile();
if (!liteMode) initPwaExperience();
setAuthMode(true);
initConsent();
window.addEventListener('hashchange', handleRoute);
window.addEventListener('scroll', () => $('navbar')?.classList.toggle('shadow-md', scrollY > 50), { passive: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const menu = $('mobile-menu');
    if (menu && !menu.classList.contains('hidden-safely')) {
      toggleMobileMenu(false);
    }
    if (window.mbtechBot?.isOpen) window.mbtechBot.toggle();
  }
});
$('current-year').textContent = new Date().getFullYear();
refreshIcons();
handleRoute();
if (!liteMode) {
  initCounters();
  registerSW({ immediate: true });
}

