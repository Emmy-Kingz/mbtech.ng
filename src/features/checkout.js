import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { COLLECTIONS, PAYSTACK_KEY, WHATSAPP_NUM, APP_ID } from '../lib/config.js';
import { getState, commit, cartList, cartTotal, subscribe } from '../lib/store.js';
import { naira, normalizePhone, isEmail, orderRef, waLink } from '../lib/utils.js';
import { openModal, closeModal, toast, withBusy } from '../lib/ui.js';
import { clearCart } from './cart.js';
import { track } from '../lib/consent.js';

const $ = (id) => document.getElementById(id);
let paystackLoading;

export function configureCheckoutPaymentOptions() {
  const container = $('checkout-payment-options');
  const paystack = $('btn-paystack-co');
  const whatsapp = $('btn-whatsapp-co');
  const divider = $('checkout-payment-divider');
  if (!container || !paystack || !whatsapp || !divider) return;

  const signedIn = !!getState().user && !getState().user.isAnonymous;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const showPaystack = signedIn || !isMobile;

  paystack.classList.toggle('hidden-safely', !showPaystack);
  divider.classList.toggle('hidden-safely', !showPaystack);
  paystack.classList.toggle('checkout-paystack-highlight', signedIn);

  if (!showPaystack) {
    container.prepend(whatsapp);
  } else if (signedIn) {
    container.prepend(paystack);
    divider.after(whatsapp);
  } else {
    container.prepend(whatsapp);
    whatsapp.after(divider);
    divider.after(paystack);
  }
}

subscribe(configureCheckoutPaymentOptions);
window.matchMedia('(max-width: 767px)').addEventListener?.('change', configureCheckoutPaymentOptions);

/** Load Paystack only when someone actually checks out (was blocking every page load). */
function loadPaystack() {
  if (window.PaystackPop) return Promise.resolve();
  if (!PAYSTACK_KEY) return Promise.reject(new Error('Paystack is not configured.'));
  paystackLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://js.paystack.co/v1/inline.js';
    s.onload = resolve;
    s.onerror = () => { paystackLoading = null; reject(new Error('Could not load Paystack. Check your connection.')); };
    document.head.appendChild(s);
  });
  return paystackLoading;
}

