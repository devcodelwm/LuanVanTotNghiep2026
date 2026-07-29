import { STORAGE_KEYS, storageKeyFor } from '../constants/storage.js';
import { listStoreKeys, memoryStorage, readStoreJson, writeStoreJson } from './apiStore.js';

const runtimeStorage = memoryStorage;
const runtimeSessionStorage = memoryStorage;

const readArray = (key) => {
  const value = readStoreJson(key, []);
  return Array.isArray(value) ? value : [];
};

const writeArray = (key, value) => writeStoreJson(key, Array.isArray(value) ? value : []);

const readObject = (key) => {
  const value = readStoreJson(key, {});
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
};

const nextIdFor = (list) => {
  const numericIds = list.map(item => Number(item?.id)).filter(Number.isFinite);
  return numericIds.length ? Math.max(...numericIds) + 1 : 1;
};

const upsertById = (list, data) => {
  const nextData = { ...(data || {}) };
  const nextList = Array.isArray(list) ? [...list] : [];
  const index = nextList.findIndex(item => String(item?.id) === String(nextData.id));

  if (index >= 0) {
    nextList[index] = { ...nextList[index], ...nextData };
    return nextList;
  }

  if (!nextData.id) {
    nextData.id = nextIdFor(nextList);
  }
  nextList.push(nextData);
  return nextList;
};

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

const vietnamDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

