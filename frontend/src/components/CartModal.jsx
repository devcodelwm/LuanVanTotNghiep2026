import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/useCart';
import { useNotification } from '../contexts/useNotification';
import { availabilityService, cartService, homestayTypeService, pricingService } from '../services';
import CalendarMonth from './calendar/CalendarMonth';
import { CartItem } from './cart';
import { getCartRoomId, getCartRoomLabel } from '../utils/cart';
import { formatDateVi, parseVietnamDate, toIsoDateString } from '../utils/date';
import { useCartAvailableRooms, useCartBilling } from '../hooks';

const CartModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const { cartItems, addToCart, removeFromCart, updateCart } = useCart();
  const wasOpenRef = useRef(false);

  // Cart Modal State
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

  const handleCloseCart = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleConfirmCart = useCallback(() => {
    if (!cartCheckIn || !cartCheckOut) return;
    setIsCartCalendarExpanded(false);
  }, [cartCheckIn, cartCheckOut]);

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
    const didOpen = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (!isOpen) return;

    if (didOpen && cartItems.length > 0 && cartItems[0].checkIn && cartItems[0].checkOut) {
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
    } else if (didOpen) {
      setIsCartCalendarExpanded(true);
    }
  }, [isOpen, cartItems]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleCloseCart();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleCloseCart]);

  const cartAvailableCans = useCartAvailableRooms({
    enabled: isOpen,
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

      handleCloseCart();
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
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleCloseCart();
        }
      }}
    >
      <div
        className="bg-surface-container-lowest rounded-3xl shadow-2xl w-full max-w-6xl p-5 md:p-6 overflow-y-auto max-h-[92vh] flex flex-col animate-scaleUp"
        onMouseDown={(event) => event.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-bold text-on-surface text-left">Lên lịch của bạn</h2>
            <p className="text-xs text-on-surface-variant mt-1 text-left">Chọn ngày lưu trú, lọc căn trống rồi thêm vào lịch để thanh toán.</p>
          </div>
          <button onClick={handleCloseCart} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container transition-colors text-on-surface">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 items-start text-left">
          {/* Left Column: Calendar & available rooms list */}
          <div className="space-y-4 min-w-0">
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                {/* Checkin display */}
                <div
                  onClick={() => setIsCartCalendarExpanded(true)}
                  className="relative rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-3 py-2 cursor-pointer hover:bg-surface-container transition-colors"
                >
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase">Ngày nhận</div>
                  <div className="text-sm font-semibold text-on-surface mt-0.5">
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
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  )}
                </div>
                
                {/* Checkout display */}
                <div
                  onClick={() => setIsCartCalendarExpanded(true)}
                  className="relative rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-3 py-2 cursor-pointer hover:bg-surface-container transition-colors"
                >
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase">Ngày trả</div>
                  <div className="text-sm font-semibold text-on-surface mt-0.5">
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
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  )}
                </div>

                {/* Room Type Selector in Cart */}
                <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-3 py-2">
                  <label className="block text-[10px] font-bold text-on-surface-variant uppercase">Lọc loại homestay</label>
                  <select
                    value={cartTypeFilter}
                    onChange={(e) => setCartTypeFilter(e.target.value)}
                    className="mt-0.5 w-full border-0 bg-transparent p-0 pr-7 text-sm font-semibold text-on-surface focus:border-0 focus:outline-none focus:ring-0"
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
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4">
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
              )}
            </div>

            {/* Available rooms lists */}
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="font-bold text-on-surface-variant block">Tất cả căn trống theo ngày đã chọn</span>
                  <span className="text-[10px] text-on-surface-variant">Thêm các căn muốn thanh toán vào lịch bên phải.</span>
                </div>
                {cartCheckIn && cartCheckOut && (
                  <span className="text-[10px] font-bold text-primary">
                    Tìm thấy {cartAvailableCans.length} căn trống
                  </span>
                )}
              </div>
              
              {(!cartCheckIn || !cartCheckOut) ? (
                <div className="text-center py-6 text-xs text-on-surface-variant font-medium">
                  Vui lòng chọn đầy đủ ngày nhận và ngày trả trên lịch để tìm căn trống.
                </div>
              ) : cartAvailableCans.length === 0 ? (
                <div className="text-center py-6 text-xs text-on-surface-variant font-medium">
                  Không tìm thấy căn homestay nào còn trống trong khoảng thời gian này!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {cartAvailableCans.map(can => {
                    const pricing = pricingService.calculateBookingPrice(can.typeId, toIsoDateString(cartCheckIn), toIsoDateString(cartCheckOut), 1);
                    const displayPrice = pricingService.getMonthlyAdjustedBasePrice(can.price, cartCheckIn);
                    return (
                    <div key={can.id} className="flex items-center gap-3 bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-2.5 hover:shadow-sm transition-shadow">
                      <img src={can.image} alt={can.ten_can} className="w-12 h-12 rounded-lg object-cover" />
                      <div className="flex-grow min-w-0">
                        <span className="font-bold text-xs text-on-surface block truncate">{can.ten_can}</span>
                        <span className="text-[10px] text-on-surface-variant block truncate">{can.typeName}</span>
                        <span className="text-[10px] font-extrabold text-primary block mt-0.5">
                          {displayPrice.toLocaleString('vi-VN')}đ / đêm
                        </span>
                        {pricing && pricing.weekendSurchargeTotal > 0 && (
                          <span className="text-[9px] font-semibold text-amber-700 bg-amber-50/60 border border-amber-200/40 rounded px-1.5 py-0.5 inline-block w-max mt-1">
                            Phụ thu cuối tuần: +{pricing.weekendSurchargeTotal.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                        {pricing && pricing.holidaySurchargeTotal > 0 && (
                          <span className="text-[9px] font-semibold text-red-700 bg-red-50/60 border border-red-200/40 rounded px-1.5 py-0.5 inline-block w-max mt-1">
                            Phụ thu ngày lễ: +{pricing.holidaySurchargeTotal.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                        {pricing && (
                          <span className="text-[10px] font-bold text-on-surface mt-1 block">
                            Tổng ({pricing.nights} đêm): {pricing.grandTotal.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleAddRoomFromCartModal(can)}
                        className="bg-primary text-on-primary font-bold text-[10px] px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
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
          <div className="bg-surface-container-lowest border-2 border-primary/30 rounded-2xl p-4 shadow-sm lg:sticky lg:top-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">event_note</span>
                    Căn đã chọn
                  </span>
                  {selectedCartDateSummary && (
                    <span className="text-[10px] font-semibold text-on-surface-variant">
                      {selectedCartDateSummary}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-on-surface-variant block mt-1">Tick các căn cần thanh toán trong đơn này.</span>
              </div>
             <span className="px-2.5 py-1 rounded-full bg-primary text-on-primary text-[10px] font-bold">
                {selectedCartItemIds.length}/{cartItems.length} căn
              </span>
            </div>

            {/* Cart Items list */}
            {cartItems.length === 0 ? (
              <div className="text-center py-12 text-xs text-on-surface-variant/60 font-medium">
                Lên lịch của bạn đang trống
              </div>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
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
                      compact
                    />
                  );
                })}
              </div>
            )}

            {/* Checkout pricing breakdown */}
            {cartItems.length > 0 && (
              <div className="mt-4 pt-4 border-t border-outline-variant/30 space-y-4">
                {/* Surcharges breakdown */}
                {billingInfo.hasItems && (
                  <div className="space-y-2.5 bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 text-xs">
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
                  <div className="p-3 bg-error/10 border border-error-container/20 rounded-xl text-error text-[10px] font-semibold leading-relaxed">
                    Chỉ có thể thanh toán gộp các căn có cùng khoảng thời gian lưu trú (Check-in/Check-out)!
                  </div>
                )}

                {/* Grand Total */}
                <div className="flex justify-between items-center bg-primary/5 border border-primary/10 rounded-2xl p-4">
                  <span className="font-extrabold text-sm text-on-surface">Tổng thanh toán:</span>
                  <span className="font-black text-lg text-primary">
                    {billingInfo.hasItems
                      ? `${billingInfo.grandTotal.toLocaleString('vi-VN')}\u0111`
                      : `0\u0111`}
                  </span>
                </div>

                <button
                  onClick={handleCheckoutCart}
                  disabled={!billingInfo.canCheckout || isCreatingHold}
                  className="w-full py-3 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {isCreatingHold ? 'Đang giữ các căn...' : 'Thanh toán các căn đã chọn'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartModal;






