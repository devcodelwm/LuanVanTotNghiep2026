import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  availabilityService,
  bookingService,
  couponService,
  pricingService,
  userService
} from '../../../services';

const initialState = {
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  nationality: 'Việt Nam',
  couponCode: '',
  notes: '',
  checkIn: null,
  checkOut: null,
  calBaseDate: new Date(),
  hoverDate: null,
  cart: [],
  selectedRoomTypeId: '',
  depositPct: 30,
  depositPaid: 0,
  totals: { nights: 0, discount: 0, grandTotal: 0 }
};

const requestId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : ((random & 0x3) | 0x8);
    return value.toString(16);
  });
};

const dateString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const useOnsiteBooking = ({ activeTab, coupons, roomTypes, showToast, onCreated, onCompleted }) => {
  const [booking, setBooking] = useState(initialState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const requestIdRef = useRef(null);
  const bookingCodeRef = useRef(null);

  const handleEmailBlur = (event) => {
    const email = event.target.value.trim().toLowerCase();
    const matchedUser = userService.findUserByEmail(email);
    const profile = email ? userService.getProfile(email) : {};

    if (matchedUser) {
      const nationality = String(profile.nationality || '').trim();
      setBooking((current) => ({
        ...current,
        customerName: profile.name || matchedUser.name || current.customerName,
        customerPhone: profile.phone || matchedUser.phone || current.customerPhone,
        nationality: nationality === 'vn' ? 'Việt Nam' : (nationality === 'foreign' || nationality === 'Nước ngoài / Khác' ? '' : nationality)
      }));
    }
  };

  const calculateTotals = useCallback((cart, couponCode, depositPct) => {
    const selected = cart.filter((item) => item.selected !== false);
    const subtotal = selected.reduce((sum, item) => sum + item.thanh_tien, 0);
    const weekendSurcharge = selected.reduce((sum, item) => sum + (item.weekendSurchargeTotal || 0), 0);
    const holidaySurcharge = selected.reduce((sum, item) => sum + (item.holidaySurchargeTotal || 0), 0);
    const baseSum = selected.reduce((sum, item) => sum + item.thanh_tien - (item.weekendSurchargeTotal || 0) - (item.holidaySurchargeTotal || 0), 0);
    let discount = 0;

    if (couponCode && subtotal > 0) {
      const coupon = coupons.find((item) => item.code === couponCode);
      if (coupon) {
        const validation = couponService.validateCoupon(coupon, subtotal);
        if (validation.valid) {
          discount = coupon.type === 'tien_mat'
            ? Number(coupon.discount || 0)
            : Math.round(subtotal * (coupon.discount / 100));
          discount = coupon.maxDiscount ? Math.min(discount, coupon.maxDiscount) : discount;
        } else {
          showToast(`Mã giảm giá không hợp lệ: ${validation.msg}`, 'error');
        }
      }
    }

    const taxableSubtotal = Math.max(0, subtotal - discount);
    const vatRate = 0.08;
    const vatAmount = Math.round(taxableSubtotal * vatRate);
    const grandTotal = taxableSubtotal + vatAmount;
    let nights = 0;
    if (booking.checkIn && booking.checkOut) {
      nights = Math.round((new Date(booking.checkOut).setHours(0, 0, 0, 0) - new Date(booking.checkIn).setHours(0, 0, 0, 0)) / 86400000);
    }

    return {
      nights,
      subtotal,
      discount,
      vatRate,
      vatAmount,
      taxableSubtotal,
      grandTotal,
      depositPaid: Math.round(grandTotal * ((depositPct || 0) / 100)),
      baseSum,
      weekendSurcharge,
      holidaySurcharge
    };
  }, [booking.checkIn, booking.checkOut, coupons, showToast]);

  useEffect(() => {
    if (activeTab !== 'onsite_booking') return;
    const totals = calculateTotals(booking.cart, booking.couponCode, booking.depositPct);
    setBooking((current) => ({ ...current, totals, depositPaid: totals.depositPaid }));
  }, [activeTab, booking.cart, booking.checkIn, booking.checkOut, booking.couponCode, booking.depositPct, calculateTotals]);

  useEffect(() => {
    if (!booking.couponCode) return;

    const coupon = coupons.find((item) => item.code === booking.couponCode);
    const validation = couponService.validateCoupon(coupon, booking.totals?.subtotal || 0);
    if (!validation.valid) {
      setBooking((current) => ({ ...current, couponCode: '' }));
    }
  }, [booking.couponCode, booking.totals?.subtotal, coupons]);

  const availableRooms = useMemo(() => {
    if (!booking.checkIn || !booking.checkOut) return [];
    const checkIn = dateString(booking.checkIn);
    const checkOut = dateString(booking.checkOut);
    const selectedIds = new Set(booking.cart.map((item) => String(item.can_homestay_id)));
    const types = booking.selectedRoomTypeId
      ? roomTypes.filter((type) => String(type.id) === String(booking.selectedRoomTypeId))
      : roomTypes;

    return types.flatMap((type) => {
      if (type.trang_thai === 'ngung_kinh_doanh') return [];
      return availabilityService.getAvailableRooms(type.id, checkIn, checkOut).map((room) => ({
        type,
        can: room,
        priceObj: pricingService.calculateBookingPrice(type.id, checkIn, checkOut, 1),
        isInCart: selectedIds.has(String(room.id))
      }));
    }).filter((item) => item.priceObj);
  }, [booking.cart, booking.checkIn, booking.checkOut, booking.selectedRoomTypeId, roomTypes]);

  const addRoom = (type, room, price) => {
    const nights = Math.max(1, Number(price?.nights) || 1);
    const baseTotal = Number(price?.baseTotal) || 0;
    const grandTotal = Number(price?.grandTotal) || 0;
    const weekendSurchargeTotal = Number(price?.weekendSurchargeTotal) || 0;
    const holidaySurchargeTotal = Number(price?.holidaySurchargeTotal) || 0;

    if (booking.cart.some((item) => String(item.can_homestay_id) === String(room.id))) {
      showToast('Căn này đã có trong lịch', 'error');
      return;
    }

    setBooking((current) => {
      if (current.cart.some((item) => String(item.can_homestay_id) === String(room.id))) {
        return current;
      }

      const nextCart = [...current.cart, {
        loai_homestay_id: type.id,
        ten_loai: type.name || type.ten_loai || '',
        can_homestay_id: room.id,
        ten_can: room.ten_can,
        so_dem: nights,
        don_gia: Math.round(baseTotal / nights),
        gia_goc_mot_dem: Number(type.price || type.gia_goc) || 0,
        thanh_tien: grandTotal,
        weekendSurchargeTotal,
        holidaySurchargeTotal,
        phu_thu_cuoi_tuan: weekendSurchargeTotal,
        phu_thu_ngay_le: holidaySurchargeTotal,
        selected: true
      }];

      return { ...current, cart: nextCart };
    });
    showToast(`Đã thêm căn ${room.ten_can} vào lịch`, 'success');
  };

  const save = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    if (!/^0\d{9}$/.test(String(booking.customerPhone || '').trim())) {
      showToast('Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0!', 'error');
      return;
    }

    const selected = booking.cart.filter((item) => item.selected !== false);
    if (!booking.checkIn || !booking.checkOut || booking.totals.nights <= 0) {
      showToast('Ngày trả phòng phải sau ngày nhận phòng!', 'error');
      return;
    }
    if (selected.length === 0) {
        showToast('Vui lòng tick ít nhất một căn homestay trong lịch để thanh toán.', 'error');
      return;
    }

    const checkIn = dateString(booking.checkIn);
    const checkOut = dateString(booking.checkOut);
    const unavailable = selected.find((item) => !availabilityService
      .getAvailableRooms(item.loai_homestay_id, checkIn, checkOut)
      .some((room) => String(room.id) === String(item.can_homestay_id)));
    if (unavailable) {
      showToast(`Căn ${unavailable.ten_can} không còn trống trong khoảng ngày này!`, 'error');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    requestIdRef.current ||= requestId();
    bookingCodeRef.current ||= `HM-${Math.floor(10000 + Math.random() * 90000)}`;
    const first = selected[0];
    const firstType = roomTypes.find((type) => String(type.id) === String(first.loai_homestay_id)) || {};
    const email = booking.customerEmail.trim().toLowerCase();

    const payload = {
      code: bookingCodeRef.current,
      requestId: requestIdRef.current,
      roomId: first.loai_homestay_id,
      roomName: selected.length === 1 ? first.ten_loai : `${selected.length} căn homestay`,
      roomImage: firstType.image,
      customerName: booking.customerName.trim(),
      customerPhone: booking.customerPhone.trim(),
      customerEmail: email,
      nationality: booking.nationality.trim(),
      notes: booking.notes.trim(),
      checkIn,
      checkOut,
      guests: firstType.maxGuests || 1,
      nights: booking.totals.nights,
      subtotal: booking.totals.subtotal,
      weekendSurcharge: booking.totals.weekendSurcharge,
      holidaySurcharge: booking.totals.holidaySurcharge,
      couponDiscount: booking.totals.discount,
      vatAmount: booking.totals.vatAmount,
      depositPaid: booking.depositPaid,
      depositPct: booking.depositPct,
      totalPrice: booking.totals.grandTotal,
      status: 'Đã xác nhận',
      is_onsite: true,
      couponCode: booking.couponCode || null,
      createdAt: new Date().toISOString(),
      chi_tiet_don_dat: selected.map((item) => ({ ...item }))
    };

    try {
      const saved = await bookingService.createBooking(payload, email);
      onCreated(saved);
      requestIdRef.current = null;
      bookingCodeRef.current = null;
      setBooking((current) => ({ ...current, customerName: '', customerPhone: '', customerEmail: '', notes: '', cart: [], checkIn: null, checkOut: null }));
      showToast('Tạo đơn đặt homestay thành công!', 'success');
      onCompleted();
    } catch (error) {
      const unavailableId = error?.response?.errors?.unavailableUnitId?.[0];
      const item = selected.find((selectedItem) => String(selectedItem.can_homestay_id) === String(unavailableId));
      showToast(unavailableId ? `Căn ${item?.ten_can || unavailableId} vừa được khách khác giữ hoặc đặt.` : 'Không thể tạo đơn hoặc gửi thông tin xuống hệ thống!', 'error');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return { booking, setBooking, isSubmitting, availableRooms, handleEmailBlur, addRoom, save };
};

export default useOnsiteBooking;