const todayInVietnam = () => {
  const parts = Object.fromEntries(vietnamDateFormatter.formatToParts(new Date()).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const listFrom = (value) => Array.isArray(value) ? value.filter(Boolean) : [];
const normalizeImageUrl = (value) => {
  const url = typeof value === 'string' ? value.trim() : '';
  return /^(data:|blob:)/i.test(url) ? '' : url;
};
const imageListFrom = (value) => listFrom(value).map(normalizeImageUrl).filter(Boolean);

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

const hasDateOverlap = (aStart, aEnd, bStartValue, bEndValue) => {
  const bStart = parseDateLike(bStartValue);
  const bEnd = parseDateLike(bEndValue);
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime();
};

const HomerAPI = {
  ensureInitialized() {
    return true;
  },

  getLoaiHomestays() {
    return readArray(STORAGE_KEYS.HOMESTAY_TYPES);
  },

  saveLoaiHomestay(data) {
    const list = upsertById(this.getLoaiHomestays(), data);
    writeArray(STORAGE_KEYS.HOMESTAY_TYPES, list);
    this.syncHomerRooms();
    return list;
  },

  deleteLoaiHomestay(id) {
    const list = this.getLoaiHomestays().filter(item => String(item?.id) !== String(id));
    writeArray(STORAGE_KEYS.HOMESTAY_TYPES, list);
    writeArray(
      STORAGE_KEYS.HOMESTAY_CANS,
      this.getPhysicalRooms().filter(item => String(item?.loai_homestay_id) !== String(id))
    );
    this.syncHomerRooms();
    return list;
  },

  getPhysicalRooms() {
    return readArray(STORAGE_KEYS.HOMESTAY_CANS);
  },

  savePhysicalRoom(data) {
    const list = upsertById(this.getPhysicalRooms(), data);
    writeArray(STORAGE_KEYS.HOMESTAY_CANS, list);
    this.refreshLoaiHomestayCounts(list);
    return list;
  },

  deletePhysicalRoom(id) {
    const list = this.getPhysicalRooms().filter(item => String(item?.id) !== String(id));
    writeArray(STORAGE_KEYS.HOMESTAY_CANS, list);
    this.refreshLoaiHomestayCounts(list);
    return list;
  },

  refreshLoaiHomestayCounts(cans = this.getPhysicalRooms()) {
    const types = this.getLoaiHomestays().map(type => ({
      ...type,
      so_luong_can: cans.filter(can => String(can?.loai_homestay_id) === String(type?.id)).length
    }));
    writeArray(STORAGE_KEYS.HOMESTAY_TYPES, types);
    this.syncHomerRooms();
  },

  getHolidays() {
    return readArray(STORAGE_KEYS.HOLIDAYS);
  },

  saveHoliday(data) {
    const list = upsertById(this.getHolidays(), data);
    writeArray(STORAGE_KEYS.HOLIDAYS, list);
    return list;
  },

  deleteHoliday(id) {
    const list = this.getHolidays().filter(item => String(item?.id) !== String(id));
    writeArray(STORAGE_KEYS.HOLIDAYS, list);
    return list;
  },

  getMonthlyPriceAdjustments() {
    return readObject(STORAGE_KEYS.MONTHLY_PRICE_ADJUSTMENTS);
  },

  saveMonthlyPriceAdjustments(data) {
    const nextData = data && typeof data === 'object' ? data : {};
    writeStoreJson(STORAGE_KEYS.MONTHLY_PRICE_ADJUSTMENTS, nextData);
    return nextData;
  },

  getMonthlyAdjustedBasePrice(basePrice, dateOrMonth = new Date()) {
    const month = typeof dateOrMonth === 'number'
      ? dateOrMonth
      : (parseDateLike(dateOrMonth)?.getMonth() ?? new Date().getMonth()) + 1;
    const monthlyPercent = Number(this.getMonthlyPriceAdjustments()[month] || 0);
    return Math.round(Number(basePrice || 0) * (1 + monthlyPercent / 100));
  },

  getMaintenances() {
    return readArray(STORAGE_KEYS.MAINTENANCES);
  },

  saveMaintenance(data) {
    const list = upsertById(this.getMaintenances(), data);
    writeArray(STORAGE_KEYS.MAINTENANCES, list);
    return list;
  },

  deleteMaintenance(id) {
    const list = this.getMaintenances().filter(item => String(item?.id) !== String(id));
    writeArray(STORAGE_KEYS.MAINTENANCES, list);
    return list;
  },

  getRooms() {
    const cans = this.getPhysicalRooms();
    if (cans.length) {
      return cans
        .map(can => this.getListingByCanId(can.id))
        .filter(Boolean);
    }
    return readArray(STORAGE_KEYS.ROOMS_LEGACY);
  },

  saveRoom(roomData) {
    return this.saveLoaiHomestay(this.mapToNewLoai(roomData));
  },

  deleteRoom(id) {
    return this.deleteLoaiHomestay(id);
  },

  mapToOldRoom(type) {
    return {
      id: type.id,
      name: type.ten_loai ?? type.name ?? '',
      price: Number(type.gia_goc ?? type.price ?? 0),
      description: type.mo_ta ?? type.description ?? '',
      maxGuests: Number(type.suc_chua ?? type.maxGuests ?? 0),
      image: normalizeImageUrl(type.image),
      images: imageListFrom(type.images),
      extraImages: imageListFrom(type.extraImages),
      amenities: listFrom(type.amenities),
      area: type.area ?? null,
      bedrooms: type.bedrooms ?? null,
      bathrooms: type.bathrooms ?? null,
      gia_tri_phu_thu_cuoi_tuan: Number(type.gia_tri_phu_thu_cuoi_tuan || 0),
      gia_tri_phu_thu_ngay_le: Number(type.gia_tri_phu_thu_ngay_le || 0),
      trang_thai: type.trang_thai
    };
  },

  mapToNewLoai(room) {
    return {
      ...room,
      ten_loai: room.ten_loai ?? room.name ?? '',
      gia_goc: Number(room.gia_goc ?? room.price ?? 0),
      mo_ta: room.mo_ta ?? room.description ?? '',
      suc_chua: Number(room.suc_chua ?? room.maxGuests ?? 0),
      image: normalizeImageUrl(room.image),
      images: imageListFrom(room.images),
      extraImages: imageListFrom(room.extraImages),
      amenities: listFrom(room.amenities),
      gia_tri_phu_thu_cuoi_tuan: Number(room.gia_tri_phu_thu_cuoi_tuan || 0),
      gia_tri_phu_thu_ngay_le: Number(room.gia_tri_phu_thu_ngay_le || 0),
      trang_thai: room.trang_thai || 'hoat_dong'
    };
  },

  syncHomerRooms() {
    const oldRooms = this.getLoaiHomestays().map(type => this.mapToOldRoom(type));
    writeArray(STORAGE_KEYS.ROOMS_LEGACY, oldRooms);
  },

  buildListingFromCan(can, loai) {
    if (!can || !loai) return null;

    const imageList = [
      ...imageListFrom(can.images),
      ...imageListFrom(can.extraImages),
      can.image,
      can.hinh_anh
    ].map(normalizeImageUrl).filter(Boolean);
    const uniqueImages = [...new Set(imageList)];
    const typeName = loai.ten_loai || loai.name || '';
    const unitCode = can.ten_can || '';

    return {
      ...loai,
      ...can,
      id: can.id,
      canId: can.id,
      ten_can: unitCode,
      loai_id: loai.id,
      loai_homestay_id: can.loai_homestay_id,
      name: [typeName, unitCode].filter(Boolean).join(' - '),
      image: uniqueImages[0] || '',
      images: uniqueImages,
      extraImages: uniqueImages.slice(1),
      price: Number(loai.price ?? loai.gia_goc ?? loai.gia_co_ban ?? can.price ?? 0),
      maxGuests: Number(loai.maxGuests ?? loai.suc_chua ?? can.maxGuests ?? 0),
      description: loai.description ?? loai.mo_ta ?? ''
    };
  },

  getListingByCanId(canId) {
    if (!canId) return null;
    const can = this.getPhysicalRooms().find(item => String(item?.id) === String(canId));
    if (!can) return null;
    const loai = this.getLoaiHomestays().find(item => String(item?.id) === String(can.loai_homestay_id));
    return this.buildListingFromCan(can, loai);
  },

  getAvailableRooms(loaiHomestayId, checkInDate, checkOutDate) {
    const rooms = this.getPhysicalRooms().filter(room => (
      String(room?.loai_homestay_id) === String(loaiHomestayId)
      && (room?.trang_thai || 'hoat_dong') === 'hoat_dong'
    ));

    if (!checkInDate || !checkOutDate) return rooms;

    const start = parseDateLike(checkInDate);
    const end = parseDateLike(checkOutDate);
    if (!start || !end) return rooms;

    const unavailableIds = new Set();

    this.getMaintenances()
      .filter(item => item?.trang_thai === 'dang_len_lich' || item?.trang_thai === 'dang_bao_tri')
      .forEach(item => {
        if (hasDateOverlap(start, end, item.ngay_bat_dau, item.ngay_ket_thuc)) {
          unavailableIds.add(String(item.can_homestay_id));
        }
      });

    this.getBookings()
      .filter(booking => !isCancelledStatus(booking?.status))
      .filter(booking => hasDateOverlap(start, end, booking?.checkIn || booking?.checkin, booking?.checkOut || booking?.checkout))
      .forEach(booking => {
        listFrom(booking.chi_tiet_don_dat).forEach(detail => unavailableIds.add(String(detail.can_homestay_id)));
      });

    return rooms.filter(room => !unavailableIds.has(String(room.id)));
  },

  checkRoomAvailability(loaiHomestayId, checkInDate, checkOutDate) {
    return this.getAvailableRooms(loaiHomestayId, checkInDate, checkOutDate).length > 0;
  },

  getAllAvailableCans(checkInDate, checkOutDate) {
    return this.getPhysicalRooms()
      .filter(room => (room?.trang_thai || 'hoat_dong') === 'hoat_dong')
      .filter(room => this.getAvailableRooms(room.loai_homestay_id, checkInDate, checkOutDate).some(item => String(item.id) === String(room.id)));
  },

  calculateBookingPrice(loaiHomestayId, checkIn, checkOut, quantity = 1) {
    const loai = this.getLoaiHomestays().find(item => String(item?.id) === String(loaiHomestayId));
    const start = parseDateLike(checkIn);
    const end = parseDateLike(checkOut);
    if (!loai || !start || !end) return null;

    const nights = Math.round((end.getTime() - start.getTime()) / 86400000);
    if (nights <= 0) return null;

    const monthlyAdjustments = this.getMonthlyPriceAdjustments();
    const holidays = this.getHolidays();
    const basePrice = Number(loai.price ?? loai.gia_goc ?? 0);

    let baseTotal = 0;
    let weekendSurchargeTotal = 0;
    let holidaySurchargeTotal = 0;
    let weekendNights = 0;
    let holidayNights = 0;
    let regularNights = 0;
    const cursor = new Date(start);

    while (cursor < end) {
      const yyyy = cursor.getFullYear();
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getDate()).padStart(2, '0');
      const dateText = `${yyyy}-${mm}-${dd}`;
      const month = cursor.getMonth() + 1;
      const day = cursor.getDay();
      const monthlyPercent = Number(monthlyAdjustments[month] || 0);
      const nightlyBase = basePrice * (1 + monthlyPercent / 100);

      const isHoliday = holidays.some(holiday => {
        const repeats = holiday.lap_lai_hang_nam === 1 || holiday.lap_lai_hang_nam === true || String(holiday.lap_lai_hang_nam) === '1';
        if (repeats) {
          const startMonthDay = holiday.ngay_bat_dau.slice(5, 10);
          const endMonthDay = holiday.ngay_ket_thuc.slice(5, 10);
          const currentMonthDay = dateText.slice(5, 10);
          return startMonthDay <= endMonthDay
            ? currentMonthDay >= startMonthDay && currentMonthDay <= endMonthDay
            : currentMonthDay >= startMonthDay || currentMonthDay <= endMonthDay;
        }
        return dateText >= holiday.ngay_bat_dau && dateText <= holiday.ngay_ket_thuc;
      });

      if (isHoliday) {
        holidayNights += 1;
        const value = Number(loai.gia_tri_phu_thu_ngay_le || 0);
        holidaySurchargeTotal += nightlyBase * value / 100;
      } else if (day === 5 || day === 6) {
        weekendNights += 1;
        const value = Number(loai.gia_tri_phu_thu_cuoi_tuan || 0);
        weekendSurchargeTotal += nightlyBase * value / 100;
      } else {
        regularNights += 1;
      }

      baseTotal += nightlyBase;
      cursor.setDate(cursor.getDate() + 1);
    }

    const multiplier = Number(quantity || 1);
    baseTotal *= multiplier;
    weekendSurchargeTotal *= multiplier;
    holidaySurchargeTotal *= multiplier;
    const subtotal = baseTotal + weekendSurchargeTotal + holidaySurchargeTotal;

    return {
      baseTotal,
      weekendSurchargeTotal,
      holidaySurchargeTotal,
      subtotal,
      serviceFee: 0,
      grandTotal: subtotal,
      nights,
      holidayNights,
      weekendNights,
      regularNights,
      quantity: multiplier
    };
  },

  getBookings(email = null) {
    if (email) {
      return readArray(storageKeyFor.bookings(email));
    }

    const bookings = [];
    listStoreKeys().forEach((key) => {
      if (!key.startsWith('homer_bookings_')) return;
      const userEmail = key.replace('homer_bookings_', '');
      readArray(key).forEach((booking, index) => {
        bookings.push({ ...booking, userEmail, userBookingIndex: index });
      });
    });
    return bookings;
  },

  createBooking(bookingData, email) {
    if (!email) return [];
    const bookings = [bookingData, ...this.getBookings(email)].filter(Boolean);
    writeArray(storageKeyFor.bookings(email), bookings);
    return bookings;
  },

  getUsers() {
    return readArray(STORAGE_KEYS.USERS);
  },

  updateUserProfile(email, updatedData) {
    if (!email) return {};
    const profileKey = storageKeyFor.profile(email);
    const currentProfile = readObject(profileKey);
    const nextProfile = { ...currentProfile, ...(updatedData || {}) };
    writeStoreJson(profileKey, nextProfile);

    if (updatedData?.name) {
      const users = this.getUsers();
      const index = users.findIndex(user => String(user?.email || '').toLowerCase() === String(email).toLowerCase());
      if (index >= 0) {
        users[index] = { ...users[index], name: updatedData.name };
        writeArray(STORAGE_KEYS.USERS, users);
      }
    }

    return nextProfile;
  },

  getCouponUsageCount(couponCode) {
    const targetCode = String(couponCode || '').trim().toUpperCase();
    if (!targetCode) return 0;
    return this.getBookings().filter(booking => (
      getBookingCouponCode(booking) === targetCode && !isCancelledStatus(booking?.status)
    )).length;
  },

  validateCoupon(coupon, rawSubtotal) {
    if (!coupon) return { valid: false, msg: 'Mã giảm giá không hợp lệ' };

    const today = todayInVietnam();
    if (coupon.ngay_bat_dau && today < coupon.ngay_bat_dau) {
      return { valid: false, msg: `Mã giảm giá chưa đến ngày sử dụng (${coupon.ngay_bat_dau})` };
    }
    if (coupon.ngay_ket_thuc && today > coupon.ngay_ket_thuc) {
      return { valid: false, msg: 'Mã giảm giá đã hết hạn sử dụng' };
    }

    const usageLimit = Number(coupon.gioi_han_su_dung || coupon.usageLimit || 0);
    if (usageLimit > 0 && this.getCouponUsageCount(coupon.code || coupon.ma) >= usageLimit) {
      return { valid: false, msg: 'Mã giảm giá đã hết lượt sử dụng' };
    }

    const minPrice = Number(coupon.minPrice ?? coupon.gia_tri_don_toi_thieu ?? 0);
    if (Number(rawSubtotal || 0) < minPrice) {
      return { valid: false, msg: `Yêu cầu đơn hàng tối thiểu từ ${minPrice.toLocaleString('vi-VN')}đ` };
    }

    return { valid: true };
  },

  getCartEmail(email = null) {
    const activeEmail = String(
      email
      || runtimeStorage.getItem(STORAGE_KEYS.USER_EMAIL)
      || runtimeSessionStorage.getItem(STORAGE_KEYS.USER_EMAIL)
      || ''
    ).trim();

    return activeEmail || STORAGE_KEYS.GUEST_CART_OWNER;
  },

  getCart(email = null) {
    const cartEmail = this.getCartEmail(email);
    return cartEmail ? readArray(storageKeyFor.cart(cartEmail)) : [];
  },

  addToCart(item, email = null, bypassDateCheck = false) {
    const cartEmail = this.getCartEmail(email);
    const cart = this.getCart(cartEmail);
    const nextItem = { ...(item || {}) };

    if (!bypassDateCheck && cart.length > 0) {
      const first = cart[0];
      const sameDates = String(first.checkIn) === String(nextItem.checkIn) && String(first.checkOut) === String(nextItem.checkOut);
      if (!sameDates) {
        const availableRooms = this.getAvailableRooms(nextItem.loai_id, first.checkIn, first.checkOut);
        const isAvailable = availableRooms.some(room => String(room.id) === String(nextItem.canId));

        if (!isAvailable) {
          throw new Error(`Căn ${nextItem.ten_can || 'này'} không còn trống trong khoảng ngày hiện hành của lịch!`);
        }

        nextItem.checkIn = first.checkIn;
        nextItem.checkOut = first.checkOut;
      }
    }

    const nextStart = parseDateLike(nextItem.checkIn);
    const nextEnd = parseDateLike(nextItem.checkOut);
    const hasOverlap = cart.some(cartItem => (
      String(cartItem.canId) === String(nextItem.canId)
      && hasDateOverlap(nextStart, nextEnd, cartItem.checkIn, cartItem.checkOut)
    ));

    if (hasOverlap) {
          throw new Error('Căn homestay này đã có trong lịch với khoảng ngày bị trùng!');
    }

    const nextCart = [
      ...cart,
      {
        id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
        ...nextItem
      }
    ];
    writeArray(storageKeyFor.cart(cartEmail), nextCart);
    return nextCart;
  },

  removeFromCart(cartItemId, email = null) {
    const cartEmail = this.getCartEmail(email);
    if (!cartEmail) return [];
    const nextCart = this.getCart(cartEmail).filter(item => String(item.id) !== String(cartItemId));
    writeArray(storageKeyFor.cart(cartEmail), nextCart);
    return nextCart;
  },

  clearCart(email = null) {
    const cartEmail = this.getCartEmail(email);
    if (!cartEmail) return [];
    writeArray(storageKeyFor.cart(cartEmail), []);
    return [];
  }
};

export default HomerAPI;

export const ensureInitialized = (...args) => HomerAPI.ensureInitialized(...args);
export const getLoaiHomestays = (...args) => HomerAPI.getLoaiHomestays(...args);
export const saveLoaiHomestay = (...args) => HomerAPI.saveLoaiHomestay(...args);
export const deleteLoaiHomestay = (...args) => HomerAPI.deleteLoaiHomestay(...args);
export const getPhysicalRooms = (...args) => HomerAPI.getPhysicalRooms(...args);
export const savePhysicalRoom = (...args) => HomerAPI.savePhysicalRoom(...args);
export const deletePhysicalRoom = (...args) => HomerAPI.deletePhysicalRoom(...args);
export const refreshLoaiHomestayCounts = (...args) => HomerAPI.refreshLoaiHomestayCounts(...args);
export const getHolidays = (...args) => HomerAPI.getHolidays(...args);
export const saveHoliday = (...args) => HomerAPI.saveHoliday(...args);
export const deleteHoliday = (...args) => HomerAPI.deleteHoliday(...args);
export const getMonthlyPriceAdjustments = (...args) => HomerAPI.getMonthlyPriceAdjustments(...args);
export const saveMonthlyPriceAdjustments = (...args) => HomerAPI.saveMonthlyPriceAdjustments(...args);
export const getMonthlyAdjustedBasePrice = (...args) => HomerAPI.getMonthlyAdjustedBasePrice(...args);
export const getMaintenances = (...args) => HomerAPI.getMaintenances(...args);
export const saveMaintenance = (...args) => HomerAPI.saveMaintenance(...args);
export const deleteMaintenance = (...args) => HomerAPI.deleteMaintenance(...args);
export const getRooms = (...args) => HomerAPI.getRooms(...args);
export const saveRoom = (...args) => HomerAPI.saveRoom(...args);
export const deleteRoom = (...args) => HomerAPI.deleteRoom(...args);
export const getAvailableRooms = (...args) => HomerAPI.getAvailableRooms(...args);
export const checkRoomAvailability = (...args) => HomerAPI.checkRoomAvailability(...args);
export const getAllAvailableCans = (...args) => HomerAPI.getAllAvailableCans(...args);
export const calculateBookingPrice = (...args) => HomerAPI.calculateBookingPrice(...args);
export const getBookings = (...args) => HomerAPI.getBookings(...args);
export const createBooking = (...args) => HomerAPI.createBooking(...args);
export const getUsers = (...args) => HomerAPI.getUsers(...args);
export const updateUserProfile = (...args) => HomerAPI.updateUserProfile(...args);
export const getCouponUsageCount = (...args) => HomerAPI.getCouponUsageCount(...args);
export const validateCoupon = (...args) => HomerAPI.validateCoupon(...args);
export const getCartEmail = (...args) => HomerAPI.getCartEmail(...args);
export const getCart = (...args) => HomerAPI.getCart(...args);
export const addToCart = (...args) => HomerAPI.addToCart(...args);
export const removeFromCart = (...args) => HomerAPI.removeFromCart(...args);
export const clearCart = (...args) => HomerAPI.clearCart(...args);
