import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyPaystackSignature(rawBody, signature, secret) {
  if (!secret || typeof signature !== 'string' || !signature) return false;
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody ?? '');
  const digest = createHmac('sha512', secret).update(body).digest('hex');
  const supplied = Buffer.from(signature, 'utf8');
  const expected = Buffer.from(digest, 'utf8');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function evaluatePaystackCharge(order, data, expectedTotal) {
  const reference = String(data?.reference ?? '');
  const amountIsSafeInteger = Number.isSafeInteger(data?.amount);
  const paidMinorUnits = amountIsSafeInteger ? data.amount : null;
  const expected = Number(expectedTotal);
  const expectedMinorUnits = Number.isFinite(expected) ? Math.round(expected * 100) : null;

  const approved = data?.status === 'success'
    && order?.paymentMethod === 'paystack'
    && /^MB-[A-Z0-9]{6,12}$/.test(reference)
    && order?.transactionRef === reference
    && data?.currency === 'NGN'
    && expectedTotal !== null
    && Number.isFinite(expected)
    && expected > 0
    && Number(order?.totalAmount) === expected
    && amountIsSafeInteger
    && paidMinorUnits === expectedMinorUnits;

  return {
    approved,
    paidAmount: amountIsSafeInteger ? paidMinorUnits / 100 : Number(data?.amount) / 100,
    expectedAmount: expectedTotal,
  };
}