export function openCheckout(type) {
  commit((st) => { st.checkoutType = type; });
  const isStore = type === 'store';
  const items = cartList(type);
  if (!items.length) return;
  $('co-header').textContent = isStore ? 'Secure Store Checkout' : 'Secure Course Enrollment';
  $('co-sub').textContent = isStore ? 'Complete your order' : 'Complete your registration to secure your spot.';
  $('co-items-label').textContent = isStore ? 'Items' : 'Selected Courses';
  $('co-count').textContent = items.reduce((a, i) => a + (i.qty || 1), 0);
  $('co-titles').textContent = items.map((i) => `${i.name || i.title}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ');
  $('co-total').textContent = cartTotal(type).toLocaleString('en-NG');
  const addr = $('co-address');
  addr.classList.toggle('hidden-safely', !isStore);
  addr.required = isStore;
  const u = getState().user;
  if (u && !u.isAnonymous && u.email && !$('co-email').value) $('co-email').value = u.email;
  configureCheckoutPaymentOptions();
  if (u && !u.isAnonymous) loadPaystack().catch(() => {});
  else if (!window.matchMedia('(max-width: 767px)').matches) loadPaystack().catch(() => {});
  track('begin_checkout', { value: cartTotal(type), currency: 'NGN' });
  openModal('checkoutModal');
}

function readForm(isStore) {
  const name = $('co-name').value.trim();
  const email = $('co-email').value.trim();
  const phone = normalizePhone($('co-phone').value);
  const address = $('co-address').value.trim();
  if (name.length < 2) return { error: 'Please enter your full name.', field: 'co-name' };
  if (!isEmail(email)) return { error: 'Enter a valid email address.', field: 'co-email' };
  if (!phone) return { error: 'Enter a valid Nigerian phone number (e.g. 0708 467 2771).', field: 'co-phone' };
  if (isStore && address.length < 8) return { error: 'Please enter a full delivery address.', field: 'co-address' };
  return { name, email, phone, address: isStore ? address : '' };
}

async function saveOrder(order, ref) {
  // Doc id == reference so the payment webhook can find and verify it server-side.
  await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', COLLECTIONS.orders, ref), { ...order, createdAt: serverTimestamp() });
}

export async function processCheckout(method, btn) {
  const s = getState();
  const type = s.checkoutType;
  const signedIn = !!s.user && !s.user.isAnonymous;
  if (method === 'paystack' && window.matchMedia('(max-width: 767px)').matches && !signedIn) {
    toast('Pay with WhatsApp on mobile, or sign in to use Paystack.', 'info');
    return;
  }
  const isStore = type === 'store';
  const form = readForm(isStore);
  if (form.error) { toast(form.error, 'error'); $(form.field)?.focus(); return; }

  const items = cartList(type).map(({ id, name, title, price, qty, category }) => ({ id, name: name || title, price: Number(price || 0), qty: qty || 1, category: category || '' }));
  const total = cartTotal(type);
  if (!items.length || total <= 0) { toast('Your cart is empty.', 'error'); return; }
  const ref = orderRef();
  const summary = items.map((i) => `${i.name}${i.qty > 1 ? ` x${i.qty}` : ''}`).join(', ');

  const order = {
    type: isStore ? 'store_order' : 'course_enrollment',
    userId: s.user?.uid || 'anonymous',
    customerName: form.name, customerEmail: form.email, customerPhone: form.phone, address: form.address,
    items, totalAmount: total, paymentMethod: method,
    // Never trust the browser to say "Paid". Firestore rules force this value; the Paystack
    // webhook (functions/index.js) flips it to "Paid" after verifying with Paystack's server.
    status: method === 'paystack' ? 'Awaiting Payment' : 'Pending WhatsApp',
    transactionRef: ref,
  };

  const finish = () => { clearCart(type); closeModal('checkoutModal'); };
  const waMsg = (head) => `${head}\nRef: ${ref}\nName: ${form.name}\nPhone: ${form.phone}\nEmail: ${form.email}\n${isStore ? `Address: ${form.address}\n` : ''}Items: ${summary}\nTotal: ${naira(total)}`;

  if (method === 'paystack') {
    await withBusy(btn, 'Opening Paystack…', async () => {
      try {
        // Save in parallel; do not make the Paystack loader wait on Firestore.
        void saveOrder(order, ref).catch((err) => console.warn('Order save failed:', err.code || err.message));
        await loadPaystack();
        const handler = window.PaystackPop.setup({
          key: PAYSTACK_KEY, email: form.email, amount: Math.round(total * 100), currency: 'NGN', ref,
          channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer'],
          metadata: { custom_fields: [{ display_name: 'Name', value: form.name }, { display_name: 'Items', value: summary }] },
          callback: (res) => {
            if (res.status !== 'success') {
              toast('Payment was not completed. Your order is saved; you can retry.', 'error');
              return;
            }
            finish();
            track('purchase', { transaction_id: res.reference || ref, value: total, currency: 'NGN' });
            toast('Payment received. We are confirming it now.');
            window.location.href = waLink(WHATSAPP_NUM, waMsg(`Payment made via Paystack (txn ${res.reference || ref}). Please confirm my ${isStore ? 'order' : 'enrollment'}.`));
          },
          onClose: () => toast('Payment window closed. Your order is saved; you can retry any time.', 'info'),
        });
        handler.openIframe();
      } catch (err) {
        console.warn('Paystack setup failed:', err);
        toast(err.message?.includes('Paystack') || err.message?.includes('configured') ? err.message : 'Could not start payment. Please try again or use WhatsApp.', 'error');
      }
    });
    return;
  }

  await withBusy(btn, 'Processing…', async () => {
    // WhatsApp should open immediately; Firestore persistence must never block checkout.
    void saveOrder(order, ref).catch((err) => console.warn('Order save failed (continuing via WhatsApp):', err.code || err.message));
    finish();
    track('generate_lead', { transaction_id: ref, value: total, currency: 'NGN' });
    toast(`Order ${ref} created. Opening WhatsApp…`);
    window.location.href = waLink(WHATSAPP_NUM, waMsg(`New ${isStore ? 'Order' : 'Enrollment'}!`));
  });
}

