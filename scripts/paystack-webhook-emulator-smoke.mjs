import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';

const projectId = 'demo-mbtech-rules';
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const functionsHost = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
const secret = 'mbtech-emulator-only-secret-not-a-real-paystack-key';
const functionUrl = `http://${functionsHost}/${projectId}/europe-west1/paystackWebhook`;
const firestoreRoot = `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents`;
const orderCollection = 'artifacts/mbtech-public-store/public/data/mbtech_orders';
const productPath = 'artifacts/mbtech-public-store/public/data/mbtech_products/paystack-emulator-product';

function stringValue(value) {
  return { stringValue: String(value) };
}

function integerValue(value) {
  return { integerValue: String(value) };
}

function numericValue(value) {
  return { doubleValue: String(value) };
}

function encodeOrder(reference, total = 2500) {
  return {
    type: stringValue('store_order'),
    userId: stringValue('anonymous'),
    customerName: stringValue('Webhook Test Customer'),
    customerEmail: stringValue('webhook-test@example.invalid'),
    customerPhone: stringValue('+2347084672771'),
    address: stringValue('12 Emulator Street, Lagos'),
    items: {
      arrayValue: {
        values: [{
          mapValue: {
            fields: {
              id: stringValue('paystack-emulator-product'),
              qty: integerValue(1),
            },
          },
        }],
      },
    },
    totalAmount: numericValue(total),
    paymentMethod: stringValue('paystack'),
    status: stringValue('Awaiting Payment'),
    transactionRef: stringValue(reference),
  };
}

async function writeDocument(path, fields) {
  const response = await fetch(`${firestoreRoot}/${path}`, {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer owner',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  assert.equal(response.status, 200, `Emulator seed failed for ${path}: ${await response.text()}`);
}

async function readDocument(path) {
  const response = await fetch(`${firestoreRoot}/${path}`, {
    headers: { Authorization: 'Bearer owner' },
  });

  assert.equal(response.status, 200, `Emulator read failed for ${path}: ${await response.text()}`);
  const body = await response.text();
  assert.equal(response.status, 200, body);
  const document = JSON.parse(body);
  return document.fields || {};
}

function sign(rawBody) {
  return createHmac('sha512', secret).update(rawBody).digest('hex');
}

async function sendWebhook(payload, signature = null) {
  const rawBody = JSON.stringify(payload);
  return fetch(functionUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-paystack-signature': signature ?? sign(rawBody),
    },
    body: rawBody,
  });
}

function charge(reference, overrides = {}) {
  return {
    event: 'charge.success',
    data: {
      status: 'success',
      reference,
      currency: 'NGN',
      amount: 250000,
      id: 987654321,
      ...overrides,
    },
  };
}

function numberField(fields, key) {
  const value = fields[key]?.integerValue ?? fields[key]?.doubleValue;
  return value === undefined ? NaN : Number(value);
}

async function main() {
  await writeDocument(productPath, {
    name: stringValue('Emulator Test Product'),
    price: integerValue(2500),
  });

  const paidReference = 'MB-EMUL001';
  await writeDocument(`${orderCollection}/${paidReference}`, encodeOrder(paidReference));
  const paidResponse = await sendWebhook(charge(paidReference));
  const paidBody = await paidResponse.text();
  assert.equal(paidResponse.status, 200, paidBody);
  assert.equal(paidBody, 'OK');

  let fields = await readDocument(`${orderCollection}/${paidReference}`);
  assert.equal(fields.status?.stringValue, 'Paid');
  assert.equal(fields.paymentStatus?.stringValue, 'Paid');
  assert.equal(numberField(fields, 'paidAmount'), 2500);
  assert.equal(numberField(fields, 'expectedAmount'), NaN);
  console.log('PASS a signed successful NGN charge updates the order to Paid at the catalog price');

  const duplicateResponse = await sendWebhook(charge(paidReference));
  assert.equal(duplicateResponse.status, 200);
  assert.equal(await duplicateResponse.text(), 'Already processed');
  console.log('PASS duplicate successful webhooks are idempotently ignored');

  const forgedReference = 'MB-EMUL002';
  await writeDocument(`${orderCollection}/${forgedReference}`, encodeOrder(forgedReference));
  const forgedResponse = await sendWebhook(charge(forgedReference), 'not-a-valid-hmac');
  assert.equal(forgedResponse.status, 401);
  fields = await readDocument(`${orderCollection}/${forgedReference}`);
  assert.equal(fields.status?.stringValue, 'Awaiting Payment');
  console.log('PASS invalid webhook signatures are rejected without changing the order');

  const mismatchReference = 'MB-EMUL003';
  await writeDocument(`${orderCollection}/${mismatchReference}`, encodeOrder(mismatchReference));
  const mismatchResponse = await sendWebhook(charge(mismatchReference, { amount: 249999 }));
  const mismatchBody = await mismatchResponse.text();
  assert.equal(mismatchResponse.status, 200, mismatchBody);
  assert.equal(mismatchBody, 'OK');
  fields = await readDocument(`${orderCollection}/${mismatchReference}`);
  assert.equal(fields.status?.stringValue, 'Payment Mismatch');
  assert.equal(fields.paymentStatus?.stringValue, 'Review');
  assert.equal(numberField(fields, 'paidAmount'), 2499.99);
  console.log('PASS a correctly signed amount mismatch is flagged for manual review');

  const currencyReference = 'MB-EMUL004';
  await writeDocument(`${orderCollection}/${currencyReference}`, encodeOrder(currencyReference));
  const currencyResponse = await sendWebhook(charge(currencyReference, { currency: 'USD' }));
  const currencyBody = await currencyResponse.text();
  assert.equal(currencyResponse.status, 200, currencyBody);
  assert.equal(currencyBody, 'OK');
  fields = await readDocument(`${orderCollection}/${currencyReference}`);
  assert.equal(fields.status?.stringValue, 'Payment Mismatch');
  console.log('PASS non-NGN charges cannot mark an order as Paid');

  const ignoredReference = 'MB-EMUL005';
  await writeDocument(`${orderCollection}/${ignoredReference}`, encodeOrder(ignoredReference));
  const ignoredResponse = await sendWebhook({
    event: 'transfer.success',
    data: { status: 'success', reference: ignoredReference },
  });
  assert.equal(ignoredResponse.status, 200);
  assert.equal(await ignoredResponse.text(), 'Ignored');
  fields = await readDocument(`${orderCollection}/${ignoredReference}`);
  assert.equal(fields.status?.stringValue, 'Awaiting Payment');
  console.log('PASS unrelated Paystack events are ignored');

  console.log('Paystack webhook emulator checks: 6 passed.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
