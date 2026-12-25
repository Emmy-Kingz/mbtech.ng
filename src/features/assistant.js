import { getState, subscribe } from '../lib/store.js';
import { esc, naira, waLink, isEmail } from '../lib/utils.js';
import { WHATSAPP_NUM, COLLECTIONS } from '../lib/config.js';
import { normalizeChatQuery, extractChatBudget, rankChatItems } from './assistant-search.js';
import { refreshIcons } from '../lib/ui.js';
import { addDoc, serverTimestamp } from 'firebase/firestore';
import { col } from '../lib/firebase.js';
import { canOfferAppInstall, installApp } from './pwa.js';
import { track } from '../lib/consent.js';
import { FAQ_KNOWLEDGE } from '../lib/faq.js';

const $ = (id) => document.getElementById(id);
const NAME = 'MBTECH AI';

// Rule-based assistant over live catalog and FAQ knowledge.

const item = (action, id, tone, title, sub) =>
  `<button type="button" data-action="${action}" data-id="${esc(id)}" class="text-left w-full ${tone} p-2.5 rounded-lg border hover:shadow-sm transition-shadow"><p class="text-xs font-bold text-slate-800 truncate">${esc(title)}</p><p class="text-[10px] text-slate-500">${esc(sub)}</p></button>`;

export class Assistant {
  constructor() {
    this.isOpen = false;
    this.greeted = false;
    this.lastIntent = null;
    this.pendingTimer = null;
    this.pendingSalesEnquiry = '';
    this.interactionCount = 0;
    this.installOfferShown = false;
    this.installOfferTimer = null;
    this.behaviour = this.restoreBehaviour();
    this.renderFAQ();
    this.bindMobileViewport();
    try {
      this.installOfferShown = sessionStorage.getItem('mbtech.chat.install-offered') === '1';
    } catch {
      // Session storage can be unavailable in private browsing.
    }
    subscribe(() => this.refreshSalesIdentity());
  }

  behaviourKey() { return 'mbtech.chat.behaviour.v1'; }

  restoreBehaviour() {
    try {
      return JSON.parse(sessionStorage.getItem(this.behaviourKey()) || '{}');
    } catch {
      return {};
    }
  }

  saveBehaviour() {
    try {
      sessionStorage.setItem(this.behaviourKey(), JSON.stringify(this.behaviour));
    } catch {
      // Private browsing or disabled storage can disable history; chat remains usable.
    }
  }

  observe(type, value) {
    if (!value) return;
    this.behaviour.last = { type, value, at: Date.now() };
    this.behaviour[type] = value;
    this.behaviour.updatedAt = Date.now();
    this.saveBehaviour();
  }

  renderFAQ() {
    const list = $('faq-list');
    if (!list) return;
    list.innerHTML = FAQ_KNOWLEDGE.map((entry) => `
      <div class="faq-item border border-slate-200 rounded-2xl overflow-hidden cursor-pointer bg-white transition-colors" data-action="toggle-active" role="button" tabindex="0" aria-expanded="false">
        <div class="p-5 md:p-6 flex justify-between items-center gap-4 hover:bg-slate-50">
          <div>
            <span class="text-[9px] font-extrabold uppercase tracking-widest text-brand-blue">${esc(entry.category)}</span>
            <h3 class="font-bold text-slate-900 mt-1">${esc(entry.question)}</h3>
          </div>
          <i data-lucide="chevron-down" class="faq-icon w-5 h-5 shrink-0 text-slate-400 transition-transform"></i>
        </div>
        <div class="faq-content px-5 md:px-6"><p class="py-4 text-sm text-slate-500 border-t border-slate-100">${esc(entry.answer)}</p></div>
      </div>`).join('');
  }

  bindMobileViewport() {
    if (!window.visualViewport) return;
    const update = () => {
      if (!this.isOpen) return;
      if (window.matchMedia('(max-width: 767px)').matches) {
        document.documentElement.style.setProperty('--chat-viewport-height', `${Math.round(window.visualViewport.height)}px`);
        document.documentElement.style.setProperty('--chat-viewport-offset', `${Math.round(window.visualViewport.offsetTop)}px`);
      }
    };
    window.visualViewport.addEventListener('resize', update);
    window.visualViewport.addEventListener('scroll', update);
  }

  refreshSalesIdentity() {
    const u = getState().user;
    if (!u || u.isAnonymous) return;
    const name = $('bot-sales-name');
    const email = $('bot-sales-email');
    if (name && !name.value) name.value = u.displayName || u.email?.split('@')[0] || '';
    if (email && !email.value) email.value = u.email || '';
  }

