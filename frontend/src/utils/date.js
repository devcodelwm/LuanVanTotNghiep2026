export const pad2 = (value) => String(value).padStart(2, '0');

const VIETNAM_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const getVietnamDateParts = (value) => {
  if (!value) return null;

  if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      return {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3])
      };
    }
  }

  const date = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: VIETNAM_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const parts = formatter.formatToParts(date);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);

  if (!year || !month || !day) return null;
  return { year, month, day };
};

export const parseVietnamDate = (value) => {
  const parts = getVietnamDateParts(value);
  if (!parts) return null;

  const date = new Date(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const resetTime = (date) => {
  const next = parseVietnamDate(date);
  return next || null;
};

export const toIsoDateString = (date) => {
  const parts = getVietnamDateParts(date);
  if (!parts) return '';
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
};

export const formatDateVi = (value, fallback = '') => {
  const parts = getVietnamDateParts(value);
  if (!parts) return fallback;
  return `${pad2(parts.day)}/${pad2(parts.month)}/${parts.year}`;
};

export const diffNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const start = resetTime(checkIn);
  const end = resetTime(checkOut);
  if (!start || !end) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
};
