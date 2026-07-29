import { getAllCans } from './homestayCan.js';
import { getLoaiHomestays } from './homestayType.js';
import { getMaintenances } from './maintenance.js';
import { getBookings } from './booking.js';
import { apiDelete, apiPost } from './apiClient.js';
import { getCartRoomId } from '../utils/cart.js';
import { parseVietnamDate } from '../utils/date.js';

export const createHoldToken = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : ((random & 0x3) | 0x8);
    return value.toString(16);
  });
};

export const checkRoomAvailability = async ({ unitIds, checkIn, checkOut, holdToken }) => {
  const response = await apiPost('/availability', {
    unitIds: (unitIds || []).map(Number),
    checkIn,
    checkOut,
    ...(holdToken ? { holdToken } : {})
  });
  return response.data || {};
};

const conflictReason = {
  booked: 'đã có đơn',
  maintenance: 'đang bảo trì',
  held: 'đang được khách khác giữ'
};

const formatDateOnly = (value) => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value || '');
};

export const getRoomConflictMessage = async ({ items = [], checkIn, checkOut, error }) => {
  const unitIds = items.map((item) => Number(getCartRoomId(item))).filter(Number.isInteger);
  let statuses = {};

  try {
    statuses = await checkRoomAvailability({ unitIds, checkIn, checkOut });
  } catch {
    const unavailableUnitId = error?.response?.errors?.unavailableUnitId?.[0];
    const availabilityStatus = error?.response?.errors?.availabilityStatus?.[0];
    if (unavailableUnitId && availabilityStatus) {
      statuses[String(unavailableUnitId)] = { status: availabilityStatus };
    }
  }

  const conflicts = items.flatMap((item) => {
    const unitId = String(getCartRoomId(item));
    const status = statuses[unitId]?.status;
    if (!conflictReason[status]) return [];
    const unitCode = item.ten_can || item.name || `#${unitId}`;
    const dateRange = checkIn && checkOut
      ? ` trong ngày ${formatDateOnly(checkIn)} - ${formatDateOnly(checkOut)}`
      : '';
    return [`Căn ${unitCode} ${conflictReason[status]}${dateRange}`];
  });

  if (conflicts.length === 0) {
    if (error?.code === 'INVALID_ROOM_ID') return error.message;
    if (error?.status === 429) return 'Bạn thao tác quá nhanh. Vui lòng chờ một phút rồi thử lại.';
    if (!error?.status) return 'Không thể kết nối máy chủ để giữ căn. Vui lòng kiểm tra kết nối và thử lại.';

    const validationMessage = Object.values(error?.response?.errors || {})
      .flat()
      .find(Boolean);
    if (validationMessage) return `Không thể giữ căn: ${validationMessage}`;

    return error?.response?.message || error?.message || 'Không thể giữ các căn đã chọn. Vui lòng thử lại.';
  }

  return `${conflicts.join('. ')}.`;
};

export const getRoomAvailabilityCalendar = async ({ unitId, from, to, holdToken }) => {
  const response = await apiPost('/availability/calendar', {
    unitId: Number(unitId),
    from,
    to,
    ...(holdToken ? { holdToken } : {})
  });
  return response.data || { booked: [], maintenance: [], held: [] };
};

export const createRoomHold = async ({ unitIds, checkIn, checkOut, holdToken = createHoldToken() }) => {
  const normalizedUnitIds = (unitIds || []).map(Number);
  if (
    normalizedUnitIds.length === 0
    || normalizedUnitIds.some((id) => !Number.isInteger(id) || id <= 0)
    || new Set(normalizedUnitIds).size !== normalizedUnitIds.length
  ) {
    const error = new Error('Lịch có tên căn không hợp lệ hoặc bị trùng. Vui lòng xóa căn đó và thêm lại.');
    error.code = 'INVALID_ROOM_ID';
    throw error;
  }

  const response = await apiPost('/room-holds', {
    unitIds: normalizedUnitIds,
    checkIn,
    checkOut,
    holdToken
  });
  return response.data;
};

