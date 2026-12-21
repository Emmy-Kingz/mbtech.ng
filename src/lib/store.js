import { storage } from './utils.js';

// Tiny pub/sub store. Cart persists across reloads (the original lost it on every refresh).
const CART_KEY = 'mbtech.cart.v2';
const saved = storage.get(CART_KEY, { store: [], courses: [] });

const state = {
  user: null,
  data: { products: [], courses: [], updates: [], events: [], gigs: [] },
  loaded: { products: false, courses: false, updates: false, events: false, gigs: false },
  cart: { store: saved.store || [], courses: saved.courses || [] },
  filters: {
    store: { cat: 'All', q: '', sort: 'featured' },
    course: { cat: 'All Courses', q: '' },
  },
  checkoutType: 'store',
  authLoginMode: true,
};

const subs = new Set();
export const getState = () => state;
export const subscribe = (fn) => (subs.add(fn), () => subs.delete(fn));
export const notify = () => subs.forEach((fn) => fn(state));

export function commit(mutator) {
  mutator(state);
  storage.set(CART_KEY, state.cart);
  notify();
}

export const cartList = (type) => (type === 'store' ? state.cart.store : state.cart.courses);
export const cartTotal = (type) => cartList(type).reduce((a, i) => a + Number(i.price || 0) * (i.qty || 1), 0);
export const cartCount = (type) => cartList(type).reduce((a, i) => a + (i.qty || 1), 0);
