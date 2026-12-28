import { describe, expect, it } from 'vitest';
import { createCheckoutOrder, isMatchingPaystackSuccess, validateCheckoutDetails } from './checkout-core.js';

describe('checkout details validation', () => {
  it('normalizes Nigerian phone numbers and keeps enrollment addresses optional', () => {
    expect(validateCheckoutDetails({
      name: ' Ada Lovelace ', email: 'ada@example.com', phone: '0708 467 2771',
    }, false)).toEqual({
      name: 'Ada Lovelace', email: 'ada@example.com', phone: '+2347084672771', address: '',
    });
  });

  it('requires a delivery address for store checkout', () => {
    expect(validateCheckoutDetails({
      name: 'Ada Lovelace', email: 'ada@example.com', phone: '0708 467 2771', address: 'Short',
    }, true)).toMatchObject({ error: 'Please enter a full delivery address.', field: 'co-address' });
  });

  it.each([
    [{ name: 'A', email: 'ada@example.com', phone: '0708 467 2771' }, 'co-name'],
    [{ name: 'Ada Lovelace', email: 'invalid', phone: '0708 467 2771' }, 'co-email'],
    [{ name: 'Ada Lovelace', email: 'ada@example.com', phone: '123' }, 'co-phone'],
  ])('rejects invalid checkout details', (details, field) => {
    expect(validateCheckoutDetails(details, false)).toMatchObject({ field });
  });
});

describe('checkout order and Paystack callback contract', () => {
  const base = {
    checkoutType: 'store',
    userId: 'user-123',
    form: { name: 'Ada', email: 'ada@example.com', phone: '+2347084672771', address: 'Lagos, Nigeria' },
    items: [{ id: 'solar-1', name: 'Solar kit', price: 2500, qty: 1 }],
    total: 2500,
    reference: 'MB-ABC123',
  };

  it('creates a pending Paystack order and never marks it Paid in the browser', () => {
    expect(createCheckoutOrder({ ...base, method: 'paystack' })).toMatchObject({
      type: 'store_order', status: 'Awaiting Payment', paymentMethod: 'paystack', totalAmount: 2500,
    });
  });

  it('creates WhatsApp orders with their separate pending state', () => {
    expect(createCheckoutOrder({ ...base, method: 'whatsapp' })).toMatchObject({
      status: 'Pending WhatsApp', paymentMethod: 'whatsapp',
    });
  });

  it('accepts only a successful Paystack callback for the same order reference', () => {
    expect(isMatchingPaystackSuccess({ status: 'success', reference: 'MB-ABC123' }, 'MB-ABC123')).toBe(true);
    expect(isMatchingPaystackSuccess({ status: 'success', reference: 'MB-OTHER1' }, 'MB-ABC123')).toBe(false);
    expect(isMatchingPaystackSuccess({ status: 'failed', reference: 'MB-ABC123' }, 'MB-ABC123')).toBe(false);
  });
});