export const releaseRoomHold = async (holdToken) => {
  if (!holdToken) return true;
  await apiDelete('/room-holds', { holdToken });
  return true;
};

// --- Helpers ---
const parseLocal = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const text = String(value).trim();
  if (!text) return null;

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const date = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 0, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return parseVietnamDate(text);
};

export const isUnavailableBookingStatus = (status) => {
  const text = String(status || '').toLowerCase();
  return text.includes('hủy')
    || text.includes('huy')
    || text.includes('da_huy')
    || text.includes('cancel')
    || text.includes('thanh_toan_that_bai')
    || text.includes('thanh toán thất bại')
    || text.includes('thanh toan that bai')
    || text.includes('payment_failed')
    || text.includes('giao_dich_that_bai')
    || text.includes('giao dịch thất bại')
    || text.includes('giao dich that bai');
};

// --- Availability checks ---
export const getAvailableCans = (loaiHomestayId, checkInDate, checkOutDate) => {
  if (!checkInDate || !checkOutDate) {
    return getAllCans().filter(c => String(c.loai_homestay_id) === String(loaiHomestayId) && c.trang_thai === 'hoat_dong');
  }

  const start = parseLocal(checkInDate);
  const end = parseLocal(checkOutDate);
  if (!start || !end) {
    return getAllCans().filter(c => String(c.loai_homestay_id) === String(loaiHomestayId) && c.trang_thai === 'hoat_dong');
  }
  start.setHours(0,0,0,0);
  end.setHours(0,0,0,0);
  const startMs = start.getTime();
  const endMs = end.getTime();

  const physicalRooms = getAllCans().filter(c => String(c.loai_homestay_id) === String(loaiHomestayId) && c.trang_thai === 'hoat_dong');

  const maintenances = getMaintenances().filter(m => m.trang_thai === 'dang_len_lich' || m.trang_thai === 'dang_bao_tri');

  const activeRooms = physicalRooms.filter(room => {
    const hasMaintenanceOverlap = maintenances.some(m => {
      if (String(m.can_homestay_id) !== String(room.id)) return false;
      const mStart = parseLocal(m.ngay_bat_dau);
      const mEnd = parseLocal(m.ngay_ket_thuc);
      if (!mStart || !mEnd) return false;
      mStart.setHours(0,0,0,0);
      mEnd.setHours(0,0,0,0);
      return (startMs < mEnd.getTime() && endMs > mStart.getTime());
    });
    return !hasMaintenanceOverlap;
  });

  const bookings = getBookings().filter(b => {
    if (isUnavailableBookingStatus(b.status)) return false;
    const bStart = parseLocal(b.checkIn || b.checkin);
    const bEnd = parseLocal(b.checkOut || b.checkout);
    if (!bStart || !bEnd) return false;
    bStart.setHours(0,0,0,0);
    bEnd.setHours(0,0,0,0);
    return (startMs < bEnd.getTime() && endMs > bStart.getTime());
  });

  const bookedRoomIds = new Set();
  bookings.forEach(b => {
    if (b.chi_tiet_don_dat && Array.isArray(b.chi_tiet_don_dat)) {
      b.chi_tiet_don_dat.forEach(ct => {
        bookedRoomIds.add(String(ct.can_homestay_id));
      });
    }
  });

  return activeRooms.filter(room => !bookedRoomIds.has(String(room.id)));
};

export const getAvailableRooms = getAvailableCans;

export const isRoomAvailable = (loaiHomestayId, checkInDate, checkOutDate) => {
  return getAvailableCans(loaiHomestayId, checkInDate, checkOutDate).length > 0;
};

