import { getLoaiHomestays } from './homestayType.js';
import { getHolidays } from './holiday.js';
import { apiPut } from './apiClient.js';
import { readStoreJson, writeStoreJson } from './apiStore.js';

// --- Helpers ---
const parseDateLike = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const text = String(value).trim();
  if (!text) return null;

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const date = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 0, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setHours(0, 0, 0, 0);
  return parsed;
};

const getMonthFromDateLike = (value) => {
  if (typeof value === 'number') return value;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.getMonth() + 1;
  }

  const text = String(value || '').trim();
  if (!text) return null;

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return Number(isoMatch[2]);
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getMonth() + 1;
};

const getMonthlyPriceAdjustmentsKey = () => 'homer_gia_theo_thang';

const readMonthlyAdjustments = () => {
  return readStoreJson(getMonthlyPriceAdjustmentsKey(), {});
};

const writeMonthlyAdjustments = (data) => {
  writeStoreJson(getMonthlyPriceAdjustmentsKey(), data);
};

export const createDefaultMonthlyPriceAdjustments = () => {
  const adjustments = {};
  for (let month = 1; month <= 12; month += 1) {
    adjustments[month] = 0;
  }
  return adjustments;
};

export const normalizeMonthlyPriceAdjustments = (data = {}) => {
  const normalized = createDefaultMonthlyPriceAdjustments();
  if (data && typeof data === 'object') {
    for (let month = 1; month <= 12; month += 1) {
      normalized[month] = Number(data[month] || 0);
    }
  }
  return normalized;
};

export const getMonthlyPriceAdjustments = () => {
  return normalizeMonthlyPriceAdjustments(readMonthlyAdjustments());
};

export const saveMonthlyPriceAdjustments = (data) => {
  const normalized = normalizeMonthlyPriceAdjustments(data);
  writeMonthlyAdjustments(normalized);
  apiPut('/gia-theo-thang', { data: normalized }).catch(error => {
    console.warn('Could not save gia_theo_thang to API:', error);
  });
  return normalized;
};

export const getMonthlyAdjustedBasePrice = (basePrice, dateOrMonth = new Date()) => {
  const month = getMonthFromDateLike(dateOrMonth) || (new Date().getMonth() + 1);

  const monthlyPercent = Number(getMonthlyPriceAdjustments()[month] || 0);
  return Math.round(Number(basePrice || 0) * (1 + monthlyPercent / 100));
};

// --- Core pricing ---
export const calculateBookingPrice = (loaiHomestayId, checkIn, checkOut, quantity = 1) => {
  const loai = getLoaiHomestays().find(l => String(l.id) === String(loaiHomestayId));
  if (!loai) return null;

  const start = parseDateLike(checkIn);
  const end = parseDateLike(checkOut);
  if (!start || !end) return null;
  start.setHours(0,0,0,0);
  end.setHours(0,0,0,0);

  const nights = Math.round((end - start) / 86400000);
  if (nights <= 0) return null;

  const holidays = getHolidays();
  const giaGoc = parseFloat(loai.price || loai.gia_goc || 0);
  const monthlyPriceAdjustments = getMonthlyPriceAdjustments();

  let baseTotal = 0;
  let weekendSurchargeTotal = 0;
  let holidaySurchargeTotal = 0;

  let holidayNights = 0;
  let weekendNights = 0;
  let regularNights = 0;

  let temp = new Date(start);
  while (temp < end) {
    const year = temp.getFullYear();
    const month = String(temp.getMonth() + 1).padStart(2, '0');
    const monthIndex = temp.getMonth() + 1;
    const day = String(temp.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const tempDay = temp.getDay(); // 5 = Friday, 6 = Saturday
    const monthlyPercent = parseFloat(monthlyPriceAdjustments[monthIndex] || 0);
    const nightlyBasePrice = giaGoc * (1 + (monthlyPercent / 100));

    // 1. Check Holiday
    const isHoliday = holidays.some(h => {
      const repeats = h.lap_lai_hang_nam === 1 || h.lap_lai_hang_nam === true || String(h.lap_lai_hang_nam) === '1';
      if (repeats) {
        const startMonthDay = h.ngay_bat_dau.substring(5, 10);
        const endMonthDay = h.ngay_ket_thuc.substring(5, 10);
        const currentMonthDay = dateStr.substring(5, 10);
        return startMonthDay <= endMonthDay
          ? currentMonthDay >= startMonthDay && currentMonthDay <= endMonthDay
          : currentMonthDay >= startMonthDay || currentMonthDay <= endMonthDay;
      }
      return dateStr >= h.ngay_bat_dau && dateStr <= h.ngay_ket_thuc;
    });

    if (isHoliday) {
      holidayNights++;
      const surcharge = nightlyBasePrice * (parseFloat(loai.gia_tri_phu_thu_ngay_le || 0) / 100);
      holidaySurchargeTotal += surcharge;
    } else if (tempDay === 5 || tempDay === 6) {
      // 2. Weekend surcharge applies only to Fri 14:00 -> Sat 12:00 and Sat 14:00 -> Sun 12:00 nights.
      weekendNights++;
      const giaTri = parseFloat(loai.gia_tri_phu_thu_cuoi_tuan || 0);
      const surcharge = nightlyBasePrice * (giaTri / 100);
      weekendSurchargeTotal += surcharge;
    } else {
      regularNights++;
    }

    baseTotal += nightlyBasePrice;
    temp.setDate(temp.getDate() + 1);
  }

  // Multiply components by selected quantity
  baseTotal = baseTotal * quantity;
  weekendSurchargeTotal = weekendSurchargeTotal * quantity;
  holidaySurchargeTotal = holidaySurchargeTotal * quantity;

  const subtotal = baseTotal + weekendSurchargeTotal + holidaySurchargeTotal;
  const serviceFee = 0;
  const grandTotal = subtotal;

  return {
    baseTotal,
    weekendSurchargeTotal,
    holidaySurchargeTotal,
    subtotal,
    serviceFee,
    grandTotal,
    nights,
    holidayNights,
    weekendNights,
    regularNights,
    quantity
  };
};
