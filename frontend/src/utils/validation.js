export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

export const isNonEmpty = (value) => String(value || '').trim().length > 0;

export const hasMinLength = (value, minLength) => String(value || '').length >= minLength;

export const sanitizePhone = (value) => String(value || '').replace(/\D/g, '').slice(0, 10);

export const isValidPhone = (value) => /^0\d{9}$/.test(String(value || '').trim());
