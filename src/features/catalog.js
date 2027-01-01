import { onSnapshot } from 'firebase/firestore';
import { col } from '../lib/firebase.js';
import { COLLECTIONS } from '../lib/config.js';
import { getState, commit, subscribe, cartList, cartTotal, cartCount } from '../lib/store.js';
import { esc, productImageUrl, categoryFallbackImage, naira, formatDate } from '../lib/utils.js';
import { refreshIcons, skeletonCards, openModal } from '../lib/ui.js';
import { track } from '../lib/consent.js';

const $ = (id) => document.getElementById(id);
const img = (src, cls, alt = '', category = '') =>
  `<img src="${esc(productImageUrl(src, category))}" alt="${esc(alt)}" loading="lazy" decoding="async" data-fallback class="${cls}" onerror="this.onerror=null;this.src='${esc(categoryFallbackImage(category))}'">`;

// ---------- Firestore subscriptions (lazy, de-duplicated) ----------
const live = new Set();
const KEY_TO_COL = { products: 'products', courses: 'courses', updates: 'updates', events: 'events', gigs: 'gigs' };

export function load(key) {
  if (live.has(key)) return;
  live.add(key);
  onSnapshot(
    col(COLLECTIONS[KEY_TO_COL[key]]),
    (snap) => {
      let data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (key === 'courses' || key === 'products') data = data.filter(p => p.published !== false);
      if (key === 'updates' || key === 'events') {
        data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        if (key === 'updates') data = data.filter((p) => p.published !== false).map((p) => ({ ...p, date: formatDate(p.createdAt) }));
      }
      commit((st) => {
        st.data[key] = data;
        st.loaded[key] = true;
        // Re-price / drop cart lines using SERVER data only. A cache-first snapshot can be empty
        // (cold start or offline) and must never wipe a customer's saved cart.
        if ((key === 'products' || key === 'courses') && !snap.metadata.fromCache) reconcileCart(st, key, data);
      });
    },
    (err) => {
      console.warn(`Firestore read error (${key}):`, err.code || err.message);
      commit((st) => { st.loaded[key] = true; });
    },
  );
}

function reconcileCart(st, key, data) {
  const type = key === 'products' ? 'store' : 'courses';
  const byId = new Map(data.map((d) => [d.id, d]));
  st.cart[type] = st.cart[type]
    .filter((line) => byId.has(line.id))
    .map((line) => ({ ...byId.get(line.id), qty: line.qty || 1 })); // always take live price
}

// ---------- Cards ----------
const emptyState = (icon, title, text) => `
  <div class="col-span-full text-center py-16 bg-slate-50 rounded-3xl border border-slate-100">
    <div class="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-200 text-slate-400"><i data-lucide="${icon}" class="w-6 h-6"></i></div>
    <h3 class="text-xl font-bold text-brand-dark mb-2">${esc(title)}</h3>
    <p class="text-slate-500 max-w-md mx-auto text-sm">${esc(text)}</p>
  </div>`;

const homeProductCard = (p) => `
  <button type="button" data-action="shop-home-product" data-id="${esc(p.id)}" class="text-left group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-300 transition-all flex flex-col focus-visible:ring-2 focus-visible:ring-brand-green">
    <div class="relative aspect-square bg-slate-100 overflow-hidden p-4">
      ${img(p.image, 'w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-500', p.name, p.category)}
      ${p.type === 'service' ? '<span class="absolute top-3 left-3 bg-slate-900/80 text-white text-[9px] font-bold px-2 py-1 rounded-full uppercase">Service</span>' : ''}
    </div>
    <div class="p-4 flex flex-col flex-1">
      <p class="text-[9px] text-emerald-600 font-extrabold uppercase tracking-wider mb-1">${esc(p.category || 'Gadget')}</p>
      <h3 class="font-bold text-slate-900 text-sm leading-tight mb-2 line-clamp-2">${esc(p.name)}</h3>
      <div class="flex justify-between items-center mt-auto">
        <span class="font-extrabold text-slate-900">${naira(p.price)}</span>
        <span class="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">Shop now</span>
      </div>
    </div>
  </button>`;

