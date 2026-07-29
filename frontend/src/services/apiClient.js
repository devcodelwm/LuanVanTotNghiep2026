import { STORAGE_KEYS } from '../constants/storage.js';
import { writeStoreJson } from './apiStore.js';

const runtimeHostname = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
const runtimeProtocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';
const defaultApiBaseUrl = `${runtimeProtocol}//${runtimeHostname}:8000/api/v1`;

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl
).replace(/\/$/, '');

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

const toVietnamDateOnly = (value) => {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = Object.fromEntries(dateFormatter.formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const getCookie = (name) => {
  if (typeof document === 'undefined') return '';
  const prefix = `${name}=`;
  return document.cookie
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(prefix))
    ?.slice(prefix.length) || '';
};

export const setAuthTokenCookie = (token) => {
  if (typeof document === 'undefined') return;
  if (!token) {
    document.cookie = 'homer_auth=; Max-Age=0; path=/; SameSite=Lax';
    return;
  }
  document.cookie = `homer_auth=${encodeURIComponent(token)}; Max-Age=${60 * 60 * 24 * 7}; path=/; SameSite=Lax`;
};

const authHeaders = () => {
  const token = getCookie('homer_auth');
  return token ? { 'X-Homer-Auth': decodeURIComponent(token) } : {};
};

export const apiGet = async (path) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...authHeaders()
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.message || `API ${path} failed with ${response.status}`);
    error.status = response.status;
    error.response = payload;
    throw error;
  }

  return response.json();
};

const apiRequest = async (path, options = {}) => {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...authHeaders(),
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(payload?.message || `API ${path} failed with ${response.status}`);
    error.status = response.status;
    error.response = payload;
    throw error;
  }

  return response.json();
};

export const apiPost = (path, body) => apiRequest(path, {
  method: 'POST',
  body: JSON.stringify(body)
});

export const apiPostForm = (path, formData) => apiRequest(path, {
  method: 'POST',
  body: formData
});

export const apiPut = (path, body) => apiRequest(path, {
  method: 'PUT',
  body: JSON.stringify(body)
});

export const apiDelete = (path, body) => apiRequest(path, {
  method: 'DELETE',
  ...(body === undefined ? {} : { body: JSON.stringify(body) })
});

const normalizeCoupon = (coupon) => ({
  ...coupon,
  code: coupon.code || coupon.ma,
  type: coupon.type || coupon.loai_giam_gia || 'phan_tram',
  discount: Number(coupon.discount ?? coupon.gia_tri_giam_gia ?? 0),
  minPrice: Number(coupon.minPrice ?? coupon.gia_tri_don_toi_thieu ?? 0),
  maxDiscount: Number(coupon.maxDiscount ?? coupon.muc_giam_toi_da ?? 0),
  ngay_bat_dau: toVietnamDateOnly(coupon.ngay_bat_dau),
  ngay_ket_thuc: toVietnamDateOnly(coupon.ngay_ket_thuc)
});

const normalizeHoliday = (holiday) => ({
  ...holiday,
  ngay_bat_dau: toVietnamDateOnly(holiday.ngay_bat_dau),
  ngay_ket_thuc: toVietnamDateOnly(holiday.ngay_ket_thuc)
});

const normalizeMaintenance = (maintenance) => ({
  ...maintenance,
  ngay_bat_dau: toVietnamDateOnly(maintenance.ngay_bat_dau),
  ngay_ket_thuc: toVietnamDateOnly(maintenance.ngay_ket_thuc)
});

const normalizeMonthlyAdjustments = (rows = []) => {
  const result = {};
  for (let month = 1; month <= 12; month += 1) {
    result[month] = 0;
  }

  rows.forEach((row) => {
    const month = Number(row.thang);
    if (month >= 1 && month <= 12) {
      result[month] = Number(row.ty_le_dieu_chinh || 0);
    }
  });

  return result;
};

