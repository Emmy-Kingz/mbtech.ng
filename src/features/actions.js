import { toggleMobileMenu, openModal, closeModal, refreshIcons } from '../lib/ui.js';
import { getState, commit } from '../lib/store.js';
import { toggleCart, changeQty } from './cart.js';
import { openCheckout, processCheckout } from './checkout.js';
import { logout, setAuthMode, applyGig, clearSelectedGig } from './forms.js';
import { closeDetail } from './router.js';
import { LEGAL } from '../lib/legal.js';
import { SITE_URL, WHATSAPP_NUM } from '../lib/config.js';
import { esc, waLink } from '../lib/utils.js';
import { toggleTheme } from './pwa.js';
import { openProfileOverlay } from './profile.js';
import { track } from '../lib/consent.js';
import { ensureAssistant } from './assistant-loader.js';

const $ = (id) => document.getElementById(id);
const DETAIL_MODALS = new Set(['storeModal', 'courseModal', 'readModal']);
const close = (id) => (DETAIL_MODALS.has(id) ? closeDetail(id) : closeModal(id));

function legalHtml(d) {
  const paras = (arr = []) => arr.map((t) => `<p>${esc(t)}</p>`).join('');
  const list = (arr) => (arr?.length ? `<ul>${arr.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
  return `${d.intro ? `<p class="legal-intro">${esc(d.intro)}</p>` : ''}${d.sections
    .map((sec) => `<section><h3>${esc(sec.h)}</h3>${paras(sec.p)}${list(sec.ul)}${paras(sec.after)}</section>`)
    .join('')}`;
}

function openLegal(type) {
  const d = LEGAL[type];
  if (!d) return;
  $('legalTitle').textContent = d.title;
  $('legalUpdated').textContent = `Last updated ${d.updated}`;
  $('legalText').innerHTML = legalHtml(d); // trusted static content from legal.js, every string escaped
  $('legalText').closest('.modal-content').scrollTop = 0;
  $('legalIcon').innerHTML = `<i data-lucide="${esc(d.icon)}" class="w-6 h-6"></i>`;
  refreshIcons();
  openModal('legalModal');
}

async function share() {
  const hash = location.hash;
  const url = `${SITE_URL}/${hash}`;
  const title = $('sm-title')?.textContent || 'MBTECH NG';
  if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled */ } }
  window.open('https://wa.me/?text=' + encodeURIComponent(`${title} ${url}`), '_blank', 'noopener');
}

const handlers = {
  'toggle-menu': () => toggleMobileMenu(),
  'open-modal': (el) => openModal(el.dataset.modal),
  'close-modal': (el) => close(el.dataset.modal),
  'backdrop-close': (el, e) => { if (e.target === el) close(el.dataset.modal); },
  legal: (el) => openLegal(el.dataset.legal),
  'toggle-active': (el) => {
    el.classList.toggle('active');
    el.setAttribute('aria-expanded', String(el.classList.contains('active')));
  },
  'scroll-to': (el) => $(el.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  logout: () => logout(),
  'toggle-auth-mode': () => setAuthMode(!getState().authLoginMode),
  'toggle-bot': () => {
    if (window.mbtechBot) window.mbtechBot.toggle();
    else void ensureAssistant().then((bot) => bot?.toggle());
  },
  'confirm-whatsapp': (el) => {
    const service = el.dataset.service || 'this service';
    if (!window.confirm(`Open WhatsApp to request a quote for ${service}?`)) return;
    track('generate_lead', { lead_type: 'service_quote', service });
    window.open(waLink(WHATSAPP_NUM, el.dataset.message || `Hello MBTECH, I need information about ${service}.`), '_blank', 'noopener');
  },
  'chat-whatsapp': (el) => {
    track('generate_lead', { lead_type: 'chatbot_whatsapp', intent: el.dataset.intent || 'general' });
  },
  'open-profile': () => {
    toggleMobileMenu(false);
    openProfileOverlay();
  },
  'checkout-store': () => openCheckout('store'),
  'checkout-course': () => openCheckout('courses'),
  'clear-gig': () => clearSelectedGig(),
  'toggle-cart': (el) => toggleCart(el.dataset.type, el.dataset.id),
  qty: (el) => changeQty(el.dataset.id, Number(el.dataset.delta)),
  'view-product': (el) => { location.hash = `#store/${el.dataset.id}`; },
  'shop-home-product': (el) => {
    toggleCart('store', el.dataset.id);
    commit((st) => {
      st.filters.store.cat = 'All';
      st.filters.store.q = '';
    });
    location.hash = '#store';
  },
  'view-course': (el) => { location.hash = `#courses/${el.dataset.id}`; },
  'view-update': (el) => { location.hash = `#info/${el.dataset.id}`; },
  'apply-gig': (el) => { if (location.hash !== '#connect') location.hash = '#connect'; setTimeout(() => applyGig(el.dataset.id), 60); },
  'filter-store': (el) => commit((st) => { st.filters.store.cat = el.dataset.value; }),
  'filter-course': (el) => commit((st) => { st.filters.course.cat = el.dataset.value; }),
  share: () => share(),
  'toggle-theme': () => toggleTheme(),
};

export function initActions() {
  // One delegated listener replaces ~60 inline onclick handlers (and lets us drop 'unsafe-inline' scripts later).
  document.addEventListener('click', (e) => {
      if (e.target.closest('[data-bot-install]') && !window.mbtechBot) return;
    if (e.target.closest('[data-bot-install]')) {
      window.mbtechBot.installFromChat();
      return;
    }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const acts = el.dataset.action.split(/\s+/);
    // Links that also toggle the menu should still navigate normally.
    if (el.tagName !== 'A') e.preventDefault?.();
    acts.forEach((a) => handlers[a]?.(el, e));
  });

  document.addEventListener('keydown', (e) => {
    if (!['Enter', ' '].includes(e.key)) return;
    const el = e.target.closest('[data-action="toggle-active"]');
    if (!el) return;
    e.preventDefault();
    el.classList.toggle('active');
    el.setAttribute('aria-expanded', String(el.classList.contains('active')));
  });

  // Checkout buttons
  $('checkout-form').addEventListener('submit', (e) => { e.preventDefault(); processCheckout('paystack', e.submitter || e.target.querySelector('[type="submit"]')); });
  $('btn-whatsapp-co').addEventListener('click', (e) => {
    const form = $('checkout-form');
    if (!form.checkValidity()) return form.reportValidity();
    processCheckout('whatsapp', e.currentTarget);
  });

  // Chat
  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('chat-input').value.trim();
    if (!v) return;
    void ensureAssistant().then((bot) => {
      if (!bot) return;
      bot.trigger(v);
      $('chat-input').value = '';
    });
  });
  $('chat-quick').addEventListener('click', (e) => {
    const q = e.target.closest('[data-bot-quick]')?.dataset.botQuick;
    if (q) void ensureAssistant().then((bot) => bot?.trigger(q));
  });
  document.querySelector('[data-bot-clear]')?.addEventListener('click', () => {
    void ensureAssistant().then((bot) => bot?.clearHistory());
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-bot-sales-google]')) {
      setAuthMode(true);
      openModal('authModal');
      return;
    }
    if (e.target.closest('[data-bot-sales-submit]')) {
      void ensureAssistant().then((bot) => bot?.submitSales());
    }
  });
}