let infoFiltersBound = false;
function bindInfoFilters() {
  if (infoFiltersBound) return;
  const search = $('info-search');
  const category = $('info-category');
  if (!search || !category) return;
  infoFiltersBound = true;
  search.addEventListener('input', render);
  category.addEventListener('change', render);
}

const updateCard = (u, tight = false) => `
  <button type="button" data-action="view-update" data-id="${esc(u.id)}" class="text-left bg-white border border-slate-200 rounded-[2rem] overflow-hidden shadow-sm hover:shadow-xl hover:border-brand-blue/30 transition-all group flex flex-col h-full">
    <div class="relative h-48 bg-slate-100 overflow-hidden">
      ${img(u.image, 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-700', u.title)}
      <div class="absolute top-4 left-4"><span class="bg-white/90 backdrop-blur text-slate-900 text-[10px] font-extrabold px-3 py-1.5 rounded-lg shadow-sm uppercase tracking-wide">${esc(u.category || 'News')}</span></div>
    </div>
    <div class="p-6 ${tight ? '' : 'md:p-8'} flex-grow flex flex-col">
      <div class="flex items-center gap-2 text-xs font-bold text-slate-400 mb-3"><i data-lucide="clock" class="w-3.5 h-3.5 text-brand-orange"></i> ${esc(u.date || 'Recent')}</div>
      <h3 class="font-extrabold text-slate-900 text-lg leading-tight mb-3 group-hover:text-brand-blue transition-colors line-clamp-2">${esc(u.title)}</h3>
      <p class="text-slate-500 text-sm line-clamp-2 leading-relaxed mb-6 flex-grow">${esc(u.excerpt)}</p>
      <div class="mt-auto pt-4 border-t border-slate-100"><span class="text-xs font-bold text-brand-blue flex items-center gap-1">Read article <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></span></div>
    </div>
  </button>`;

function productCard(p) {
  const line = cartList('store').find((i) => i.id === p.id);
  return `
  <article class="group bg-white rounded-[2rem] border overflow-hidden hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-300 flex flex-col ${line ? 'border-brand-green ring-2 ring-brand-green/20' : 'border-slate-100'}">
    <div class="relative aspect-square w-full overflow-hidden bg-slate-100">
      ${img(p.image, 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-700', p.name, p.category)}
      <div class="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent"></div>
      <div class="absolute top-4 right-4"><span class="bg-white/95 backdrop-blur text-brand-dark text-xs font-extrabold px-3 py-1.5 rounded-lg shadow-sm">${naira(p.price)}</span></div>
      <div class="absolute bottom-4 left-4"><span class="text-white text-[10px] font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider shadow-sm ${p.category === 'Solar' ? 'bg-amber-500' : 'bg-brand-green'}">${esc(p.category || 'Gadget')}</span></div>
      ${p.featured ? '<div class="absolute top-4 left-4 bg-amber-400 text-amber-950 text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1"><i data-lucide="star" class="w-3 h-3"></i> Featured</div>' : ''}
    </div>
    <div class="p-6 flex flex-col flex-grow">
      <h3 class="font-extrabold text-brand-dark text-lg leading-tight mb-2 group-hover:text-brand-green transition-colors line-clamp-2">${esc(p.name)}</h3>
      <p class="text-slate-500 text-sm mb-5 line-clamp-2 leading-relaxed">${esc(p.description)}</p>
      <div class="flex gap-2 mt-auto">
        <button type="button" data-action="view-product" data-id="${esc(p.id)}" class="flex-1 py-3 bg-slate-50 text-slate-700 font-bold text-sm rounded-xl hover:bg-slate-100 transition-colors">Details</button>
        ${line
          ? `<div class="flex-1 flex items-center justify-between bg-brand-green/10 border border-brand-green/30 rounded-xl px-1" role="group" aria-label="Quantity for ${esc(p.name)}">
               <button type="button" data-action="qty" data-id="${esc(p.id)}" data-delta="-1" class="w-9 h-9 flex items-center justify-center text-brand-green font-black rounded-lg hover:bg-brand-green/10" aria-label="Decrease quantity"><i data-lucide="minus" class="w-4 h-4"></i></button>
               <span class="font-extrabold text-brand-green text-sm" aria-live="polite">${line.qty || 1}</span>
               <button type="button" data-action="qty" data-id="${esc(p.id)}" data-delta="1" class="w-9 h-9 flex items-center justify-center text-brand-green font-black rounded-lg hover:bg-brand-green/10" aria-label="Increase quantity"><i data-lucide="plus" class="w-4 h-4"></i></button>
             </div>`
          : `<button type="button" data-action="toggle-cart" data-type="store" data-id="${esc(p.id)}" class="flex-1 py-3 font-bold text-sm rounded-xl transition-all border flex items-center justify-center gap-2 bg-white text-brand-green border-brand-green hover:bg-brand-green hover:text-white"><i data-lucide="shopping-cart" class="w-4 h-4"></i> Add</button>`}
      </div>
    </div>
  </article>`;
}

