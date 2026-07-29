import { apiPost } from './apiClient.js';

export const createSePayCheckout = async (bookingCode, customerEmail) => {
  const response = await apiPost('/payments/sepay/checkout', {
    booking_code: bookingCode,
    customer_email: customerEmail,
    payment_method: 'BANK_TRANSFER'
  });

  sessionStorage.setItem(`homer_sepay_email_${bookingCode}`, String(customerEmail || '').trim().toLowerCase());
  return response.data;
};

export const reconcileSePayPayment = async (bookingCode) => {
  const customerEmail = sessionStorage.getItem(`homer_sepay_email_${bookingCode}`) || '';
  if (!bookingCode || !customerEmail) return { paid: false, status: 'checking' };

  const response = await apiPost('/payments/sepay/reconcile', {
    booking_code: bookingCode,
    customer_email: customerEmail
  });

  return response.data;
};

export const cancelSePayPayment = async (bookingCode) => {
  const customerEmail = sessionStorage.getItem(`homer_sepay_email_${bookingCode}`) || '';
  if (!bookingCode || !customerEmail) return { cancelled: false };

  const response = await apiPost('/payments/sepay/cancel', {
    booking_code: bookingCode,
    customer_email: customerEmail
  });

  return response.data;
};

export const markSePayPaymentFailed = async (bookingCode) => {
  const customerEmail = sessionStorage.getItem(`homer_sepay_email_${bookingCode}`) || '';
  if (!bookingCode || !customerEmail) return { cancelled: false };
  const response = await apiPost('/payments/sepay/cancel', {
    booking_code: bookingCode,
    customer_email: customerEmail,
    payment_status: 'failed'
  });
  return response.data;
};

export const submitSePayCheckout = (checkout) => {
  if (!checkout?.checkout_url || checkout.method !== 'POST' || !checkout.fields) {
    throw new Error('Dữ liệu chuyển hướng SePay không hợp lệ.');
  }

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkout.checkout_url;
  form.style.display = 'none';

  Object.entries(checkout.fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value ?? '');
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
};