  toggle() {
    this.isOpen = !this.isOpen;
    const w = $('chat-window');
    w.classList.toggle('hidden-safely', !this.isOpen);
    w.setAttribute('aria-hidden', String(!this.isOpen));
    $('chat-backdrop')?.classList.toggle('hidden-safely', !this.isOpen);
    document.body.classList.toggle('chat-open', this.isOpen);
    $('bot-fab').setAttribute('aria-expanded', String(this.isOpen));
    if (this.isOpen) {
      if (!this.greeted) { this.greet(); this.greeted = true; }
      this.quick();
      this.restoreHistory();
      if (window.matchMedia('(min-width: 768px)').matches) $('chat-input')?.focus();
      if (window.visualViewport && window.matchMedia('(max-width: 767px)').matches) {
        document.documentElement.style.setProperty('--chat-viewport-height', `${Math.round(window.visualViewport.height)}px`);
        document.documentElement.style.setProperty('--chat-viewport-offset', `${Math.round(window.visualViewport.offsetTop)}px`);
      }
      this.scheduleInstallOffer();
    } else if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
      $('bot-typing')?.remove();
    }

    if (!this.isOpen && this.installOfferTimer) {
      clearTimeout(this.installOfferTimer);
      this.installOfferTimer = null;
    }
  }

  openForQuestion(question) {
    if (!question) return;
    if (!this.isOpen) this.toggle();
    this.trigger(question);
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
    const last = this.behaviour.last;
    if (last?.type === 'page' && last.value === 'store') { this.add('Welcome back to the Tech Store! 🛍️ Looking for a gadget, solar kit or service?'); this.rec('store', true); }
    else if (last?.type === 'page' && last.value === 'courses') { this.add("Welcome back to the Academy. 🎓 Here are some popular ways to start:"); this.rec('course'); }
    else if (last?.type === 'page' && last.value === 'connect') { this.add('Welcome back to Talent Connect. 💼 Here are some open opportunities:'); this.rec('gig'); }
    else if (view === 'store') { this.add('Welcome to the Tech Store! 🛍️ Looking for a phone, solar kit or service?'); this.rec('store', true); }
    else if (view === 'courses') { this.add("Ready to upskill? 🎓 Here's where most people start:"); this.rec('course'); }
    else if (view === 'connect') { this.add('Looking for opportunities? 💼 Here are some open gigs:'); this.rec('gig'); }
    else this.add(`Hi there! 👋 I'm ${NAME}. I know about courses, certificates, payments, delivery, warranties and job opportunities.`);
  }

  trigger(txt) {
    this.add(txt, '', 'user');
    this.observe('question', txt);
    this.interactionCount += 1;
    if (this.interactionCount >= 3) this.offerAppInstall();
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
    if (/contact sales|sales team|speak to sales|human|person|agent|talk to (a )?person/.test(t)) {
      this.pendingSalesEnquiry = text;
      return this.requestSales(text);
    }
    if (/whatsapp|speak (with|to) someone/.test(t)) {
      const msg = `Hello MBTECH, I need help${this.lastIntent ? ` with ${this.lastIntent}` : ''}.`;
      return this.add('A team member can help you directly:', `<a href="${esc(waLink(WHATSAPP_NUM, msg))}" data-action="chat-whatsapp" data-intent="${esc(this.lastIntent || 'general')}" target="_blank" rel="noopener" class="mt-2 block text-center w-full bg-[#25D366] text-white p-3 rounded-lg text-xs font-bold">Open WhatsApp</a>`);
    }
    if (/promo|featured|deal|offer|discount/.test(t)) { this.add('Here are our featured items:'); return this.rec('store', true); }
    for (const entry of FAQ_KNOWLEDGE) {
      if (entry.patterns.some((pattern) => pattern.test(t))) return this.add(entry.answer);
    }
    this.search(t);
  }

  search(q) {
    q = q.trim();
    track('search', { search: q });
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

  requestSales(enquiry = '') {
    const u = getState().user;
    const signedIn = !!u && !u.isAnonymous;
    const name = signedIn ? (u.displayName || u.email?.split('@')[0] || '') : '';
    const email = signedIn ? (u.email || '') : '';
    this.pendingSalesEnquiry = enquiry || this.pendingSalesEnquiry;
    this.add('Contact the Sales team', `
      <div class="mt-3 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
        ${signedIn ? '' : `<button type="button" data-bot-sales-google class="w-full py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold flex items-center justify-center gap-2"><span class="text-sm">G</span> Continue with Google</button>
        <div class="flex items-center gap-2 py-1"><div class="flex-1 border-t border-slate-200"></div><span class="text-[9px] font-bold uppercase text-slate-400">or enter details</span><div class="flex-1 border-t border-slate-200"></div></div>`}
        <label class="block text-[10px] font-bold text-slate-500">Name</label>
        <input id="bot-sales-name" value="${esc(name)}" class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800" autocomplete="name" placeholder="Full name">
        <label class="block text-[10px] font-bold text-slate-500">Email</label>
        <input id="bot-sales-email" type="email" value="${esc(email)}" class="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800" autocomplete="email" placeholder="you@example.com">
        <label class="block text-[10px] font-bold text-slate-500">What do you need?</label>
        <textarea id="bot-sales-enquiry" rows="3" class="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800" placeholder="Tell us what you need">${esc(this.pendingSalesEnquiry)}</textarea>
        <button type="button" data-bot-sales-submit class="w-full py-2.5 rounded-lg bg-brand-blue text-white text-xs font-bold">Send to Sales team</button>
        <p class="text-[9px] text-slate-400 leading-relaxed">Your details are saved securely and used only to respond to this enquiry.</p>
      </div>`);
  }

  async submitSales() {
    const name = $('bot-sales-name')?.value.trim() || '';
    const email = $('bot-sales-email')?.value.trim() || '';
    const enquiry = $('bot-sales-enquiry')?.value.trim() || '';
    if (name.length < 2) { this.add('Please enter your name so the Sales team knows who to reply to.', '', 'bot'); return; }
    if (!isEmail(email)) { this.add('Please enter a valid email address for a response.', '', 'bot'); return; }
    if (enquiry.length < 10) { this.add('Please add a little more detail to your enquiry (at least 10 characters).', '', 'bot'); return; }

    const u = getState().user;
    const submit = document.querySelector('[data-bot-sales-submit]');
    if (submit) { submit.disabled = true; submit.textContent = 'Sending…'; }
    try {
      await addDoc(col(COLLECTIONS.chatFollowups), {
        source: 'chatbot',
        name,
        email,
        phone: '',
        enquiry,
        context: this.lastIntent ? `Chat intent: ${this.lastIntent}` : 'General chatbot inquiry',
        status: 'New',
        priority: /urgent|immediately|today|now/i.test(enquiry) ? 'High' : 'Normal',
        userId: u && !u.isAnonymous ? u.uid : 'anonymous',
        createdAt: serverTimestamp(),
      });
      document.querySelector('[data-bot-sales-submit]')?.closest('[class*="border-slate-200"]')?.remove();
      this.pendingSalesEnquiry = '';
      this.lastIntent = 'sales';
      track('generate_lead', { lead_type: 'chatbot_sales', intent: 'sales' });
      this.add('Your enquiry is with our Sales team.', `
        <div class="mt-2 rounded-lg bg-emerald-50 border border-emerald-100 p-3">
          <p class="text-xs text-emerald-800 font-bold">Please wait for a response as soon as possible.</p>
          <p class="mt-1 text-[10px] text-emerald-700">We saved your name and email securely and will follow up by email or WhatsApp.</p>
        </div>`);
    } catch (err) {
      console.warn('Chat follow-up save failed:', err.code || err.message);
      if (submit) { submit.disabled = false; submit.textContent = 'Send to Sales team'; }
      this.add('I could not submit the enquiry right now. Please retry, or contact us directly on WhatsApp.');
    }
  }

  scheduleInstallOffer() {
    if (this.installOfferShown || this.installOfferTimer) return;
    this.installOfferTimer = setTimeout(() => {
      this.installOfferTimer = null;
      this.offerAppInstall();
    }, 45000);
  }

  offerAppInstall() {
    if (!this.isOpen || this.installOfferShown || !canOfferAppInstall()) return;
    this.installOfferShown = true;
    try { sessionStorage.setItem('mbtech.chat.install-offered', '1'); } catch {
      // Session storage can be unavailable in private browsing.
    }
    this.add('Want faster access to MBTECH?', `
      <div class="mt-2 rounded-xl border border-blue-100 bg-blue-50 p-3">
        <p class="text-[11px] text-slate-600 leading-relaxed">Add MBTECH to your home screen for quick access, without a persistent install button.</p>
        <button type="button" data-bot-install class="mt-3 w-full py-2.5 rounded-lg bg-brand-blue text-white text-xs font-bold">Add MBTECH to Home Screen</button>
      </div>`);
  }

  async installFromChat() {
    await installApp();
  }

  quick() {
    const b = (cls, q, t) => `<button type="button" data-bot-quick="${esc(q)}" class="shrink-0 bg-white border ${cls} px-3 py-1.5 rounded-full text-[10px] font-bold">${t}</button>`;
    $('chat-quick').innerHTML =
      b('border-brand-blue text-brand-blue', 'courses', 'Courses') + b('border-emerald-600 text-emerald-600', 'gadgets', 'Gadgets') +
      b('border-brand-purple text-brand-purple', 'jobs', 'Jobs') + b('border-slate-300 text-slate-600', 'delivery', 'Delivery') +
      b('border-slate-300 text-slate-600', 'payment', 'Payment') + b('border-brand-orange text-brand-orange', 'contact sales', 'Contact Sales');
  }
}