function courseCard(c) {
  const inCart = cartList('courses').some((i) => i.id === c.id);
  const catColor = c.category === 'Design' ? 'bg-pink-500' : c.category === 'Tech' ? 'bg-brand-blue' : 'bg-brand-orange';
  return `
  <article class="group bg-white rounded-[2rem] border overflow-hidden hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 flex flex-col ${inCart ? 'border-brand-blue ring-2 ring-brand-blue/20' : 'border-slate-100'}">
    <div class="relative h-48 overflow-hidden bg-slate-100">
      ${img(c.image, 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-700', c.title)}
      <div class="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent"></div>
      <div class="absolute top-4 right-4"><span class="bg-white/95 backdrop-blur text-brand-dark text-xs font-extrabold px-3 py-1.5 rounded-lg shadow-sm">${naira(c.price)}</span></div>
      <div class="absolute bottom-4 left-4 flex gap-2">
        <div class="w-8 h-8 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center text-white"><i data-lucide="${esc(iconFor(c.iconName))}" class="w-4 h-4"></i></div>
        <span class="text-white text-[10px] font-bold px-3 flex items-center rounded-lg uppercase tracking-wider shadow-sm ${catColor}">${esc(c.category)}</span>
      </div>
    </div>
    <div class="p-6 flex flex-col flex-grow">
      <h3 class="font-extrabold text-brand-dark text-lg leading-tight mb-2 group-hover:text-brand-blue transition-colors">${esc(c.title)}</h3>
      <p class="text-slate-500 text-sm mb-5 line-clamp-2 leading-relaxed">${esc(c.description)}</p>
      <div class="flex gap-4 mb-6 mt-auto">
        <div class="flex items-center gap-1.5 text-xs font-bold text-slate-600"><i data-lucide="clock" class="w-3.5 h-3.5 text-brand-orange"></i>${esc(c.duration)}</div>
        <div class="flex items-center gap-1.5 text-xs font-bold text-slate-600"><i data-lucide="calendar" class="w-3.5 h-3.5 text-brand-orange"></i>${esc(c.level)}</div>
      </div>
      <div class="flex gap-2">
        <button type="button" data-action="view-course" data-id="${esc(c.id)}" class="flex-1 py-3 bg-slate-50 text-slate-700 font-bold text-sm rounded-xl hover:bg-slate-100 transition-colors">Details</button>
        <button type="button" data-action="toggle-cart" data-type="courses" data-id="${esc(c.id)}" aria-pressed="${inCart}" class="flex-1 py-3 font-bold text-sm rounded-xl transition-all border flex items-center justify-center gap-2 ${inCart ? 'bg-brand-blue text-white border-brand-blue' : 'bg-white text-brand-blue border-brand-blue hover:bg-brand-blue hover:text-white'}">${inCart ? '<i data-lucide="check" class="w-4 h-4"></i> Selected' : '<i data-lucide="plus" class="w-4 h-4"></i> Select'}</button>
      </div>
    </div>
  </article>`;
}

// Course icons come from admin-entered data: only allow names that exist in our curated set.
import { icons } from '../lib/icons.js';
const ICON_KEYS = new Set(Object.keys(icons).map((k) => k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()));
const iconFor = (n) => { const k = String(n || 'book').toLowerCase(); return ICON_KEYS.has(k) ? k : 'book'; };

