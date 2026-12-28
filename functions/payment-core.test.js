import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { evaluatePaystackCharge, verifyPaystackSignature } from './payment-core.js';

const secret = 'test-secret-only';
const body = Buffer.from(JSON.stringify({ event: 'charge.success', data: { reference: 'MB-ABC123' } }));
const signature = createHmac('sha512', secret).update(body).digest('hex');
const order = { paymentMethod: 'paystack', transactionRef: 'MB-ABC123', totalAmount: 2500 };
const charge = { status: 'success', reference: 'MB-ABC123', currency: 'NGN', amount: 250000 };

test('Paystack signature validation accepts the exact raw request body', () => {
  assert.equal(verifyPaystackSignature(body, signature, secret), true);
});

test('Paystack signature validation rejects altered bodies, wrong keys and malformed signatures', () => {
  assert.equal(verifyPaystackSignature(Buffer.from(body.toString() + ' '), signature, secret), false);
  assert.equal(verifyPaystackSignature(body, signature, 'wrong-secret'), false);
  assert.equal(verifyPaystackSignature(body, signature.slice(1), secret), false);
  assert.equal(verifyPaystackSignature(body, '', secret), false);
  assert.equal(verifyPaystackSignature(body, signature, ''), false);
});

test('a correctly signed successful NGN charge at the catalog price is approved', () => {
  assert.deepEqual(evaluatePaystackCharge(order, charge, 2500), {
    approved: true, paidAmount: 2500, expectedAmount: 2500,
  });
});

test('payment verification rejects wrong status, currency, reference and method', () => {
  assert.equal(evaluatePaystackCharge(order, { ...charge, status: 'failed' }, 2500).approved, false);
  assert.equal(evaluatePaystackCharge(order, { ...charge, currency: 'USD' }, 2500).approved, false);
  assert.equal(evaluatePaystackCharge(order, { ...charge, reference: 'MB-OTHER1' }, 2500).approved, false);
  assert.equal(evaluatePaystackCharge({ ...order, paymentMethod: 'whatsapp' }, charge, 2500).approved, false);
  assert.equal(evaluatePaystackCharge({ ...order, transactionRef: 'MB-OTHER1' }, charge, 2500).approved, false);
});

test('payment verification rejects catalog, stored-order and minor-unit amount mismatches', () => {
  assert.equal(evaluatePaystackCharge(order, charge, 2400).approved, false);
  assert.equal(evaluatePaystackCharge({ ...order, totalAmount: 2400 }, charge, 2500).approved, false);
  assert.equal(evaluatePaystackCharge(order, { ...charge, amount: 249999 }, 2500).approved, false);
  assert.equal(evaluatePaystackCharge(order, { ...charge, amount: 250000.5 }, 2500).approved, false);
  assert.equal(evaluatePaystackCharge(order, charge, null).approved, false);
});
