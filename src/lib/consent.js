import { GA_ID, FB_PIXEL_ID } from './config.js';
import { storage } from './utils.js';

// NDPA (Nigeria Data Protection Act 2023) / GDPR-style consent: trackers only load AFTER opt-in.
// The original loaded Google Analytics and Facebook Pixel unconditionally on every visit.
const KEY = 'mbtech.consent.v1';
let loaded = false;

function loadTrackers() {
  if (loaded) return;
  loaded = true;
  if (GA_ID) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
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
  window.gtag?.('event', event, params);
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
    content_ids: params.item_id ? [String(params.item_id)] : undefined,
    content_name: params.item_name || undefined,
    search_string: params.search || undefined,
    event_id: params.transaction_id || undefined,
  };
  window.fbq?.('track', metaEvent, metaParams, metaParams.event_id ? { eventID: metaParams.event_id } : undefined);
}

export function initConsent() {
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
  });
  bar.querySelector('[data-consent="decline"]').addEventListener('click', () => {
    storage.set(KEY, 'denied');
    bar.classList.add('hidden-safely');
  });
}
