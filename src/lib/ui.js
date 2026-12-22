import { createIcons } from 'lucide';
import { icons } from './icons.js';

/** Re-scan the DOM for <i data-lucide>. Tree-shaken icon set is built in (no CDN `lucide@latest`). */
export const refreshIcons = () => createIcons({ icons, attrs: { 'aria-hidden': 'true' } });

// ---------- Toast ----------
let toastTimer;
export function toast(msg, type = 'success') {
  const t = document.getElementById('toast');
  if (!t) return;
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast-body').className =
    `px-6 py-3.5 rounded-full shadow-xl shadow-black/10 text-white font-bold flex items-center gap-2 backdrop-blur-md ${type === 'error' ? 'bg-red-600/90' : 'bg-brand-blue/90'}`;
  document.getElementById('toast-icon').setAttribute('data-lucide', type === 'error' ? 'shield-alert' : 'check-circle');
  t.setAttribute('role', 'status');
  t.setAttribute('aria-live', 'polite');
  refreshIcons();
  t.classList.remove('-translate-y-8', 'opacity-0', 'scale-95', 'pointer-events-none');
  t.classList.add('translate-y-0', 'opacity-100', 'scale-100');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove('translate-y-0', 'opacity-100', 'scale-100');
    t.classList.add('-translate-y-8', 'opacity-0', 'scale-95', 'pointer-events-none');
  }, 3500);
}

// ---------- Accessible modals (focus trap, Esc, focus restore, scroll lock) ----------
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
const openStack = [];
const lastFocus = new WeakMap();

export function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  lastFocus.set(el, document.activeElement);
  el.classList.remove('hidden-safely');
  el.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => el.classList.add('active'));
  document.body.style.overflow = 'hidden';
  openStack.push(el);
  const first = el.querySelector('[autofocus]') || el.querySelector(FOCUSABLE);
  setTimeout(() => first?.focus({ preventScroll: true }), 60);
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('active');
  el.setAttribute('aria-hidden', 'true');
  const i = openStack.indexOf(el);
  if (i > -1) openStack.splice(i, 1);
  setTimeout(() => el.classList.add('hidden-safely'), 300);
  if (!openStack.length) document.body.style.overflow = '';
  lastFocus.get(el)?.focus?.({ preventScroll: true });
}

document.addEventListener('keydown', (e) => {
  const top = openStack[openStack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') return closeModal(top.id);
  if (e.key !== 'Tab') return;
  const items = [...top.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
  if (!items.length) return;
  const [first, last] = [items[0], items[items.length - 1]];
  if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
  else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
});

// ---------- Mobile menu ----------
export function toggleMobileMenu(force) {
  const menu = document.getElementById('mobile-menu');
  const icon = document.getElementById('mobile-menu-icon');
  const button = icon?.closest('button');
  if (!menu) return;
  const open = force ?? menu.classList.contains('hidden-safely');
  menu.classList.toggle('hidden-safely', !open);
  button?.setAttribute('aria-expanded', String(open));
  button?.setAttribute('aria-controls', 'mobile-menu');
  icon?.setAttribute('data-lucide', open ? 'x' : 'menu');
  refreshIcons();
}

// ---------- Button busy state ----------
export async function withBusy(btn, label, fn) {
  if (!btn) return fn();
  const og = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> ${label}`;
  refreshIcons();
  try {
    return await fn();
  } finally {
    btn.disabled = false;
    btn.innerHTML = og;
    refreshIcons();
  }
}

export const skeletonCards = (n = 4, tall = true) =>
  Array.from({ length: n }, () => `
    <div class="bg-white rounded-[2rem] border border-slate-100 overflow-hidden animate-pulse" aria-hidden="true">
      <div class="${tall ? 'aspect-square' : 'h-48'} bg-slate-100"></div>
      <div class="p-6 space-y-3"><div class="h-4 bg-slate-100 rounded w-3/4"></div><div class="h-3 bg-slate-100 rounded w-full"></div><div class="h-3 bg-slate-100 rounded w-2/3"></div></div>
    </div>`).join('');
