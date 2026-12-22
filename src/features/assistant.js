import { getState } from '../lib/store.js';
import { esc, naira, waLink } from '../lib/utils.js';
import { WHATSAPP_NUM } from '../lib/config.js';
import { normalizeChatQuery, extractChatBudget, rankChatItems } from './assistant-search.js';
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
  constructor() { this.isOpen = false; this.greeted = false; this.lastIntent = null; this.pendingTimer = null; }

  toggle() {
    this.isOpen = !this.isOpen;
    const w = $('chat-window');
    w.classList.toggle('hidden-safely', !this.isOpen);
    $('bot-fab').setAttribute('aria-expanded', String(this.isOpen));
    if (this.isOpen) {
      if (!this.greeted) { this.greet(); this.greeted = true; }
      this.quick();
      this.restoreHistory();
      $('chat-input')?.focus();
    } else if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
      $('bot-typing')?.remove();
    }
  }

  historyKey() { return 'mbtech.chat.history.v1'; }

  restoreHistory() {
    if ($('chat-messages')?.dataset.restored) return;
    const c = $('chat-messages');
    if (!c) return;
    c.dataset.restored = '1';
    try {
      const history = JSON.parse(sessionStorage.getItem(this.historyKey()) || '[]');
      history.slice(-20).forEach((entry) => this.add(entry.text, entry.html || '', entry.who || 'bot', false));
    } catch {
      // Private browsing or disabled storage can disable history; chat remains usable.
    }
  }

  saveHistory(text, html = '', who = 'bot') {
    try {
      const history = JSON.parse(sessionStorage.getItem(this.historyKey()) || '[]');
      history.push({ text, html, who });
      sessionStorage.setItem(this.historyKey(), JSON.stringify(history.slice(-20)));
    } catch {
      // Private browsing or disabled storage can disable history; chat remains usable.
    }
  }

  add(text, html = '', who = 'bot', persist = true) {
    const c = $('chat-messages');
    const d = document.createElement('div');
    d.className = `msg-bubble ${who}-msg`;
    if (html) d.innerHTML = `<p>${esc(text)}</p>${html}`;
    else d.textContent = text;
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
    if (persist) this.saveHistory(text, html, who);
    refreshIcons();
  }

  clearHistory() {
    try { sessionStorage.removeItem(this.historyKey()); } catch {
      // Session clearing may be unavailable in private browsing.
    }
    const c = $('chat-messages');
    if (c) c.innerHTML = '';
    this.greeted = true;
    this.lastIntent = null;
    this.add(`Chat cleared. Ask me about courses, gadgets, solar, or job opportunities.`);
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
    this.pendingTimer = setTimeout(() => { t.remove(); this.pendingTimer = null; this.process(txt); }, 280);
  }

  process(text) {
    const t = normalizeChatQuery(text);
    if (/^(clear|reset|start over|new chat)$/.test(t)) return this.clearHistory();
    if (/human|person|agent|whatsapp|speak (with|to) someone/.test(t)) {
      const msg = `Hello MBTECH, I need help${this.lastIntent ? ` with ${this.lastIntent}` : ''}.`;
      return this.add('A team member can help you directly:', `<a href="${esc(waLink(WHATSAPP_NUM, msg))}" target="_blank" rel="noopener" class="mt-2 block text-center w-full bg-[#25D366] text-white p-3 rounded-lg text-xs font-bold">Open WhatsApp</a>`);
    }
    if (/promo|featured|deal|offer|discount/.test(t)) { this.add('Here are our featured items:'); return this.rec('store', true); }
    for (const [re, reply] of FAQ) if (re.test(t)) return this.add(reply);
    this.search(t);
  }

  search(q) {
    q = q.trim();
    const { data } = getState();
    const budget = extractChatBudget(q);
    const intent = /course|learn|training|class|frontend|backend|design|data/.test(q) ? 'courses'
      : /store|buy|gadget|solar|phone|laptop|inverter/.test(q) ? 'products'
      : /gig|job|work|intern|hiring|opportunity/.test(q) ? 'gigs'
      : this.lastIntent || null;
    if (intent) this.lastIntent = intent;
    const clean = normalizeChatQuery(q);
    if (/^(show|give me|more)(\s+(more|options|results))?$/.test(clean) && this.lastIntent) {
      return this.rec(this.lastIntent === 'products' ? 'store' : this.lastIntent === 'courses' ? 'course' : 'gig');
    }
    if (budget && !intent) {
      const products = data.products.filter((x) => Number(x.price) <= budget).slice(0, 3);
      if (products.length) {
        this.add(`Best products under ${naira(budget)}:`, `<div class="mt-2 flex flex-col gap-2">${products.map((x) => item('view-product', x.id, 'bg-emerald-50 border-emerald-100', x.name, naira(x.price))).join('')}</div>`);
        this.lastIntent = 'products';
        return;
      }
    }
    const has = (v) => String(v || '').toLowerCase().includes(clean);
    const words = q.split(/\s+/).filter((w) => w.length > 2);
    const hit = (...f) => f.some((v) => has(v)) || words.some((w) => f.some((v) => String(v || '').toLowerCase().includes(w)));
    let found = false;
    const groups = [
      ['products', data.products.filter((x) => (!intent || intent === 'products') && hit(x.name, x.category, x.description) && (!budget || Number(x.price) <= budget)), 'view-product', 'bg-emerald-50 border-emerald-100', (x) => [x.name, naira(x.price)], 'products'],
      ['courses', data.courses.filter((x) => (!intent || intent === 'courses') && hit(x.title, x.category, x.description) && (!budget || Number(x.price) <= budget)), 'view-course', 'bg-blue-50 border-blue-100', (x) => [x.title, `${naira(x.price)} · ${x.duration || ''}`], 'courses'],
      ['gigs', data.gigs.filter((x) => hit(x.title, x.type)), 'apply-gig', 'bg-purple-50 border-purple-100', (x) => [x.title, x.type || 'Gig'], 'opportunities'],
    ];
    for (const [, list, action, tone, label, noun] of groups) {
      if (!list.length) continue;
      if (intent === 'products' && noun !== 'products') continue;
      if (intent === 'courses' && noun !== 'courses') continue;
      if (intent === 'gigs' && noun !== 'opportunities') continue;
      found = true;
      const ranked = rankChatItems(clean, list, (x) => x.name || x.title || x.description || '');
      const budgetText = budget ? ` under ${naira(budget)}` : '';
      this.add(`I found these ${noun}${budgetText}:`, `<div class="mt-2 flex flex-col gap-2">${ranked.slice(0, 3).map((x) => item(action, x.id, tone, ...label(x))).join('')}</div>`);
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
      b('border-brand-purple text-brand-purple', 'jobs', 'Jobs') + b('border-slate-300 text-slate-600', 'delivery', 'Delivery') +
      b('border-slate-300 text-slate-600', 'payment', 'Payment') + b('border-[#25D366] text-[#16803a]', 'talk to a person', 'WhatsApp');
  }
}
