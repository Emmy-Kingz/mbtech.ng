const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };

/** Escape for HTML text AND attribute context (the original omitted quotes -> attribute injection). */
export const esc = (s) => String(s ?? '').replace(/[&<>"'`]/g, (m) => ESC[m]);

/** Neutralize spreadsheet formulas before exporting attacker-controlled text. */
export const csvCell = (value) => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return text.replace(/\r\n|\r|\n/g, ' ');
};

export const PRODUCT_IMAGE_BASE = '/product-img/';

export const categoryImageFolder = (category) => {
  const key = String(category || '').trim().toLowerCase();
  if (key.includes('solar')) return 'solar-energy';
  if (key.includes('gadget')) return 'gadgets';
  if (key === 'electrical' || key.includes('electrical')) return 'electricals';
  if (key.includes('software')) return 'software';
  if (key.includes('service')) return 'services';
  return '';
};

export const categoryFallbackImage = (category) => {
  const folder = categoryImageFolder(category);
  return folder ? `${PRODUCT_IMAGE_BASE}defaults/${folder}.svg` : '/logo.png';
};

export const normalizeProductImage = (u) => {
  let raw = String(u || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) return raw;
  raw = raw.replace(/^\.?\//, '').replace(/^public\//, '');
  if (raw.toLowerCase().startsWith('product-img/')) raw = raw.slice('product-img/'.length);
  raw = raw.replace(/^electrical\//i, 'electricals/');
  return PRODUCT_IMAGE_BASE + raw.replace(/^\/+/, '');
};

/** Allow only http(s) / same-origin image URLs; anything else falls back. */
export const safeUrl = (u, fallback = '/logo.png') => {
  try {
    let raw = String(u || '').trim();
    if (!raw) return fallback;
    if (!/^(https?:)?\/\//i.test(raw) && !raw.startsWith('/') && !/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      raw = normalizeProductImage(raw);
    }
    const url = new URL(raw, location.origin);
    return /^https?:$/.test(url.protocol) ? url.href : fallback;
  } catch {
    return fallback;
  }
};

export const productImageUrl = (u, category) =>
  safeUrl(u, categoryFallbackImage(category));

export const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');

export const debounce = (fn, ms = 200) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
};

export const formatDate = (ts) => {
  if (!ts) return 'Recent';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });
};

/** Normalise Nigerian numbers to +234XXXXXXXXXX. Returns null if invalid. */
export const normalizePhone = (raw) => {
  const d = String(raw || '').replace(/[^\d+]/g, '');
  let n = d.replace(/^\+/, '');
  if (n.startsWith('234')) n = n.slice(3);
  else if (n.startsWith('0')) n = n.slice(1);
  return /^[789][01]\d{8}$/.test(n) ? '+234' + n : null;
};

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());

export const orderRef = () => {
  const random = new Uint32Array(1);
  globalThis.crypto.getRandomValues(random);
  return 'MB-' + Date.now().toString(36).toUpperCase().slice(-5) + random[0].toString(36).toUpperCase().padStart(7, '0').slice(-7);
};

export const waLink = (num, text) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

export const storage = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* private mode / quota: ignore */
    }
  },
};
