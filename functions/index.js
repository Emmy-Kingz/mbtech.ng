// Paystack webhook: the ONLY place an order can become "Paid".
// UNTESTED SCAFFOLD - deploy to a staging project and run a Paystack TEST-mode payment first.
//
// Setup:
//   firebase functions:secrets:set PAYSTACK_SECRET_KEY        (sk_live_... / sk_test_...)
//   firebase deploy --only functions
//   Paystack Dashboard > Settings > API Keys & Webhooks > Webhook URL = <deployed paystackWebhook URL>
import { createHmac, timingSafeEqual } from 'node:crypto';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

initializeApp();
const db = getFirestore();
const PAYSTACK_SECRET_KEY = defineSecret('PAYSTACK_SECRET_KEY');
const BASE = 'artifacts/mbtech-public-store/public/data';

/** Re-price the order from the live catalog so a tampered client total can never be "paid". */
async function expectedTotal(items) {
  let total = 0;
  if (!Array.isArray(items) || items.length > 50) return null;
  for (const it of items) {
    if (!it || typeof it.id !== 'string') return null;
    const [p, c] = await Promise.all([db.doc(`${BASE}/mbtech_products/${it.id}`).get(), db.doc(`${BASE}/mbtech_courses/${it.id}`).get()]);
    const snap = p.exists ? p : c.exists ? c : null;
    if (!snap) return null;
    total += Number(snap.data().price || 0) * Math.max(1, Math.min(10, Number(it.qty) || 1));
  }
  return total;
}

export const paystackWebhook = onRequest({ secrets: [PAYSTACK_SECRET_KEY], cors: false, region: 'europe-west1' }, async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).send('Method not allowed');

    const sig = String(req.get('x-paystack-signature') || '');
    const rawBody = Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.from(JSON.stringify(req.body || {}));
    const expected = createHmac('sha512', PAYSTACK_SECRET_KEY.value()).update(rawBody).digest('hex');
    const a = Buffer.from(sig, 'utf8'); const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return res.status(401).send('Bad signature');

    const { event, data } = req.body || {};
    if (event !== 'charge.success' || data?.status !== 'success') return res.status(200).send('Ignored');

    const ref = String(data.reference || '');
    if (!/^MB-[A-Z0-9]{6,12}$/.test(ref)) return res.status(200).send('Invalid reference');
    const orderRef = db.doc(`${BASE}/mbtech_orders/${ref}`);
    const snap = await orderRef.get();
    if (!snap.exists) return res.status(200).send('Unknown reference');
    const order = snap.data();
    if (order.status === 'Paid') return res.status(200).send('Already processed');

    const paid = Number(data.amount) / 100;
    const want = await expectedTotal(Array.isArray(order.items) ? order.items : []);
    const ok = order.paymentMethod === 'paystack'
      && order.transactionRef === ref
      && data.currency === 'NGN'
      && want !== null
      && paid === want
      && Number(order.totalAmount) === want
      && Number.isSafeInteger(data.amount)
      && data.amount === Math.round(want * 100);

    await orderRef.update(ok
      ? { status: 'Paid', paymentStatus: 'Paid', paidAmount: paid, paidAt: FieldValue.serverTimestamp(), paystackId: data.id }
      : { status: 'Payment Mismatch', paymentStatus: 'Review', paidAmount: paid, expectedAmount: want, paystackId: data.id });
    return res.status(200).send('OK');
  } catch (error) {
    console.error('Paystack webhook processing failed', error);
    return res.status(500).send('Webhook processing failed');
  }
});
