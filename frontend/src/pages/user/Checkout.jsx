import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useCart } from '../../contexts/useCart';
import { useNotification } from '../../contexts/useNotification';
import { availabilityService, bookingService, cartService, couponService, paymentService, pricingService, userService } from '../../services';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import {
  CheckoutCustomerStep,
  CheckoutPaymentStep,
  CheckoutPromoStep,
  CheckoutRoomStep,
  CheckoutStepper,
  CheckoutSuccessStep
} from '../../components/booking';
import { formatDateVi as formatDate, toIsoDateString } from '../../utils/date';
import { isValidEmail } from '../../utils/validation';
import { getCartRoomId } from '../../utils/cart';

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const { userEmail, userName } = useAuth();
  const { removeFromCart } = useCart();
  const { showToast } = useNotification();

  // Extract from location.state
  const {
    isCartCheckoutMode,
    room,
    cartCheckoutItems,
    checkIn: calCheckInStr,
    checkOut: calCheckOutStr,
    guestCount,
    bookingQuantity = 1,
    holdToken,
    holdExpiresAt
  } = location.state || {};

  const calCheckIn = useMemo(() => calCheckInStr ? new Date(calCheckInStr) : null, [calCheckInStr]);
  const calCheckOut = useMemo(() => calCheckOutStr ? new Date(calCheckOutStr) : null, [calCheckOutStr]);

  // --- Booking Modal State ---
  const [bookingStep, setBookingStep] = useState(1); // 1 | 2 | 3 | 4 | 'success'
  const [holdNow, setHoldNow] = useState(Date.now());
  const [bookingType, setBookingType] = useState('self'); // 'self' | 'other'

  // Personal Info Form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [nationality, setNationality] = useState('Việt Nam');
  const [arrivalTime] = useState('Nhận sau 14:00 • Trả trước 12:00');
  const [specialNotes, setSpecialNotes] = useState('');

  // Step 3 Form (Discount & Deposit)
  const [promoCode, setPromoCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [promoError, setPromoError] = useState('');
  
  const [depositPct, setDepositPct] = useState(30);
  const [depositCash, setDepositCash] = useState('');
  const [depositError, setDepositError] = useState('');

  // Step 4 Form (Payment Method)
  const [paymentMethod, setPaymentMethod] = useState('bank');

  // Success Booking Details
  const [generatedBooking, setGeneratedBooking] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSetBookingType = useCallback((type) => {
    setBookingType(type);
    if (type === 'self') {
      if (userEmail) {
        const profile = userService.getProfile(userEmail);
        setCustomerName(profile.name || userName || 'Người dùng');
        setCustomerPhone(profile.phone || '');
        setCustomerEmail(userEmail);
      } else {
        setCustomerName('');
        setCustomerPhone('');
        setCustomerEmail('');
      }
    } else {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
    }
  }, [userEmail, userName]);

  useEffect(() => {
    // Redirect if missing state
    if (!calCheckInStr || !calCheckOutStr || (!room && !isCartCheckoutMode)) {
      navigate('/');
      return;
    }

    // Initialize personal info
    handleSetBookingType('self');
  }, [calCheckInStr, calCheckOutStr, room, isCartCheckoutMode, navigate, handleSetBookingType]);

  useEffect(() => {
    if (!holdExpiresAt || bookingStep === 'success') return undefined;
    const timerId = window.setInterval(() => setHoldNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [holdExpiresAt, bookingStep]);

  const currentNights = useMemo(() => {
    if (!calCheckIn || !calCheckOut) return 0;
    return Math.round((calCheckOut.getTime() - calCheckIn.getTime()) / 86400000);
  }, [calCheckIn, calCheckOut]);

  const totalRooms = useMemo(() => {
    if (isCartCheckoutMode) return cartCheckoutItems?.length || 0;
    return Number(bookingQuantity) || 1;
  }, [isCartCheckoutMode, cartCheckoutItems, bookingQuantity]);

  const priceDetails = useMemo(() => {
    if (isCartCheckoutMode && cartCheckoutItems) {
      let baseTotal = 0;
      let weekendSurchargeTotal = 0;
      let holidaySurchargeTotal = 0;
      let grandTotal = 0;

      cartCheckoutItems.forEach(item => {
        const p = pricingService.calculateBookingPrice(item.loai_id, item.checkIn, item.checkOut, 1);
        if (p) {
          baseTotal += p.baseTotal;
          weekendSurchargeTotal += p.weekendSurchargeTotal;
          holidaySurchargeTotal += p.holidaySurchargeTotal;
          grandTotal += p.grandTotal;
        } else {
          const nights = Math.round((new Date(item.checkOut) - new Date(item.checkIn)) / 86400000);
          baseTotal += item.price * nights;
          grandTotal += item.price * nights;
        }
      });

      return { baseTotal, weekendSurchargeTotal, holidaySurchargeTotal, grandTotal };
    }

    if (!room || !calCheckIn || !calCheckOut) return null;
    return pricingService.calculateBookingPrice(room.loai_id, toIsoDateString(calCheckIn), toIsoDateString(calCheckOut), bookingQuantity);
  }, [room, calCheckIn, calCheckOut, bookingQuantity, isCartCheckoutMode, cartCheckoutItems]);

  const checkoutTotals = useMemo(() => {
    if (!priceDetails) {
      return {
        subtotal: 0,
        discount: 0,
        vatRate: 0.08,
        vatAmount: 0,
        taxableSubtotal: 0,
        grandTotal: 0,
        deposit: 0,
        remaining: 0
      };
    }
    
    let subtotal = priceDetails.grandTotal;
    let discount = 0;
    
    if (appliedCoupon) {
      const isPercent = appliedCoupon.loai_giam_gia === 'phan_tram' || (appliedCoupon.discount !== undefined && appliedCoupon.discount <= 100);
      const val = Number(appliedCoupon.gia_tri_giam_gia || appliedCoupon.discount || 0);

      if (isPercent) {
        discount = subtotal * (val / 100);
        const maxD = Number(appliedCoupon.muc_giam_gia_toi_da || appliedCoupon.maxDiscount || 0);
        if (maxD > 0 && discount > maxD) {
          discount = maxD;
        }
      } else {
        discount = val;
      }
    }
    
    const taxableSubtotal = Math.max(0, subtotal - discount);
    const vatRate = 0.08;
    const vatAmount = Math.round(taxableSubtotal * vatRate);
    const grandTotal = taxableSubtotal + vatAmount;
    const deposit = Math.round(grandTotal * depositPct / 100);
    const remaining = grandTotal - deposit;
    
    return { subtotal, discount, vatRate, vatAmount, taxableSubtotal, grandTotal, deposit, remaining };
  }, [priceDetails, appliedCoupon, depositPct]);

  // Set initial depositCash when priceDetails load
  useEffect(() => {
    if (priceDetails && bookingStep === 1) {
      setDepositCash(Math.round(checkoutTotals.grandTotal * 0.3).toLocaleString('vi-VN'));
    }
  }, [checkoutTotals.grandTotal, bookingStep, priceDetails]);

  const handleDepositPctChange = (e) => {
    const inputValue = e.target.value;
    const val = inputValue === '' ? 0 : Math.min(100, Math.max(0, parseInt(inputValue, 10) || 0));
    setDepositPct(val);
    setDepositError('');
    
    if (priceDetails) {
      const cash = Math.round(checkoutTotals.grandTotal * val / 100);
      setDepositCash(cash.toLocaleString('vi-VN'));
    }
  };

  const handleDepositPctBlur = (e) => {
    const val = Number(e.target.value);
    if (!Number.isFinite(val) || val < 30) {
      setDepositPct(30);
      if (priceDetails) {
        setDepositCash(Math.round(checkoutTotals.grandTotal * 0.3).toLocaleString('vi-VN'));
      }
      showToast('Tỷ lệ đặt cọc tối thiểu là 30%!', 'error');
    }
  };

  const handleDepositCashChange = (e) => {
    setDepositError('');
    const rawVal = e.target.value.replace(/\D/g, '');
    const cash = parseInt(rawVal) || 0;
    setDepositCash(cash > 0 ? cash.toLocaleString('vi-VN') : '');

    if (priceDetails && cash > 0) {
      const pct = Math.round((cash / checkoutTotals.grandTotal) * 100);
      setDepositPct(pct);
    }
  };

  const handleApplyPromo = (e) => {
    e.preventDefault();
    setPromoError('');
    const code = promoCode.trim().toUpperCase();
    if (!code) return;

    const matched = couponService.findCouponByCode(code);

    if (!matched) {
      setPromoError('Mã giảm giá không tồn tại trên hệ thống!');
      setAppliedCoupon(null);
      return;
    }

    const currentSubtotal = priceDetails ? priceDetails.grandTotal : 0;
    const validation = couponService.validateCoupon(matched, currentSubtotal);
    if (!validation.valid) {
      setPromoError(validation.msg);
      setAppliedCoupon(null);
      return;
    }

    setAppliedCoupon(matched);
    showToast(`Đã áp dụng mã ${matched.code} thành công!`);
  };

  const handleConfirmBooking = async () => {
    if (isSubmitting) return;

    // Basic validation
    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      alert('Vui lòng điền đầy đủ các trường thông tin Họ tên, Số điện thoại và Email khách hàng!');
      return;
    }

    if (!/^0\d{9}$/.test(customerPhone.trim())) {
      alert('Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0!');
      return;
    }

    if (!isValidEmail(customerEmail)) {
      alert('Vui lòng nhập đúng định dạng email để nhận xác nhận đặt căn!');
      return;
    }

    if (depositPct < 30 || depositPct > 100) {
      setDepositError('Tỷ lệ đặt cọc bắt buộc nằm trong khoảng từ 30% đến 100%!');
      return;
    }

    const minDepositAmt = Math.round(checkoutTotals.grandTotal * 0.3);
    const depositAmt = checkoutTotals.deposit;
    if (depositAmt < minDepositAmt) {
      setDepositError(`Số tiền cọc tối thiểu là ${minDepositAmt.toLocaleString('vi-VN')}đ (30%)!`);
      return;
    }

    const splitAmount = (total, parts, index) => {
      const safeParts = Math.max(1, Number(parts) || 1);
      const baseShare = Math.floor(total / safeParts);
      const remainder = total - baseShare * safeParts;
      return baseShare + (index < remainder ? 1 : 0);
    };

    let chiTiet = [];
    if (isCartCheckoutMode) {
      cartCheckoutItems.forEach(item => {
        const p = pricingService.calculateBookingPrice(item.loai_id, item.checkIn, item.checkOut, 1);
        const singleTotal = p ? p.grandTotal : (item.price * currentNights);
        const donGia = Math.round(singleTotal / currentNights);
        chiTiet.push({
          can_homestay_id: getCartRoomId(item),
          ten_can: item.ten_can,
          loai_homestay_id: item.loai_id,
          don_gia: donGia,
          phu_thu_cuoi_tuan: p?.weekendSurchargeTotal || 0,
          phu_thu_ngay_le: p?.holidaySurchargeTotal || 0,
          thanh_tien: singleTotal,
          so_dem: currentNights
        });
      });
    } else {
      const available = availabilityService.getAvailableRooms(room.loai_id, toIsoDateString(calCheckIn), toIsoDateString(calCheckOut));
      if (available.length < bookingQuantity) {
        alert('Rất tiếc! Một số căn vừa mới bị đặt trùng lịch. Vui lòng thử lại ngày khác.');
        return;
      }

      const selectedCan = room.canId
        ? available.find(c => String(c.id) === String(room.canId))
        : null;
      
      const chosenCans = selectedCan
        ? [selectedCan, ...available.filter(c => String(c.id) !== String(selectedCan.id))].slice(0, bookingQuantity)
        : available.slice(0, bookingQuantity);

      const totalBeforeVat = Math.round((priceDetails.baseTotal || 0) + (priceDetails.weekendSurchargeTotal || 0) + (priceDetails.holidaySurchargeTotal || 0));
      const weekendTotal = Math.round(priceDetails.weekendSurchargeTotal || 0);
      const holidayTotal = Math.round(priceDetails.holidaySurchargeTotal || 0);
      const baseTotal = Math.round(priceDetails.baseTotal || 0);

      chiTiet = chosenCans.map((c, index) => {
        const roomBase = splitAmount(baseTotal, chosenCans.length, index);
        const roomWeekend = splitAmount(weekendTotal, chosenCans.length, index);
        const roomHoliday = splitAmount(holidayTotal, chosenCans.length, index);
        const roomTotal = roomBase + roomWeekend + roomHoliday;
        const donGia = Math.round(roomTotal / currentNights);

        return {
          can_homestay_id: c.id,
          ten_can: c.ten_can,
          loai_homestay_id: room.loai_id,
          don_gia: donGia,
          phu_thu_cuoi_tuan: roomWeekend,
          phu_thu_ngay_le: roomHoliday,
          thanh_tien: roomTotal,
          so_dem: currentNights,
          subtotal: totalBeforeVat
        };
      });
    }

    const bookingCode = `HM-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentText = 'SePay QR ngân hàng';

    const newBooking = {
      code: bookingCode,
      roomId: isCartCheckoutMode ? 'cart' : room.id,
      roomName: isCartCheckoutMode ? 'Thanh toán lên lịch (Gộp)' : room.name,
      roomImage: isCartCheckoutMode ? cartCheckoutItems[0].image : room.image,
      customerName: customerName,
      customerPhone: customerPhone,
      customerEmail: customerEmail,
      bookingType: bookingType,
      checkIn: toIsoDateString(calCheckIn),
      checkOut: toIsoDateString(calCheckOut),
      nights: currentNights,
      guests: isCartCheckoutMode ? 2 * cartCheckoutItems.length : guestCount,
      paymentMethod: paymentText,
      subtotal: checkoutTotals.subtotal,
      weekendSurcharge: priceDetails?.weekendSurchargeTotal || 0,
      holidaySurcharge: priceDetails?.holidaySurchargeTotal || 0,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      couponDiscount: checkoutTotals.discount,
      vatAmount: checkoutTotals.vatAmount,
      totalPrice: checkoutTotals.grandTotal,
      depositPaid: 0,
      depositPct: depositPct,
      status: 'cho_thanh_toan',
      createdAt: new Date().toISOString(),
      arrivalTime: arrivalTime,
      nationality: nationality.trim(),
      notes: specialNotes,
      holdToken,
      chi_tiet_don_dat: chiTiet
    };

    setIsSubmitting(true);
    try {
      // Logged-in users use their account email; guests use the required
      // customer email entered in the checkout form.
      const savedBooking = await bookingService.createBooking(newBooking, userEmail || customerEmail.trim().toLowerCase());
      const checkout = await paymentService.createSePayCheckout(savedBooking.code, customerEmail.trim().toLowerCase());

      if (isCartCheckoutMode) {
        cartCheckoutItems.forEach(item => removeFromCart(item.id));
        cartService.clearCheckoutCartIds();
      }

      paymentService.submitSePayCheckout(checkout);
    } catch (error) {
      console.error('Could not create booking:', error);
      const availabilityStatus = error?.response?.errors?.availabilityStatus?.[0];
      const conflictMessage = availabilityStatus
        ? await availabilityService.getRoomConflictMessage({
            items: isCartCheckoutMode ? cartCheckoutItems : [room],
            checkIn: toIsoDateString(calCheckIn),
            checkOut: toIsoDateString(calCheckOut),
            error
          })
        : null;
      const validationMessage = error?.response?.errors
        ? Object.values(error.response.errors).flat().find(Boolean)
        : null;
      const apiMessage = validationMessage || error?.response?.message || error?.message;
      showToast(
        conflictMessage || apiMessage || 'Không thể tạo đơn đặt căn. Vui lòng kiểm tra thông tin và thử lại.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!calCheckInStr || !calCheckOutStr || (!room && !isCartCheckoutMode)) {
    return null;
  }

  const holdSecondsLeft = holdExpiresAt
    ? Math.max(0, Math.ceil((new Date(holdExpiresAt).getTime() - holdNow) / 1000))
    : 0;

  const handleCancelCheckout = async () => {
    await availabilityService.releaseRoomHold(holdToken).catch(() => {});
    navigate(-1);
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Header />
      <main className="flex-grow flex items-center justify-center py-24 px-4 bg-surface-container-lowest">
        <div className="bg-surface rounded-3xl shadow-lg border border-outline-variant/30 w-full max-w-2xl p-6 md:p-8 animate-fadeUp">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-on-surface">
              {bookingStep === 'success' ? 'Đặt căn thành công' : 'Thanh toán & Đặt căn'}
            </h2>
          </div>

          <div className="mb-8">
            <CheckoutStepper currentStep={bookingStep} />
          </div>

          {bookingStep !== 'success' && holdToken && (
            <div className={`mb-5 flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold ${holdSecondsLeft > 0 ? 'border-primary/25 bg-primary/5 text-primary' : 'border-error/30 bg-error-container text-error'}`}>
              <span>{holdSecondsLeft > 0 ? 'Các căn đang được giữ cho bạn' : 'Thời gian giữ căn đã hết'}</span>
              <span className="font-black tabular-nums">{Math.floor(holdSecondsLeft / 60)}:{String(holdSecondsLeft % 60).padStart(2, '0')}</span>
            </div>
          )}

          {bookingStep === 1 && (
            <CheckoutRoomStep
              isCartCheckoutMode={isCartCheckoutMode}
              cartCheckoutItems={cartCheckoutItems || []}
              room={room}
              totalRooms={totalRooms}
              calCheckIn={calCheckIn}
              calCheckOut={calCheckOut}
              currentNights={currentNights}
              formatDate={formatDate}
              onCancel={handleCancelCheckout}
              onNext={() => setBookingStep(2)}
            />
          )}

          {bookingStep === 2 && (
            <CheckoutCustomerStep
              bookingType={bookingType}
              onBookingTypeChange={handleSetBookingType}
              customerName={customerName}
              customerPhone={customerPhone}
              customerEmail={customerEmail}
              nationality={nationality}
              specialNotes={specialNotes}
              onCustomerNameChange={setCustomerName}
              onCustomerPhoneChange={setCustomerPhone}
              onCustomerEmailChange={setCustomerEmail}
              onNationalityChange={setNationality}
              onSpecialNotesChange={setSpecialNotes}
              onBack={() => setBookingStep(1)}
              onNext={() => {
                if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
                  alert('Vui lòng điền đầy đủ Họ tên, Số điện thoại và Email khách hàng!');
                  return;
                }
                if (!isValidEmail(customerEmail)) {
                  alert('Vui lòng nhập đúng định dạng email để nhận xác nhận đặt căn!');
                  return;
                }
                setBookingStep(3);
              }}
            />
          )}

          {bookingStep === 3 && (
            <CheckoutPromoStep
              promoCode={promoCode}
              onPromoCodeChange={setPromoCode}
              onApplyPromo={handleApplyPromo}
              promoError={promoError}
              appliedCoupon={appliedCoupon}
              priceDetails={priceDetails}
              checkoutTotals={checkoutTotals}
              depositPct={depositPct}
              onDepositPctChange={handleDepositPctChange}
              onDepositPctBlur={handleDepositPctBlur}
              depositCash={depositCash}
              onDepositCashChange={handleDepositCashChange}
              depositError={depositError}
              onBack={() => setBookingStep(2)}
              onNext={() => {
                if (depositPct < 30 || depositPct > 100) {
                  setDepositError('Tỷ lệ đặt cọc bắt buộc phải từ 30% đến 100%!');
                  return;
                }
                setBookingStep(4);
              }}
            />
          )}

          {bookingStep === 4 && (
            <CheckoutPaymentStep
              paymentMethod={paymentMethod}
              onPaymentMethodChange={setPaymentMethod}
              isCartCheckoutMode={isCartCheckoutMode}
              cartCheckoutItems={cartCheckoutItems || []}
              room={room}
              calCheckIn={calCheckIn}
              calCheckOut={calCheckOut}
              currentNights={currentNights}
              guestCount={guestCount}
              checkoutTotals={checkoutTotals}
              formatDate={formatDate}
              onBack={() => setBookingStep(3)}
              onConfirm={handleConfirmBooking}
              isSubmitting={isSubmitting}
            />
          )}

          {bookingStep === 'success' && generatedBooking && (
            <CheckoutSuccessStep
              generatedBooking={generatedBooking}
              paymentMethod={paymentMethod}
              calCheckIn={calCheckIn}
              calCheckOut={calCheckOut}
              formatDate={formatDate}
            />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;