function gigCard(g) {
  const t = g.type || '';
  const badge = t.includes('Intern') ? 'bg-blue-100 text-blue-700' : /Freelance|Gig/.test(t) ? 'bg-purple-100 text-purple-700' : t.includes('Full-Time') ? 'bg-emerald-100 text-emerald-700' : t.includes('NYSC') ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700';
  return `
  <article class="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl transition-all relative flex flex-col h-full hover:border-brand-purple/30">
    <span class="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-lg self-start mb-4 ${badge}">${esc(t || 'Gig')}</span>
    <h3 class="font-extrabold text-xl text-brand-dark leading-tight">${esc(g.title)}</h3>
    ${g.rate ? `<div class="flex items-center gap-1.5 mt-3 mb-1"><span class="text-sm font-black text-emerald-600">${g.currency === 'USD' ? '$' : '₦'}${Number(g.rate).toLocaleString()}</span>${g.rateType ? `<span class="text-xs text-slate-400 font-bold">${esc(g.rateType)}</span>` : ''}</div>` : ''}
    <div class="flex items-center gap-1.5 text-xs text-slate-500 mt-2 mb-4 font-medium"><i data-lucide="map-pin" class="w-3.5 h-3.5"></i> ${esc(g.location)}</div>
    <p class="text-sm text-slate-600 mb-6 flex-grow line-clamp-3">${esc(g.description)}</p>
    <button type="button" data-action="apply-gig" data-id="${esc(g.id)}" class="w-full mt-auto py-3 bg-slate-50 hover:bg-brand-purple hover:text-white text-brand-dark text-sm font-bold rounded-xl transition-colors border border-slate-200">Apply now</button>
  </article>`;
}

const eventCard = (ev) => `
  <article class="bg-white border border-slate-200 rounded-[2rem] overflow-hidden shadow-sm hover:shadow-xl transition-all group flex flex-col">
    <div class="relative bg-slate-900 h-48 overflow-hidden">
      ${img(ev.image, 'w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500', ev.title)}
      <div class="absolute top-4 right-4 bg-white/90 backdrop-blur text-slate-900 px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-widest font-extrabold shadow-sm">${esc(ev.date)}</div>
    </div>
    <div class="p-6 md:p-8 flex-grow flex flex-col">
      <h3 class="text-xl font-extrabold text-slate-900 mb-3 leading-tight">${esc(ev.title)}</h3>
      <p class="text-slate-500 text-sm mb-6 flex-grow line-clamp-3 leading-relaxed">${esc(ev.description)}</p>
      <div class="flex items-center justify-between border-t border-slate-100 pt-5 mt-auto">
        <span class="text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1.5"><i data-lucide="map-pin" class="w-4 h-4 text-purple-500"></i> <span>${esc(ev.location)}</span></span>
        <a href="#connect" class="text-purple-600 text-[10px] bg-purple-50 px-4 py-2 rounded-full font-black uppercase tracking-wider hover:bg-purple-600 hover:text-white transition-colors">Register</a>
      </div>
    </div>
  </article>`;

// ---------- Filtering ----------
export function visibleProducts() {
  const { data, filters } = getState();
  const f = filters.store;
  const q = f.q.trim().toLowerCase();
  let list = data.products.filter((p) => (f.cat === 'All' || p.category === f.cat) && (!q || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q)));
  const by = {
    'price-asc': (a, b) => (a.price || 0) - (b.price || 0),
    'price-desc': (a, b) => (b.price || 0) - (a.price || 0),
    name: (a, b) => String(a.name).localeCompare(String(b.name)),
    featured: (a, b) => Number(!!b.featured) - Number(!!a.featured),
  }[f.sort];
  return by ? [...list].sort(by) : list;
}

const filterBtn = (action, val, active, tone) =>
  `<button type="button" data-action="${action}" data-value="${esc(val)}" aria-pressed="${active}" class="snap-start px-6 py-3 rounded-full text-sm font-bold whitespace-nowrap transition-all border ${active ? `${tone} text-white shadow-lg` : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">${esc(val)}</button>`;

