import { isEmail, normalizePhone } from '../lib/utils.js';

export function validateCheckoutDetails({ name, email, phone, address } = {}, isStore = false) {
  const customerName = String(name ?? '').trim();
  const customerEmail = String(email ?? '').trim();
  const customerPhone = normalizePhone(phone);
  const deliveryAddress = String(address ?? '').trim();

  if (customerName.length < 2) return { error: 'Please enter your full name.', field: 'co-name' };
  if (!isEmail(customerEmail)) return { error: 'Enter a valid email address.', field: 'co-email' };
  if (!customerPhone) return { error: 'Enter a valid Nigerian phone number (e.g. 0708 467 2771).', field: 'co-phone' };
  if (isStore && deliveryAddress.length < 8) {
    return { error: 'Please enter a full delivery address.', field: 'co-address' };
  }

  return {
    name: customerName,
    email: customerEmail,
    phone: customerPhone,
    address: isStore ? deliveryAddress : '',
  };
}

export function createCheckoutOrder({ checkoutType, userId, form, items, total, method, reference }) {
  const isStore = checkoutType === 'store';
  return {
    type: isStore ? 'store_order' : 'course_enrollment',
    userId: userId || 'anonymous',
    customerName: form.name,
    customerEmail: form.email,
    customerPhone: form.phone,
    address: form.address,
    items,
    totalAmount: total,
    paymentMethod: method,
    status: method === 'paystack' ? 'Awaiting Payment' : 'Pending WhatsApp',
    transactionRef: reference,
  };
}

export function isMatchingPaystackSuccess(response, reference) {
  return response?.status === 'success'
    && typeof response.reference === 'string'
    && response.reference === reference;
}
