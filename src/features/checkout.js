import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { COLLECTIONS, PAYSTACK_KEY, WHATSAPP_NUM, APP_ID } from '../lib/config.js';
import { getState, commit, cartList, cartTotal, subscribe } from '../lib/store.js';
import { naira, orderRef, waLink } from '../lib/utils.js';
import { validateCheckoutDetails, createCheckoutOrder, isMatchingPaystackSuccess } from './checkout-core.js';
import { openModal, closeModal, toast, withBusy, refreshIcons } from '../lib/ui.js';
import { clearCart } from './cart.js';
import { track } from '../lib/consent.js';

const $ = (id) => document.getElementById(id);
let paystackLoading;

function setPaystackAvailability(available, checking = false) {
  const button = $('btn-paystack-co');
  if (!button) return;
  button.disabled = !available;
  button.classList.toggle('opacity-60', !available);
  button.classList.toggle('cursor-not-allowed', !available);
  button.setAttribute('aria-busy', String(checking));
  button.innerHTML = checking
    ? '<i data-lucide="loader-2" class="w-[18px] h-[18px] animate-spin"></i> Checking Paystack...'
    : available
      ? '<i data-lucide="credit-card" class="w-[18px] h-[18px]"></i> Pay with Paystack'
      : '<i data-lucide="shield-alert" class="w-[18px] h-[18px]"></i> Paystack Unavailable';
  refreshIcons();
}

export function configureCheckoutPaymentOptions() {
  const container = $('checkout-payment-options');
  const paystack = $('btn-paystack-co');
  const whatsapp = $('btn-whatsapp-co');
  const divider = $('checkout-payment-divider');
  if (!container || !paystack || !whatsapp || !divider) return;
  container.prepend(paystack);
  paystack.after(divider);
  divider.after(whatsapp);
  paystack.classList.add('checkout-paystack-highlight');
  setPaystackAvailability(Boolean(PAYSTACK_KEY), true);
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
  loadPaystack()
    .then(() => setPaystackAvailability(true))
    .catch(() => setPaystackAvailability(false));
  track('begin_checkout', {
    value: cartTotal(type),
    currency: 'NGN',
    checkout_type: type,
    item_count: items.reduce((sum, item) => sum + (item.qty || 1), 0),
    items: items.map((item) => ({
      item_id: item.id,
      item_name: item.name || item.title,
      item_category: item.category || (type === 'store' ? 'Store' : 'Academy'),
      price: Number(item.price || 0),
      quantity: item.qty || 1,
    })),
  });
  openModal('checkoutModal');
}

function readForm(isStore) {
  return validateCheckoutDetails({
    name: $('co-name').value,
    email: $('co-email').value,
    phone: $('co-phone').value,
    address: $('co-address').value,
  }, isStore);
}

async function saveOrder(order, ref) {
  // Doc id == reference so the payment webhook can find and verify it server-side.
  await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', COLLECTIONS.orders, ref), { ...order, createdAt: serverTimestamp() });
}

export async function processCheckout(method, btn) {
  const s = getState();
  const type = s.checkoutType;
  const isStore = type === 'store';
  const form = readForm(isStore);
  if (form.error) { toast(form.error, 'error'); $(form.field)?.focus(); return; }

  const items = cartList(type).map(({ id, name, title, price, qty, category }) => ({ id, name: name || title, price: Number(price || 0), qty: qty || 1, category: category || '' }));
  const total = cartTotal(type);
  if (!items.length || total <= 0) { toast('Your cart is empty.', 'error'); return; }
  const ref = orderRef();
  const summary = items.map((i) => `${i.name}${i.qty > 1 ? ` x${i.qty}` : ''}`).join(', ');

  const order = createCheckoutOrder({
    checkoutType: type,
    userId: s.user?.uid || 'anonymous',
    form,
    items,
    total,
    method,
    reference: ref,
  });

  const finish = () => { clearCart(type); closeModal('checkoutModal'); };
  const waMsg = (head) => `${head}\nRef: ${ref}\nName: ${form.name}\nPhone: ${form.phone}\nEmail: ${form.email}\n${isStore ? `Address: ${form.address}\n` : ''}Items: ${summary}\nTotal: ${naira(total)}`;

  if (method === 'paystack') {
    await withBusy(btn, 'Opening Paystack…', async () => {
      try {
        // The webhook may arrive as soon as Paystack opens. Persist first so it can
        // always find the reference and re-price the order server-side.
        await saveOrder(order, ref);
        await loadPaystack();
        const handler = window.PaystackPop.setup({
          key: PAYSTACK_KEY, email: form.email, amount: Math.round(total * 100), currency: 'NGN', ref,
          channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer'],
          metadata: { custom_fields: [{ display_name: 'Name', value: form.name }, { display_name: 'Items', value: summary }] },
          callback: (res) => {
            if (!isMatchingPaystackSuccess(res, ref)) {
              toast('Payment was not completed. Your order is saved; you can retry.', 'error');
              return;
            }
            finish();
            track('purchase', {
              transaction_id: res.reference || ref,
              value: total,
              currency: 'NGN',
              payment_type: 'paystack',
              items: items.map((item) => ({
                item_id: item.id,
                item_name: item.name,
                item_category: item.category || '',
                price: Number(item.price || 0),
                quantity: item.qty || 1,
              })),
            });
            toast('Paystack payment submitted. Keep your reference for confirmation.');
            window.location.href = waLink(WHATSAPP_NUM, waMsg(`Paystack payment submitted (txn ${res.reference || ref}). Please confirm my ${isStore ? 'order' : 'enrollment'} manually.`));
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
    // Persist first so WhatsApp leads and their order details remain available in the CRM.
    try {
      await saveOrder(order, ref);
    } catch {
      toast('Could not save your order. Please retry or contact us on WhatsApp.', 'error');
      return;
    }
    finish();
    track('generate_lead', {
      transaction_id: ref,
      value: total,
      currency: 'NGN',
      lead_type: isStore ? 'store_order_whatsapp' : 'course_enrollment_whatsapp',
      payment_type: 'whatsapp',
      item_count: items.length,
    });
    toast(`Order ${ref} created. Opening WhatsApp…`);
    window.location.href = waLink(WHATSAPP_NUM, waMsg(`New ${isStore ? 'Order' : 'Enrollment'}!`));
  });
}