// ---------- Render ----------
export function render() {
  const s = getState();
  const d = s.data;
  const hash = (location.hash || '#home').slice(1).split('/')[0] || 'home';

  if (hash === 'home') {
    $('home-store-grid').innerHTML = s.loaded.products
      ? d.products.slice(0, 8).map(homeProductCard).join('') || '<p class="text-slate-500 text-sm col-span-full">Products coming soon.</p>'
      : skeletonCards(4);
    $('home-info-grid').innerHTML = s.loaded.updates
      ? d.updates.slice(0, 3).map((u) => updateCard(u, true)).join('') || '<p class="text-slate-500 text-sm col-span-full">No updates yet.</p>'
      : skeletonCards(3, false);
  }

  if (hash === 'store') {
    const cats = ['All', ...new Set(d.products.map((p) => p.category).filter(Boolean))];
    $('store-filters').innerHTML = cats.map((c) => filterBtn('filter-store', c, s.filters.store.cat === c, 'bg-brand-green border-brand-green')).join('');
    const list = visibleProducts();
    $('store-grid').innerHTML = !s.loaded.products ? skeletonCards(8)
      : list.map(productCard).join('') || emptyState('search', 'No products found', 'Try a different search or category.');
  }

  if (hash === 'courses') {
    const cats = ['All Courses', ...new Set(d.courses.map((c) => c.category).filter(Boolean))];
    $('courses-filters').innerHTML = cats.map((c) => filterBtn('filter-course', c, s.filters.course.cat === c, 'bg-brand-blue border-brand-blue')).join('');
    const f = s.filters.course;
    const q = f.q.trim().toLowerCase();
    const list = d.courses.filter((c) => (f.cat === 'All Courses' || c.category === f.cat) && (!q || `${c.title} ${c.category} ${c.description}`.toLowerCase().includes(q)));
    $('courses-grid').innerHTML = !s.loaded.courses ? skeletonCards(3, false)
      : list.map(courseCard).join('') || emptyState('search', 'No courses found', 'Try a different search or category.');
  }

  if (hash === 'connect') {
    const open = d.gigs.filter((g) => g.status !== 'Closed');
    $('gigs-grid').innerHTML = !s.loaded.gigs ? skeletonCards(3, false)
      : open.map(gigCard).join('') || emptyState('frown', 'No active gigs right now', 'Join the network below and we will notify you when something matches your skills.');
  }

  if (hash === 'info') {
    bindInfoFilters();
    const search = $('info-search');
    const category = $('info-category');
    const query = (search?.value || '').trim().toLowerCase();
    const categories = ['All', ...new Set(d.updates.map((u) => u.category).filter(Boolean))];
    if (category) {
      const current = category.value || 'All';
      category.innerHTML = categories.map((value) => `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(value === 'All' ? 'All categories' : value)}</option>`).join('');
    }
    const selectedCategory = category?.value || 'All';
    const posts = d.updates.filter((u) => {
      const haystack = `${u.title || ''} ${u.excerpt || ''} ${u.content || ''} ${u.category || ''}`.toLowerCase();
      return (selectedCategory === 'All' || u.category === selectedCategory) && (!query || haystack.includes(query));
    });
    $('info-posts-grid').innerHTML = !s.loaded.updates ? skeletonCards(3, false)
      : posts.map((u) => updateCard(u)).join('') || emptyState('search', 'No matching insights', 'Try another search or category.');
    $('info-events-grid').innerHTML = !s.loaded.events ? skeletonCards(3, false)
      : d.events.map(eventCard).join('') || emptyState('calendar', 'No upcoming events', 'Follow us on social media for announcements.');
  }

  renderCartBadges();
  refreshIcons();
}

export function renderCartBadges() {
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  const toggle = (id, show) => $(id)?.classList.toggle('hidden-safely', !show);
  set('store-cart-count', cartCount('store')); set('store-cart-total', cartTotal('store').toLocaleString('en-NG'));
  set('course-cart-count', cartCount('courses')); set('course-cart-total', cartTotal('courses').toLocaleString('en-NG'));
  toggle('store-floating-cart', cartCount('store') > 0);
  toggle('course-floating-cart', cartCount('courses') > 0);
  const total = cartCount('store') + cartCount('courses');
  set('mobile-cart-count', total);
  toggle('mobile-cart-badge', total > 0);
  toggle('mobile-nav-cart-badge', total > 0);
  document.body.classList.toggle('has-mobile-cart', cartCount('store') > 0 || cartCount('courses') > 0);
}

