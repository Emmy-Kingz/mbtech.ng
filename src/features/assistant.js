import { getState } from '../lib/store.js';
import { esc, naira } from '../lib/utils.js';
import { refreshIcons } from '../lib/ui.js';

const $ = (id) => document.getElementById(id);
const NAME = 'MBTECH AI';

// Rule-based assistant over live catalog data. All catalog text is escaped; click targets use
// data-action (the original interpolated raw ids into inline onclick handlers).
const FAQ = [
  [/\b(hi|hello|hey|good (morning|afternoon|evening))\b/, 'Hello! How can I assist you today?'],
  [/location|address|where (are|is)|visit/, 'We are located in Ikorodu, Lagos, Nigeria, and serve customers and students online nationwide. 🌍'],
  [/certificate|certified/, 'Yes! Academy courses come with a verifiable certificate on completion. 🎓'],
  [/pay|payment|transfer|installment/, 'You can pay securely with Paystack (card or bank), or place your order on WhatsApp and pay by bank transfer.'],
  [/deliver|shipping|ship/, 'We deliver gadgets and solar equipment nationwide. Delivery cost and time depend on your location, so confirm on WhatsApp at checkout.'],
  [/refund|return|warranty/, 'See our Refund Policy in the footer. In short: academy refunds within 7 days (under 20% accessed), store returns within 7 days if unused.'],
];

const item = (action, id, tone, title, sub) =>
  `<button type="button" data-action="${action}" data-id="${esc(id)}" class="text-left w-full ${tone} p-2.5 rounded-lg border hover:shadow-sm transition-shadow"><p class="text-xs font-bold text-slate-800 truncate">${esc(title)}</p><p class="text-[10px] text-slate-500">${esc(sub)}</p></button>`;

export class Assistant {
  constructor() { this.isOpen = false; this.greeted = false; }

  toggle() {
    this.isOpen = !this.isOpen;
    const w = $('chat-window');
    w.classList.toggle('hidden-safely', !this.isOpen);
    $('bot-fab').setAttribute('aria-expanded', String(this.isOpen));
    if (this.isOpen) {
      if (!this.greeted) { this.greet(); this.greeted = true; }
      this.quick();
      $('chat-input')?.focus();
    }
  }

  add(text, html = '', who = 'bot') {
    const c = $('chat-messages');
    const d = document.createElement('div');
    d.className = `msg-bubble ${who}-msg`;
    if (html) d.innerHTML = `<p>${esc(text)}</p>${html}`;
    else d.textContent = text;
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
    refreshIcons();
  }

  greet() {
    const view = (location.hash || '#home').slice(1).split('/')[0];
    if (view === 'store') { this.add('Welcome to the Tech Store! 🛍️ Looking for a phone, solar kit or a service?'); this.rec('store', true); }
    else if (view === 'courses') { this.add("Ready to upskill? 🎓 Here's where most people start:"); this.rec('course'); }
    else if (view === 'connect') { this.add('Looking for opportunities? 💼 Here are some open gigs:'); this.rec('gig'); }
    else this.add(`Hi there! 👋 I'm ${NAME}. Ask me about courses, gadgets, solar, or job opportunities.`);
  }

  trigger(txt) {
    this.add(txt, '', 'user');
    const c = $('chat-messages');
    const t = document.createElement('div');
    t.id = 'bot-typing'; t.className = 'msg-bubble bot-msg typing-indicator';
    t.innerHTML = '<span></span><span></span><span></span>';
    c.appendChild(t); c.scrollTop = c.scrollHeight;
    setTimeout(() => { t.remove(); this.process(txt); }, 450);
  }

  process(text) {
    const t = text.toLowerCase();
    if (/promo|featured|deal|offer|discount/.test(t)) { this.add('Here are our featured items:'); return this.rec('store', true); }
    for (const [re, reply] of FAQ) if (re.test(t)) return this.add(reply);
    this.search(t);
  }

  search(q) {
    q = q.trim();
    const { data } = getState();
    const has = (v) => String(v || '').toLowerCase().includes(q);
    const words = q.split(/\s+/).filter((w) => w.length > 2);
    const hit = (...f) => f.some((v) => has(v)) || words.some((w) => f.some((v) => String(v || '').toLowerCase().includes(w)));
    let found = false;
    const groups = [
      ['products', data.products.filter((x) => hit(x.name, x.category, x.description)), 'view-product', 'bg-emerald-50 border-emerald-100', (x) => [x.name, naira(x.price)], 'products'],
      ['courses', data.courses.filter((x) => hit(x.title, x.category)), 'view-course', 'bg-blue-50 border-blue-100', (x) => [x.title, `${naira(x.price)} · ${x.duration || ''}`], 'courses'],
      ['gigs', data.gigs.filter((x) => hit(x.title, x.type)), 'apply-gig', 'bg-purple-50 border-purple-100', (x) => [x.title, x.type || 'Gig'], 'opportunities'],
    ];
    for (const [, list, action, tone, label, noun] of groups) {
      if (!list.length) continue;
      found = true;
      this.add(`I found these ${noun} matching "${q}":`, `<div class="mt-2 flex flex-col gap-2">${list.slice(0, 3).map((x) => item(action, x.id, tone, ...label(x))).join('')}</div>`);
    }
    if (!found) {
      if (/course|learn|training/.test(q)) this.rec('course');
      else if (/store|buy|gadget|solar|phone/.test(q)) this.rec('store');
      else if (/gig|job|work|intern/.test(q)) this.rec('gig');
      else this.add(`I couldn't find "${q}". Try a course (e.g. "frontend"), a gadget (e.g. "iPhone") or tap WhatsApp below to chat with a person.`);
    }
  }

  rec(type, featured = false) {
    const { data } = getState();
    let list; let action; let tone; let label; let msg;
    if (type === 'course') { list = data.courses; action = 'view-course'; tone = 'bg-blue-50 border-blue-100'; label = (x) => [x.title, naira(x.price)]; msg = 'Top courses right now:'; }
    else if (type === 'store') {
      list = data.products; if (featured && list.some((p) => p.featured)) list = list.filter((p) => p.featured);
      action = 'view-product'; tone = 'bg-emerald-50 border-emerald-100'; label = (x) => [x.name, naira(x.price)]; msg = featured ? 'Check out our featured products:' : 'Popular products:';
    } else { list = data.gigs.filter((g) => g.status !== 'Closed'); action = 'apply-gig'; tone = 'bg-purple-50 border-purple-100'; label = (x) => [x.title, x.type || 'Gig']; msg = 'Recent opportunities:'; }
    if (!list.length) return this.add('Our catalog is still loading, or has nothing here yet. Please try again in a moment.');
    this.add(msg, `<div class="mt-2 flex flex-col gap-2">${list.slice(0, 3).map((x) => item(action, x.id, tone, ...label(x))).join('')}</div>`);
  }

  quick() {
    const b = (cls, q, t) => `<button type="button" data-bot-quick="${esc(q)}" class="shrink-0 bg-white border ${cls} px-3 py-1.5 rounded-full text-[10px] font-bold">${t}</button>`;
    $('chat-quick').innerHTML =
      b('border-brand-blue text-brand-blue', 'courses', 'Courses') + b('border-emerald-600 text-emerald-600', 'gadgets', 'Gadgets') +
      b('border-brand-purple text-brand-purple', 'jobs', 'Jobs') + b('border-slate-300 text-slate-600', 'delivery', 'Delivery') + b('border-slate-300 text-slate-600', 'payment', 'Payment');
  }
}
