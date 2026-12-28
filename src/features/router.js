import { load, render, showProduct, showCourse, showUpdate } from './catalog.js';
import { toggleMobileMenu, closeModal, refreshIcons } from '../lib/ui.js';
import { track } from '../lib/consent.js';
import { getState, subscribe } from '../lib/store.js';
import { loadProfile } from './profile.js';

const TITLES = {
  home: 'MBTECH NG | Tech Academy, Gadgets Store & Solar Solutions in Nigeria',
  courses: 'Tech Academy Courses | MBTECH NG',
  store: 'Gadgets & Solar Store | MBTECH NG',
  connect: 'Talent Network, Internships & Gigs | MBTECH NG',
  info: 'News, Events & Insights | MBTECH NG',
  profile: 'My Profile | MBTECH NG',
};
const DESCRIPTIONS = {
  home: "MBTECH NG in Ikorodu, Lagos: professional tech training, digital solutions, solar and electrical services, gadgets and talent opportunities.",
  courses: "Explore hands-on professional courses in web development, data science, product design and engineering at MBTECH NG.",
  store: "Shop gadgets, solar inverters, power banks, accessories and technology products from MBTECH NG.",
  connect: "Discover internships, NYSC opportunities, freelance gigs and technology jobs with MBTECH Talent Connect.",
  info: "Read MBTECH NG news, events, technology updates and academy announcements.",
  profile: "Manage your MBTECH NG account, profile and activity.",
};
const NEEDS = { courses: ['courses'], store: ['products'], connect: ['gigs'], info: ['updates', 'events'] };

function openDetail(name, id) {
  if (name === 'store') showProduct(id);
  else if (name === 'courses') showCourse(id);
  else if (name === 'info') showUpdate(id);
}

const PATH_VIEWS = new Set(['home', 'courses', 'store', 'connect', 'info', 'profile']);

function readRoute() {
  const queryView = new URLSearchParams(location.search).get('route');
  const queryId = new URLSearchParams(location.search).get('id');
  if (queryView && PATH_VIEWS.has(queryView)) return { view: queryView, id: queryId || undefined };
  const pathParts = location.pathname.replace(/^\\/+|\\/+$/g, '').split('/').filter(Boolean);
  if (pathParts.length && PATH_VIEWS.has(pathParts[0])) return { view: pathParts[0], id: pathParts[1] };
  const hashParts = (location.hash || '#home').slice(1).split('/');
  return { view: hashParts[0] || 'home', id: hashParts[1] };
}

/** Clean routes (/store/, /courses/, /info/) remain compatible with legacy hash links. */
export function handleRoute() {
  const legacy = (location.hash || '').slice(1).split('/');
  const route = readRoute();
  const view = route.view || 'home';
  const id = route.id;
  if (PATH_VIEWS.has(legacy[0]) && !location.pathname.replace(/^\\/+|\\/+$/g, '')) {
    const clean = legacy[0] === 'home' ? '/' : '/' + legacy[0] + (legacy[1] ? '/' + legacy[1] : '/') ;
    history.replaceState(null, '', clean);
  }
  const name = document.getElementById('view-' + view) ? view : 'home';
  window.mbtechBot?.observe('page', name);
  if (id) window.mbtechBot?.observe(name === 'store' ? 'product' : name === 'courses' ? 'course' : name === 'info' ? 'article' : 'detail', id);

  document.querySelectorAll('.page-view').forEach((el) => el.classList.toggle('active', el.id === 'view-' + name));
  document.title = TITLES[name] || TITLES.home;
  document.querySelector('meta[name="description"]')?.setAttribute('content', DESCRIPTIONS[name] || DESCRIPTIONS.home);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', DESCRIPTIONS[name] || DESCRIPTIONS.home);
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', `${location.origin}${location.pathname}`);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', DESCRIPTIONS[name] || DESCRIPTIONS.home);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = `${location.origin}${location.pathname}`;
  (NEEDS[name] || []).forEach(load);
  if (name === 'profile') loadProfile();

  const tone = { store: 'text-brand-green', connect: 'text-brand-purple', info: 'text-brand-orange' }[name] || 'text-brand-blue';
  const base = { 'nav-link': 'text-slate-600', 'nav-link-mobile': 'text-slate-700', 'nav-link-bottom': 'text-slate-400' };
  document.querySelectorAll('.nav-link, .nav-link-mobile, .nav-link-bottom').forEach((l) => {
    l.classList.remove('text-brand-blue', 'text-brand-green', 'text-brand-purple', 'text-brand-orange', 'text-slate-600', 'text-slate-700', 'text-slate-400');
    const active = l.getAttribute('href') === '#' + name;
    if (active) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    const k = Object.keys(base).find((c) => l.classList.contains(c));
    l.classList.add(active ? tone : base[k] || 'text-slate-600');
  });

  render();
  refreshIcons();
  toggleMobileMenu(false);
  if (name === 'home' && id && id !== 'home') {
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  } else if (!id) {
    window.scrollTo(0, 0);
  }
  track('page_view', { page_title: document.title, page_path: location.pathname + (location.hash || '') });

  // Deep link -> open the matching detail once its data has arrived.
  if (id && (name === 'store' || name === 'courses' || name === 'info')) pendingDetail = { name, id };
  tryOpenPending();
}

let pendingDetail = null;
export function tryOpenPending() {
  if (!pendingDetail) return;
  const { name, id } = pendingDetail;
  const key = { store: 'products', courses: 'courses', info: 'updates' }[name];
  if (getState().data[key].some((x) => x.id === id)) {
    pendingDetail = null;
    openDetail(name, id);
  }
}
subscribe(tryOpenPending);

/** Keep the URL shareable when a detail modal closes. */
export function closeDetail(modalId) {
  closeModal(modalId);
  const [view, id] = (location.hash || '').slice(1).split('/');
  if (id) history.replaceState(null, '', '/' + view + '/');
}