// ---------- Detail modals ----------
export function showProduct(id) {
  const p = getState().data.products.find((x) => x.id === id);
  if (!p) return;
  const set = (i, v) => ($(i).textContent = v ?? '');
  $('sm-image').src = productImageUrl(p.image, p.category);
  $('sm-image').onerror = () => { $('sm-image').onerror = null; $('sm-image').src = categoryFallbackImage(p.category); };
  $('sm-image').alt = p.name || '';
  set('sm-category', p.category || ''); set('sm-title', p.name); set('sm-desc', p.description);
  set('sm-price', Number(p.price || 0).toLocaleString('en-NG'));
  $('sm-badge').classList.toggle('hidden-safely', !p.featured);
  paintModalCartBtn(p.id);
  $('sm-action-btn').dataset.id = p.id;
  refreshIcons();
  openModal('storeModal');
  track('view_item', { item_id: p.id, item_name: p.name, value: p.price });
}

export function paintModalCartBtn(id) {
  const btn = $('sm-action-btn');
  if (!btn || btn.dataset.id !== id) return;
  const inCart = cartList('store').some((i) => i.id === id);
  btn.dataset.action = 'toggle-cart'; btn.dataset.type = 'store';
  btn.innerHTML = inCart ? '<i data-lucide="x" class="w-5 h-5"></i> Remove' : '<i data-lucide="shopping-cart" class="w-5 h-5"></i> Add to Cart';
  btn.className = `w-full sm:w-auto px-8 py-4 font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 ${inCart ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-brand-green text-white hover:bg-emerald-600'}`;
}

export function showCourse(id) {
  const c = getState().data.courses.find((x) => x.id === id);
  if (!c) return;
  const set = (i, v) => ($(i).textContent = v ?? '');
  set('cm-title', c.title); set('cm-desc', c.description); set('cm-duration', c.duration); set('cm-level', c.level);
  set('cm-price', Number(c.price || 0).toLocaleString('en-NG'));
  $('cm-icon-box').innerHTML = `<i data-lucide="${esc(iconFor(c.iconName))}" class="w-6 h-6"></i>`;
  $('cm-curriculum').innerHTML = (Array.isArray(c.curriculum) ? c.curriculum : [])
    .map((i) => `<li class="flex items-start gap-2 text-sm text-slate-700"><i data-lucide="check-circle" class="w-4 h-4 text-brand-orange shrink-0 mt-0.5"></i><span class="leading-tight">${esc(i)}</span></li>`).join('');
  const btn = $('cm-action-btn');
  const inCart = cartList('courses').some((i) => i.id === id);
  btn.dataset.action = 'toggle-cart'; btn.dataset.type = 'courses'; btn.dataset.id = id;
  btn.className = `w-full sm:w-auto px-8 py-3.5 font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 ${inCart ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-brand-blue text-white hover:bg-brand-blueHover'}`;
  btn.innerHTML = inCart ? 'Remove selection' : '<i data-lucide="plus" class="w-5 h-5"></i> Add to selection';
  refreshIcons();
  openModal('courseModal');
  track('view_item', { item_id: c.id, item_name: c.title, value: c.price });
}

export function showUpdate(id) {
  const u = getState().data.updates.find((x) => x.id === id);
  if (!u) return;
  $('rm-image').src = productImageUrl(u.image, u.category);
  $('rm-category').textContent = u.category || '';
  $('rm-date').innerHTML = `<i data-lucide="clock" class="inline w-3.5 h-3.5 mr-1"></i> ${esc(u.date || 'Recent')}`;
  $('rm-title').textContent = u.title || '';
  $('rm-content').textContent = u.content || '';
  refreshIcons();
  openModal('readModal');
}

subscribe(() => {
  render();
  const open = document.querySelector('#storeModal.active #sm-action-btn');
  if (open) paintModalCartBtn(open.dataset.id);
});

