import { STORAGE_KEYS } from '../constants';
import { readJson, writeJson } from '../utils';
import { apiPut } from './apiClient.js';
import { getBookings } from './booking.js';

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

const todayInVietnam = () => {
  const parts = Object.fromEntries(dateFormatter.formatToParts(new Date()).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const normalizeDateOnly = (value) => {
  if (!value) return null;

  if (typeof value === 'string') {
    const dateOnly = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    if (dateOnly) return dateOnly;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = Object.fromEntries(dateFormatter.formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const isCancelledStatus = (status) => {
  const text = String(status || '').toLowerCase();
  return text.includes('huy') || text.includes('da_huy') || text.includes('cancel');
};

const getBookingCouponCode = (booking) => String(
  booking?.couponCode ||
  booking?.coupon_code ||
  booking?.ma_giam_gia ||
  booking?.discountCode ||
  ''
).trim().toUpperCase();

const normalizeCoupon = (coupon) => ({
  ...coupon,
  code: coupon.code || coupon.ma || '',
  type: coupon.type || coupon.loai_giam_gia || 'phan_tram',
  discount: Number(coupon.discount ?? coupon.gia_tri_giam_gia ?? 0),
  minPrice: Number(coupon.minPrice ?? coupon.gia_tri_don_toi_thieu ?? 0),
  maxDiscount: Number(coupon.maxDiscount ?? coupon.muc_giam_toi_da ?? 0),
  ngay_bat_dau: normalizeDateOnly(coupon.ngay_bat_dau),
  ngay_ket_thuc: normalizeDateOnly(coupon.ngay_ket_thuc),
  gioi_han_su_dung: coupon.gioi_han_su_dung ?? null
});

export const getCoupons = () => {
  const coupons = readJson(null, STORAGE_KEYS.COUPONS, []);
  return Array.isArray(coupons) ? coupons.map(normalizeCoupon) : [];
};

export const saveCoupons = async (coupons) => {
  const nextCoupons = (Array.isArray(coupons) ? coupons : []).map(normalizeCoupon);
  const response = await apiPut('/ma-giam-gia', { coupons: nextCoupons });
  const savedCoupons = Array.isArray(response.data)
    ? response.data.map(normalizeCoupon)
    : nextCoupons;
  return writeJson(null, STORAGE_KEYS.COUPONS, savedCoupons);
};

export const findCouponByCode = (code) => {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) return null;
  return getCoupons().find((coupon) => String(coupon.code || '').toUpperCase() === normalizedCode) || null;
};

export const getCouponUsageCount = (couponCode) => {
  const targetCode = String(couponCode || '').trim().toUpperCase();
  if (!targetCode) return 0;
  return getBookings().filter(booking => (
    getBookingCouponCode(booking) === targetCode && !isCancelledStatus(booking?.status)
  )).length;
};

export const validateCoupon = (coupon, rawSubtotal) => {
  if (!coupon) return { valid: false, msg: 'Mã giảm giá không hợp lệ' };

  const today = todayInVietnam();
  if (coupon.ngay_bat_dau && today < coupon.ngay_bat_dau) {
    return { valid: false, msg: `Mã giảm giá chưa đến ngày sử dụng (${coupon.ngay_bat_dau})` };
  }
  if (coupon.ngay_ket_thuc && today > coupon.ngay_ket_thuc) {
    return { valid: false, msg: 'Mã giảm giá đã hết hạn sử dụng' };
  }

  const usageLimit = Number(coupon.gioi_han_su_dung || coupon.usageLimit || 0);
  if (usageLimit > 0 && getCouponUsageCount(coupon.code || coupon.ma) >= usageLimit) {
    return { valid: false, msg: 'Mã giảm giá đã hết lượt sử dụng' };
  }

  const minPrice = Number(coupon.minPrice ?? coupon.gia_tri_don_toi_thieu ?? 0);
  if (Number(rawSubtotal || 0) < minPrice) {
    return { valid: false, msg: `Yêu cầu đơn hàng tối thiểu từ ${minPrice.toLocaleString('vi-VN')}đ` };
  }

  return { valid: true };
};