export const getAllAvailableCans = (checkInDate, checkOutDate) => {
  if (!checkInDate || !checkOutDate) {
    return getAllCans().filter(c => c.trang_thai === 'hoat_dong');
  }

  const start = parseLocal(checkInDate);
  const end = parseLocal(checkOutDate);
  if (!start || !end) {
    return getAllCans().filter(c => c.trang_thai === 'hoat_dong');
  }
  start.setHours(0,0,0,0);
  end.setHours(0,0,0,0);
  const startMs = start.getTime();
  const endMs = end.getTime();

  const physicalRooms = getAllCans().filter(c => c.trang_thai === 'hoat_dong');

  const maintenances = getMaintenances().filter(m => m.trang_thai === 'dang_len_lich' || m.trang_thai === 'dang_bao_tri');

  const activeRooms = physicalRooms.filter(room => {
    const hasMaintenanceOverlap = maintenances.some(m => {
      if (String(m.can_homestay_id) !== String(room.id)) return false;
      const mStart = parseLocal(m.ngay_bat_dau);
      const mEnd = parseLocal(m.ngay_ket_thuc);
      if (!mStart || !mEnd) return false;
      mStart.setHours(0,0,0,0);
      mEnd.setHours(0,0,0,0);
      return (startMs < mEnd.getTime() && endMs > mStart.getTime());
    });
    return !hasMaintenanceOverlap;
  });

  const bookings = getBookings().filter(b => {
    if (isUnavailableBookingStatus(b.status)) return false;
    const bStart = parseLocal(b.checkIn || b.checkin);
    const bEnd = parseLocal(b.checkOut || b.checkout);
    if (!bStart || !bEnd) return false;
    bStart.setHours(0,0,0,0);
    bEnd.setHours(0,0,0,0);
    return (startMs < bEnd.getTime() && endMs > bStart.getTime());
  });

  const bookedRoomIds = new Set();
  bookings.forEach(b => {
    if (b.chi_tiet_don_dat && Array.isArray(b.chi_tiet_don_dat)) {
      b.chi_tiet_don_dat.forEach(ct => {
        bookedRoomIds.add(String(ct.can_homestay_id));
      });
    }
  });

  return activeRooms.filter(room => !bookedRoomIds.has(String(room.id)));
};

// --- Listing builders ---
export const buildListingFromCan = (can, loai) => {
  if (!can || !loai) return null;

  const normalizeImageUrl = (value) => {
    const url = typeof value === 'string' ? value.trim() : '';
    return /^(data:|blob:)/i.test(url) ? '' : url;
  };
  const imageCandidates = [
    can.image,
    can.hinh_anh
  ].map(normalizeImageUrl).filter(Boolean);

  const listFrom = (value) => Array.isArray(value)
    ? value.map(normalizeImageUrl).filter(Boolean)
    : [];
  const imageList = [
    ...listFrom(can.images),
    ...listFrom(can.extraImages),
    ...imageCandidates
  ];
  const uniqueImages = [...new Set(imageList)];
  const primaryImage = uniqueImages[0] || '';

  return {
    ...loai,
    ...can,
    id: can.id,
    canId: can.id,
    ten_can: can.ten_can,
    loai_id: loai.id,
    loai_homestay_id: can.loai_homestay_id,
    name: `${loai.ten_loai || loai.name || 'Homestay'} - ${can.ten_can}`,
    image: primaryImage,
    images: uniqueImages,
    extraImages: uniqueImages.slice(1),
    price: loai.price ?? loai.gia_co_ban ?? can.price ?? 0,
    maxGuests: loai.maxGuests ?? loai.suc_chua ?? can.maxGuests ?? 0,
    description: loai.description ?? loai.mo_ta ?? ''
  };
};

export const getListingByCanId = (canId) => {
  if (!canId) return null;
  const can = getAllCans().find(item => String(item.id) === String(canId));
  if (!can) return null;
  const loai = getLoaiHomestays().find(item => String(item.id) === String(can.loai_homestay_id));
  return buildListingFromCan(can, loai);
};
