import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/useCart';
import { useNotification } from '../../contexts/useNotification';
import { availabilityService, cartService, homestayTypeService, pricingService } from '../../services';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import CalendarMonth from '../../components/calendar/CalendarMonth';
import { CartItem } from '../../components/cart';
import { getCartRoomId, getCartRoomLabel } from '../../utils/cart';
import { formatDateVi, parseVietnamDate, toIsoDateString } from '../../utils/date';
import { useCartAvailableRooms, useCartBilling } from '../../hooks';

const formatDateString = (date) => formatDateVi(date, 'Chưa chọn');

const Cart = () => {
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const { cartItems, addToCart, removeFromCart, updateCart } = useCart();

  // Cart State
  const [cartCheckIn, setCartCheckIn] = useState(null);
  const [cartCheckOut, setCartCheckOut] = useState(null);
  const [cartTypeFilter, setCartTypeFilter] = useState('');
  const [selectedCartItemIds, setSelectedCartItemIds] = useState([]);
  const [isCartCalendarExpanded, setIsCartCalendarExpanded] = useState(true);
  const [isCreatingHold, setIsCreatingHold] = useState(false);
  const [cartCalBaseDate, setCartCalBaseDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    d.setHours(0,0,0,0);
    return d;
  });

  // Fetch lists
  const loaiHomestays = useMemo(() => homestayTypeService.getLoaiHomestays(), []);

  // Date boundary constants
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0,0,0,0);
    return d;
  }, []);

  const maxDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d;
  }, []);

  // Sync Cart items check list when cartItems change
  useEffect(() => {
    // Select all cart items by default
    setSelectedCartItemIds(cartItems.map(item => item.id));
  }, [cartItems]);

  useEffect(() => {
    if (cartItems.length > 0 && cartItems[0].checkIn && cartItems[0].checkOut) {
      const checkIn = parseVietnamDate(cartItems[0].checkIn);
      const checkOut = parseVietnamDate(cartItems[0].checkOut);
      if (!checkIn || !checkOut) return;

      if (!Number.isNaN(checkIn.getTime())) {
        checkIn.setHours(0, 0, 0, 0);
        setCartCheckIn(checkIn);
      }

      if (!Number.isNaN(checkOut.getTime())) {
        checkOut.setHours(0, 0, 0, 0);
        setCartCheckOut(checkOut);
      }

      setIsCartCalendarExpanded(false);
    } else {
      setIsCartCalendarExpanded(true);
    }
  }, [cartItems]);

  const cartAvailableCans = useCartAvailableRooms({
    checkIn: cartCheckIn,
    checkOut: cartCheckOut,
    typeFilter: cartTypeFilter,
    cartItems
  });

  // Sync only the cart modal date inputs. Search dates are updated when closing the cart.
  const handleCartDateChange = async (type, date, options = {}) => {
    let newCi = type === 'checkIn' ? date : cartCheckIn;
    let newCo = options.resetCheckOut ? null : (type === 'checkOut' ? date : cartCheckOut);

    if (type === 'checkIn' && newCo && newCo <= newCi) {
      const nextDay = new Date(newCi);
      nextDay.setDate(nextDay.getDate() + 1);
      newCo = nextDay;
    }

    setCartCheckIn(newCi);
    setCartCheckOut(newCo);
    setIsCartCalendarExpanded(!(newCi && newCo));

    if (newCi && newCo && cartItems.length > 0) {
      const checkInStr = toIsoDateString(newCi);
      const checkOutStr = toIsoDateString(newCo);
      try {
        const statuses = await availabilityService.checkRoomAvailability({
          unitIds: cartItems.map(getCartRoomId),
          checkIn: checkInStr,
          checkOut: checkOutStr
        });
        const removedItems = cartItems.filter((item) => {
          const unitId = String(getCartRoomId(item));
          return statuses[unitId]?.status !== 'available';
        });
        const newCart = cartItems
          .filter((item) => !removedItems.includes(item))
          .map((item) => ({ ...item, checkIn: checkInStr, checkOut: checkOutStr }));

        updateCart(newCart);
        if (removedItems.length > 0) {
          showToast(`Đã xóa khỏi lên lịch: ${removedItems.map((item) => item.ten_can || item.name).join(', ')} vì không còn trống trong ngày đã chọn.`, 'error');
        } else {
          showToast('Đã cập nhật ngày nhận/trả cho các căn trong lịch', 'info');
        }
      } catch (error) {
        console.warn('Could not check cart rooms for the new dates:', error);
        showToast('Không thể kiểm tra căn trống. Các căn trong lịch chưa được thay đổi.', 'error');
      }
    }
  };

  const handleCartCalendarDateClick = (date) => {
    if (!cartCheckIn || (cartCheckIn && cartCheckOut)) {
      handleCartDateChange('checkIn', date, { resetCheckOut: true });
    } else {
      if (date.getTime() <= cartCheckIn.getTime()) {
        handleCartDateChange('checkIn', date);
      } else {
        const diffNights = Math.round((date.getTime() - cartCheckIn.getTime()) / 86400000);
        if (diffNights < 1) {
          alert('Ngày trả phòng phải sau ngày nhận ít nhất 1 đêm!');
          return;
        }
        handleCartDateChange('checkOut', date);
      }
    }
  };

  const handleConfirmCart = () => {
    if (!cartCheckIn || !cartCheckOut) return;
    setIsCartCalendarExpanded(false);
  };

  const handleAddRoomFromCartModal = async (can) => {
    if (!cartCheckIn || !cartCheckOut) return;

    const checkIn = toIsoDateString(cartCheckIn);
    const checkOut = toIsoDateString(cartCheckOut);
    try {
      const statuses = await availabilityService.checkRoomAvailability({
        unitIds: [can.id],
        checkIn,
        checkOut
      });
      if (statuses[String(can.id)]?.status !== 'available') {
        showToast(`C\u0103n ${can.ten_can} kh\u00f4ng c\u00f2n tr\u1ed1ng trong kho\u1ea3ng ng\u00e0y \u0111\u00e3 ch\u1ecdn`, 'error');
        return;
      }

      addToCart({
        canId: can.id,
        loai_id: can.typeId,
        ten_can: can.ten_can,
        name: can.typeName,
        price: can.price,
        checkIn,
        checkOut,
        image: can.image
      }, true);
      showToast(`Đã thêm căn ${can.ten_can} vào lịch`);
    } catch (err) {
      alert(err.message || 'Không thể thêm căn vào lịch.');
    }
  };

  const handleToggleCartItemCheckbox = (itemId) => {
    setSelectedCartItemIds(prev => 
      prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
    );
  };

  const { billingInfo, selectedCartDateSummary } = useCartBilling(cartItems, selectedCartItemIds);

  const handleCheckoutCart = async () => {
    if (!billingInfo.canCheckout || isCreatingHold) return;
    cartService.saveCheckoutCartIds(selectedCartItemIds);
    const itemsToCheckout = cartItems.filter(i => selectedCartItemIds.includes(i.id));
    const firstItem = itemsToCheckout[0];

    setIsCreatingHold(true);
    try {
      const hold = await availabilityService.createRoomHold({
        unitIds: itemsToCheckout.map(getCartRoomId),
        checkIn: firstItem?.checkIn,
        checkOut: firstItem?.checkOut
      });

      navigate('/checkout', {
        state: {
          isCartCheckoutMode: true,
          cartCheckoutItems: itemsToCheckout,
          checkIn: firstItem?.checkIn,
          checkOut: firstItem?.checkOut,
          holdToken: hold.holdToken,
          holdExpiresAt: hold.expiresAt
        }
      });
    } catch (error) {
      console.warn('Could not hold cart rooms:', error);
      const message = await availabilityService.getRoomConflictMessage({
        items: itemsToCheckout,
        checkIn: firstItem?.checkIn,
        checkOut: firstItem?.checkOut,
        error
      });
      showToast(message, 'error');
    } finally {
      setIsCreatingHold(false);
    }
  };

  const renderCartCalendarGrid = () => {
    const year = cartCalBaseDate.getFullYear();
    const month = cartCalBaseDate.getMonth();
    const vietnameseMonths = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];

    const getCartDayState = (date) => {
      const timeVal = date.getTime();
      const isPast = timeVal < today.getTime() || timeVal > maxDate.getTime();
      const isCheckIn = cartCheckIn && timeVal === cartCheckIn.getTime();
      const isCheckOut = cartCheckOut && timeVal === cartCheckOut.getTime();
      const inRange = cartCheckIn && cartCheckOut && timeVal > cartCheckIn.getTime() && timeVal < cartCheckOut.getTime();

      let className = 'cart-cal-day-btn ';
      if (isPast) {
        className += 'disabled';
      } else if (isCheckIn || isCheckOut) {
        className += 'selected';
      } else if (inRange) {
        className += 'in-range';
      }

      return {
        className,
        disabled: isPast,
        selectable: !isPast
      };
    };

    return (
      <div className="flex flex-col select-none relative">
        <button type="button" className="absolute left-0 top-0 -ml-2 -mt-1 w-8 h-8 rounded-full bg-surface-container shadow-sm border border-outline-variant/20 flex items-center justify-center text-on-surface hover:text-primary z-10" onClick={() => setCartCalBaseDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}><span className="material-symbols-outlined text-sm">chevron_left</span></button>
        <div className="text-center font-bold text-xs mb-2 text-on-surface pt-1">
          {vietnameseMonths[month]} năm {year}
        </div>
        <button type="button" className="absolute right-0 top-0 -mr-2 -mt-1 w-8 h-8 rounded-full bg-surface-container shadow-sm border border-outline-variant/20 flex items-center justify-center text-on-surface hover:text-primary z-10" onClick={() => setCartCalBaseDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}><span className="material-symbols-outlined text-sm">chevron_right</span></button>
        <CalendarMonth
          baseDate={cartCalBaseDate}
          showHeader={false}
          weekdaysClassName="grid grid-cols-7 gap-x-1 text-center text-[9px] font-bold text-on-surface-variant/70 mb-1"
          gridClassName="grid grid-cols-7 gap-y-1 gap-x-1 text-center"
          spacerClassName="w-8 h-8"
          getDayState={getCartDayState}
          onDayClick={handleCartCalendarDateClick}
        />
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Header />
      <main className="flex-grow max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop pt-[100px] pb-12">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-on-surface text-left">Lên lịch của bạn</h1>
          <p className="text-sm text-on-surface-variant mt-1 text-left">Chọn ngày lưu trú, lọc căn trống rồi thêm vào lịch để thanh toán.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start text-left">
          {/* Left Column: Calendar & available rooms list */}
          <div className="space-y-6 min-w-0">
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-5 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {/* Checkin display */}
                <div
                  onClick={() => setIsCartCalendarExpanded(true)}
                  className="relative rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-4 py-3 cursor-pointer hover:bg-surface-container transition-colors"
                >
                  <div className="text-[11px] font-bold text-on-surface-variant uppercase">Ngày nhận</div>
                  <div className="text-base font-semibold text-on-surface mt-1">
                    {cartCheckIn ? formatDateString(cartCheckIn) : 'Chưa chọn'}
                  </div>
                  {cartCheckIn && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCartCheckIn(null);
                        setCartCheckOut(null);
                      }}
                      title="Bỏ chọn ngày"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  )}
                </div>
                
                {/* Checkout display */}
                <div
                  onClick={() => setIsCartCalendarExpanded(true)}
                  className="relative rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-4 py-3 cursor-pointer hover:bg-surface-container transition-colors"
                >
                  <div className="text-[11px] font-bold text-on-surface-variant uppercase">Ngày trả</div>
                  <div className="text-base font-semibold text-on-surface mt-1">
                    {cartCheckOut ? formatDateString(cartCheckOut) : 'Chưa chọn'}
                  </div>
                  {cartCheckOut && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCartCheckIn(null);
                        setCartCheckOut(null);
                      }}
                      title="Bỏ chọn ngày"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  )}
                </div>

                {/* Room Type Selector in Cart */}
                <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-4 py-3">
                  <label className="block text-[11px] font-bold text-on-surface-variant uppercase">Lọc loại homestay</label>
                  <select
                    value={cartTypeFilter}
                    onChange={(e) => setCartTypeFilter(e.target.value)}
                    className="mt-1 w-full border-0 bg-transparent p-0 pr-8 text-base font-semibold text-on-surface focus:border-0 focus:outline-none focus:ring-0"
                  >
                    <option value="">Tất cả loại căn</option>
                    {loaiHomestays.map(type => (
                      <option key={type.id} value={type.id}>{type.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cart Datepicker Calendar */}
              {isCartCalendarExpanded && (
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 shadow-inner">
                  <div className="max-w-md mx-auto">
                    {renderCartCalendarGrid()}
                    <div className="flex justify-end mt-4">
                      <button
                        type="button"
                        onClick={handleConfirmCart}
                        disabled={!cartCheckIn || !cartCheckOut}
                        className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Xác nhận
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Available rooms lists */}
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <span className="font-bold text-lg text-on-surface block">Căn trống theo ngày</span>
                  <span className="text-xs text-on-surface-variant">Thêm các căn muốn thanh toán vào lịch.</span>
                </div>
                {cartCheckIn && cartCheckOut && (
                  <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full">
                    Tìm thấy {cartAvailableCans.length} căn trống
                  </span>
                )}
              </div>
              
              {(!cartCheckIn || !cartCheckOut) ? (
               <div className="flex flex-col items-center justify-center py-10 text-on-surface-variant">
                 <span className="material-symbols-outlined text-4xl mb-3 opacity-50">calendar_month</span>
                 <p className="text-sm font-medium">Vui lòng chọn ngày nhận và trả căn để xem căn trống.</p>
               </div>
              ) : cartAvailableCans.length === 0 ? (
               <div className="flex flex-col items-center justify-center py-10 text-on-surface-variant">
                 <span className="material-symbols-outlined text-4xl mb-3 opacity-50">search_off</span>
                 <p className="text-sm font-medium">Không tìm thấy căn homestay nào còn trống!</p>
               </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {cartAvailableCans.map(can => {
                    const pricing = pricingService.calculateBookingPrice(can.typeId, toIsoDateString(cartCheckIn), toIsoDateString(cartCheckOut), 1);
                    const displayPrice = pricingService.getMonthlyAdjustedBasePrice(can.price, cartCheckIn);
                    return (
                    <div key={can.id} className="flex flex-col sm:flex-row items-center gap-4 bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-3 hover:shadow-md transition-shadow">
                      <img src={can.image} alt={can.ten_can} className="w-full sm:w-20 sm:h-20 h-32 rounded-lg object-cover" />
                      <div className="flex-grow min-w-0 w-full text-center sm:text-left">
                        <span className="font-bold text-sm text-on-surface block truncate">{can.ten_can}</span>
                        <span className="text-xs text-on-surface-variant block truncate">{can.typeName}</span>
                        <span className="text-xs font-extrabold text-primary block mt-1">
                          {displayPrice.toLocaleString('vi-VN')}đ / đêm
                        </span>
                        
                        {pricing && pricing.weekendSurchargeTotal > 0 && (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50/60 border border-amber-200/40 rounded px-1.5 py-0.5 inline-block w-max mt-1">
                            Phụ thu cuối tuần: +{pricing.weekendSurchargeTotal.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                        {pricing && pricing.holidaySurchargeTotal > 0 && (
                          <span className="text-[10px] font-semibold text-red-700 bg-red-50/60 border border-red-200/40 rounded px-1.5 py-0.5 inline-block w-max mt-1">
                            Phụ thu lễ: +{pricing.holidaySurchargeTotal.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                        {pricing && (
                          <span className="text-xs font-bold text-on-surface mt-1.5 block">
                            Tổng: {pricing.grandTotal.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleAddRoomFromCartModal(can)}
                        className="w-full sm:w-auto mt-2 sm:mt-0 bg-primary text-on-primary font-bold text-sm px-4 py-2 rounded-xl hover:bg-primary-container transition-colors shrink-0"
                      >
                        Thêm
                      </button>
                    </div>
                  ); })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Checkout cart panel */}
          <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-3xl p-6 shadow-lg lg:sticky lg:top-[120px]">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-extrabold text-xl text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[28px]">event_available</span>
                    Đơn hàng
                  </span>
                  {selectedCartDateSummary && (
                    <span className="text-sm font-semibold text-on-surface-variant">
                      {selectedCartDateSummary}
                    </span>
                  )}
                </div>
                <span className="text-sm text-on-surface-variant block mt-1">Tick chọn căn cần thanh toán</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold">
                {selectedCartItemIds.length}/{cartItems.length}
              </span>
            </div>

            {/* Cart Items list */}
            {cartItems.length === 0 ? (
              <div className="text-center py-16 flex flex-col items-center">
                <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">event_note</span>
                <p className="text-sm text-on-surface-variant font-medium">Lên lịch của bạn đang trống</p>
                <button 
                  onClick={() => setIsCartCalendarExpanded(true)}
                  className="mt-4 text-sm text-primary font-bold hover:underline"
                >
                  Tìm căn ngay
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {cartItems.map(item => {
                  const isChecked = selectedCartItemIds.includes(item.id);
                  const itemDateLabel = `${formatDateVi(item.checkIn, 'Chưa chọn')} → ${formatDateVi(item.checkOut, 'Chưa chọn')}`;
                  const dailyBasePrice = pricingService.getMonthlyAdjustedBasePrice(item.price, item.checkIn);
                  return (
                    <CartItem
                      key={item.id}
                      item={item}
                      checked={isChecked}
                      label={`${item.ten_can} - ${getCartRoomLabel(item)}`}
                      dailyBasePrice={dailyBasePrice}
                      dateLabel={itemDateLabel}
                      showDailyPrice
                      showPricing={false}
                      onToggle={() => handleToggleCartItemCheckbox(item.id)}
                      onRemove={() => removeFromCart(item.id)}
                      highlightChecked
                    />
                  );
                })}
              </div>
            )}

            {/* Checkout pricing breakdown */}
            {cartItems.length > 0 && (
              <div className="mt-6 pt-6 border-t border-outline-variant/30 space-y-5">
                {/* Surcharges breakdown */}
                {billingInfo.hasItems && (
                  <div className="space-y-2.5 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 text-sm">
                    <div className="flex justify-between text-on-surface-variant items-center">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="material-symbols-outlined text-[15px]">payments</span>
                        Giá thuê gốc
                      </span>
                      <span className="font-bold text-on-surface">{billingInfo.baseTotal.toLocaleString('vi-VN')}đ</span>
                    </div>

                    {billingInfo.weekendSurcharge > 0 && (
                      <div className="flex justify-between text-amber-800 bg-amber-50/60 border border-amber-200/40 rounded-xl p-2.5 items-center">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span className="material-symbols-outlined text-[15px]">event</span>
                          Phụ thu cuối tuần
                        </span>
                        <span className="font-extrabold">+{billingInfo.weekendSurcharge.toLocaleString('vi-VN')}đ</span>
                      </div>
                    )}

                    {billingInfo.holidaySurcharge > 0 && (
                      <div className="flex justify-between text-red-800 bg-red-50/60 border border-red-200/40 rounded-xl p-2.5 items-center">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span className="material-symbols-outlined text-[15px]">celebration</span>
                          Phụ thu ngày lễ
                        </span>
                        <span className="font-extrabold">+{billingInfo.holidaySurcharge.toLocaleString('vi-VN')}đ</span>
                      </div>
                    )}

                    <div className="flex justify-between text-on-surface-variant items-center">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="material-symbols-outlined text-[15px]">receipt_long</span>
                        VAT 8%
                      </span>
                      <span className="font-bold text-secondary">+{billingInfo.vatAmount.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>
                )}

                {/* Date mismatch warning */}
                {!billingInfo.sameDates && (
                  <div className="p-3 bg-error/10 border border-error-container/30 rounded-xl text-error text-xs font-semibold leading-relaxed flex gap-2 items-start">
                    <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">warning</span>
                    <span>Chỉ có thể thanh toán gộp các căn có cùng khoảng thời gian lưu trú (Check-in/Check-out)!</span>
                  </div>
                )}

                {/* Grand Total */}
                <div className="flex justify-between items-center bg-primary/5 border border-primary/10 rounded-2xl p-4">
                  <span className="font-extrabold text-base text-on-surface">Tổng thanh toán:</span>
                  <span className="font-black text-2xl text-primary">
                    {billingInfo.hasItems
                      ? `${billingInfo.grandTotal.toLocaleString('vi-VN')}\u0111`
                      : `0\u0111`}
                  </span>
                </div>

                <button
                  onClick={handleCheckoutCart}
                  disabled={!billingInfo.canCheckout || isCreatingHold}
                  className="w-full py-4 bg-primary text-on-primary font-bold rounded-2xl hover:bg-primary-container transition-all disabled:opacity-50 disabled:cursor-not-allowed text-base shadow-md hover:shadow-lg active:scale-[0.98]"
                >
                  {isCreatingHold ? 'Đang giữ các căn...' : 'Thanh toán ngay'}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Cart;