const normalizeCan = (item) => ({
  ...item,
  id: item.canId ?? item.id,
  canId: item.canId ?? item.id,
  loai_homestay_id: item.loai_homestay_id ?? item.loai_id,
  image: item.image || item.images?.[0] || '',
  images: Array.isArray(item.images) ? item.images : [],
  extraImages: Array.isArray(item.extraImages) ? item.extraImages : (item.images || []).slice(1),
  trang_thai: item.trang_thai || 'hoat_dong'
});

const normalizeLoai = (item, cans = []) => ({
  ...item,
  name: item.name || item.ten_loai || '',
  description: item.description || item.mo_ta || '',
  maxGuests: Number(item.maxGuests ?? item.suc_chua ?? 0),
  price: Number(item.price ?? item.gia_goc ?? 0),
  ten_loai: item.ten_loai || item.name || '',
  mo_ta: item.mo_ta || item.description || '',
  suc_chua: Number(item.suc_chua ?? item.maxGuests ?? 0),
  gia_goc: Number(item.gia_goc ?? item.price ?? 0),
  area: item.area ?? item.dien_tich ?? null,
  bedrooms: Number(item.bedrooms ?? item.so_phong_ngu ?? 1),
  bathrooms: Number(item.bathrooms ?? item.so_phong_tam ?? 1),
  so_luong_can: Number(item.so_luong_can ?? cans.filter(can => String(can.loai_homestay_id) === String(item.id)).length),
  extraImages: Array.isArray(item.extraImages) ? item.extraImages : [],
  amenities: Array.isArray(item.amenities) ? item.amenities : [],
  trang_thai: item.trang_thai || 'hoat_dong'
});

export const syncApiCache = async () => {
  const [listingsResponse, typesResponse, metadataResponse, reviewsResponse] = await Promise.all([
    apiGet('/homestay'),
    apiGet('/loai-homestay'),
    apiGet('/metadata'),
    apiGet('/reviews')
  ]);

  const cans = Array.isArray(listingsResponse.data) ? listingsResponse.data.map(normalizeCan) : [];
  const types = Array.isArray(typesResponse.data)
    ? typesResponse.data.map(item => normalizeLoai(item, cans))
    : [];
  const metadata = metadataResponse.data || {};
  const holidays = Array.isArray(metadata.ngay_le) ? metadata.ngay_le.map(normalizeHoliday) : [];
  const maintenances = Array.isArray(metadata.bao_tri_can) ? metadata.bao_tri_can.map(normalizeMaintenance) : [];
  const coupons = Array.isArray(metadata.ma_giam_gia) ? metadata.ma_giam_gia.map(normalizeCoupon) : [];
  const monthlyAdjustments = normalizeMonthlyAdjustments(metadata.gia_theo_thang || []);
  const users = [];
  const reviews = Array.isArray(reviewsResponse.data) ? reviewsResponse.data : [];
  const bookings = [];

  writeStoreJson(STORAGE_KEYS.HOMESTAY_CANS, cans);
  writeStoreJson(STORAGE_KEYS.HOMESTAY_TYPES, types);
  writeStoreJson(STORAGE_KEYS.ROOMS_LEGACY, types);
  writeStoreJson(STORAGE_KEYS.HOLIDAYS, holidays);
  writeStoreJson(STORAGE_KEYS.MAINTENANCES, maintenances);
  writeStoreJson(STORAGE_KEYS.COUPONS, coupons);
  writeStoreJson(STORAGE_KEYS.MONTHLY_PRICE_ADJUSTMENTS, monthlyAdjustments);
  writeStoreJson(STORAGE_KEYS.REVIEWS, reviews);
  writeStoreJson('homer_api_sync', {
    baseUrl: API_BASE_URL,
    syncedAt: new Date().toISOString()
  });

  return {
    cans,
    types,
    holidays,
    maintenances,
    coupons,
    monthlyAdjustments,
    users,
    reviews,
    bookings
  };
};
