import { GTM_ID, FB_PIXEL_ID, GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION } from './config.js';
import { storage } from './utils.js';

// NDPA (Nigeria Data Protection Act 2023) / GDPR-style consent: trackers only load AFTER opt-in.
// The original loaded Google Analytics and Facebook Pixel unconditionally on every visit.
const KEY = 'mbtech.consent.v1';
let loaded = false;

let sessionId;
let sessionSequence = 0;

function createSessionId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }
  // Analytics correlation does not require a security token. Keep a deterministic,
  // per-page fallback for legacy browsers where Web Crypto is unavailable.
  sessionSequence += 1;
  return `${Date.now().toString(36)}-${sessionSequence}`;
}

function getSessionId() {
  if (sessionId) return sessionId;
  try {
    sessionId = sessionStorage.getItem('mbtech.analytics.session') || '';
  } catch {
    sessionId = '';
  }
  if (!sessionId) {
    sessionId = createSessionId();
    try { sessionStorage.setItem('mbtech.analytics.session', sessionId); } catch {
      // Session storage can be unavailable in private browsing.
    }
  }
  return sessionId;
}

function addVerificationMeta(name, content) {
  if (!content) return;
  let meta = document.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function loadTrackers() {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'update', {
    analytics_storage: 'granted',
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'granted',
  });
  if (GTM_ID) {
    // Load Tag Manager only after consent; its Google tag owns GA4 measurement.
    window.gtag('js', new Date());
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(s);
  }
  if (FB_PIXEL_ID) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', FB_PIXEL_ID);
    window.fbq('track', 'PageView');
  }
}

/** Fire an analytics event only if consent was granted. */
export function track(event, params = {}) {
  if (storage.get(KEY) !== 'granted') return;
  const context = {
    page_location: `${location.origin}${location.pathname}${location.search}${location.hash}`,
    page_title: document.title,
    session_id: getSessionId(),
    browser_mode: document.documentElement.dataset.browserMode || 'full',
  };
  window.gtag?.('event', event, { ...context, ...params });
  const metaEvents = {
    page_view: 'PageView',
    search: 'Search',
    view_item: 'ViewContent',
    add_to_cart: 'AddToCart',
    begin_checkout: 'InitiateCheckout',
    purchase: 'Purchase',
    generate_lead: 'Lead',
    sign_up: 'CompleteRegistration',
  };
  const metaEvent = metaEvents[event];
  if (!metaEvent) return;
  const metaParams = {
    currency: params.currency || 'NGN',
    value: Number(params.value || 0),
    ...(event === 'generate_lead' ? { content_category: params.lead_type } : {}),
    content_ids: params.item_id ? [String(params.item_id)] : undefined,
    content_name: params.item_name || undefined,
    search_string: params.search || undefined,
    event_id: params.transaction_id || undefined,
  };
  window.fbq?.('track', metaEvent, metaParams, metaParams.event_id ? { eventID: metaParams.event_id } : undefined);
}

export function initConsent() {
  addVerificationMeta('google-site-verification', GOOGLE_SITE_VERIFICATION);
  addVerificationMeta('msvalidate.01', BING_SITE_VERIFICATION);
  const choice = storage.get(KEY);
  if (choice === 'granted') return loadTrackers();
  if (choice === 'denied') return;
  const bar = document.getElementById('consent-bar');
  if (!bar) return;
  bar.classList.remove('hidden-safely');
  bar.querySelector('[data-consent="accept"]').addEventListener('click', () => {
    storage.set(KEY, 'granted');
    bar.classList.add('hidden-safely');
    loadTrackers();
    track('consent_granted', { consent_type: 'analytics' });
    track('page_view', { page_title: document.title, page_path: location.hash || '#home' });
  });
  bar.querySelector('[data-consent="decline"]').addEventListener('click', () => {
    storage.set(KEY, 'denied');
    bar.classList.add('hidden-safely');
  });
}
