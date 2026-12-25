import { getState, commit, cartList } from '../lib/store.js';
import { toast } from '../lib/ui.js';
import { track } from '../lib/consent.js';

const source = (type) => (type === 'store' ? getState().data.products : getState().data.courses);

export function toggleCart(type, id) {
  const exists = cartList(type).some((i) => i.id === id);
  const item = source(type).find((i) => i.id === id);
  if (!exists && !item) return;
  commit((st) => {
    const list = st.cart[type];
    const idx = list.findIndex((i) => i.id === id);
    if (idx > -1) list.splice(idx, 1);
    else list.push({ ...item, qty: 1 });
  });
  if (!exists) window.mbtechBot?.observe(type === 'store' ? 'product_interest' : 'course_interest', item.name || item.title || id);
  toast(exists ? 'Removed from cart' : 'Added to cart', exists ? 'info' : 'success');
  if (!exists) track('add_to_cart', { item_id: id, item_name: item.name || item.title, value: item.price, currency: 'NGN' });
}

export function changeQty(id, delta) {
  commit((st) => {
    const line = st.cart.store.find((i) => i.id === id);
    if (!line) return;
    line.qty = Math.min(10, (line.qty || 1) + delta);
    if (line.qty < 1) st.cart.store = st.cart.store.filter((i) => i.id !== id);
  });
}

export const clearCart = (type) => commit((st) => { st.cart[type] = []; });
