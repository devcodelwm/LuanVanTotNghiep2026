import { Link } from 'react-router-dom';
import { getCheckoutRoomLabel } from '../../utils/cart';
import NationalityField from '../ui/NationalityField';

export const CheckoutRoomStep = ({
  isCartCheckoutMode,
  cartCheckoutItems = [],
  room,
  totalRooms,
  calCheckIn,
  calCheckOut,
  currentNights,
  formatDate,
  onCancel,
  onNext
}) => (
  <div className="space-y-4 text-left animate-fadeUp">
    <p className="text-sm font-semibold text-on-surface mb-3">Bước 1: Xác nhận căn & ngày lưu trú</p>
    <div className="bg-surface-container rounded-2xl p-4 space-y-3">
      <div className="border-b border-outline-variant/30 pb-3 mb-3">
        <h3 className="font-bold text-on-surface">{isCartCheckoutMode ? 'Các căn trong đơn' : 'Thông tin căn'}</h3>
        {isCartCheckoutMode ? (
          <div className="mt-3 space-y-2">
            {cartCheckoutItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 bg-surface-container-lowest rounded-xl px-3 py-2.5">
                <span className="text-sm font-semibold text-on-surface truncate">{getCheckoutRoomLabel(item)}</span>
                <span className="text-sm font-bold text-primary whitespace-nowrap">Số căn {item.ten_can}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between gap-3 bg-surface-container-lowest rounded-xl px-3 py-2.5">
            <span className="text-sm font-semibold text-on-surface truncate">{getCheckoutRoomLabel(room)}</span>
            <span className="text-sm font-bold text-primary whitespace-nowrap">Số căn {room?.ten_can}</span>
          </div>
        )}
      </div>
      <div className="flex justify-between items-center text-sm border-b border-outline-variant/30 pb-3">
        <span className="text-on-surface-variant font-medium">Tổng số căn:</span>
        <span className="font-bold text-primary">{totalRooms} căn</span>
      </div>
      <div className="flex justify-between items-center text-sm border-b border-outline-variant/30 pb-3">
        <span className="text-on-surface-variant font-medium">Nhận phòng:</span>
        <span className="font-bold text-on-surface">{calCheckIn ? formatDate(calCheckIn) : 'Chưa chọn'}</span>
      </div>
      <div className="flex justify-between items-center text-sm border-b border-outline-variant/30 pb-3">
        <span className="text-on-surface-variant font-medium">Trả phòng:</span>
        <span className="font-bold text-on-surface">{calCheckOut ? formatDate(calCheckOut) : 'Chưa chọn'}</span>
      </div>
      <div className="flex justify-between items-center text-sm">
        <span className="text-on-surface-variant font-medium">Số đêm:</span>
        <span className="font-bold text-primary">{currentNights} đêm</span>
      </div>
    </div>
    <div className="flex justify-end pt-4 gap-3">
      <button onClick={onCancel} className="px-6 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors">
        Hủy
      </button>
      <button onClick={onNext} className="px-6 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl hover:opacity-90 transition-opacity shadow-sm">
        Xác nhận & Tiếp tục
      </button>
    </div>
  </div>
);

export const CheckoutCustomerStep = ({
  bookingType,
  onBookingTypeChange,
  customerName,
  customerPhone,
  customerEmail,
  nationality,
  specialNotes,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onCustomerEmailChange,
  onNationalityChange,
  onSpecialNotesChange,
  onBack,
  onNext
}) => (
  <div className="space-y-4 text-left animate-fadeUp">
    <p className="text-sm font-semibold text-on-surface mb-3">Bước 2: Thông tin khách hàng</p>

    <div className="grid grid-cols-2 gap-3 p-1.5 bg-surface-container rounded-2xl">
      <button onClick={() => onBookingTypeChange('self')} className={`py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all ${bookingType === 'self' ? 'bg-surface-container-lowest text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
        Đặt cho bản thân
      </button>
      <button onClick={() => onBookingTypeChange('other')} className={`py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all ${bookingType === 'other' ? 'bg-surface-container-lowest text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
        Đặt hộ người khác
      </button>
    </div>

    <div className="space-y-3">
      <div>
        <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide mb-1">Họ và tên</label>
        <input type="text" value={customerName} onChange={(event) => onCustomerNameChange(event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary" placeholder="Nhập tên khách hàng" />
      </div>
      <div>
        <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide mb-1">Số điện thoại</label>
        <input type="tel" inputMode="numeric" maxLength={10} pattern="0[0-9]{9}" value={customerPhone} onChange={(event) => onCustomerPhoneChange(event.target.value.replace(/\D/g, '').slice(0, 10))} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary" placeholder="Nhập số điện thoại" />
      </div>
      <div>
        <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide mb-1">Email</label>
        <input type="email" value={customerEmail} onChange={(event) => onCustomerEmailChange(event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary" placeholder="Nhập địa chỉ email" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide mb-1">Giờ nhận / trả homestay</label>
          <div className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container/50 text-xs font-bold text-on-surface flex items-center h-[42px]">
            Nhận sau 14:00 • Trả trước 12:00
          </div>
        </div>
        <div>
          <NationalityField value={nationality} onChange={onNationalityChange} required />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide mb-1">Yêu cầu đặc biệt / Ghi chú bổ sung</label>
        <textarea value={specialNotes} onChange={(event) => onSpecialNotesChange(event.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary" placeholder="Ví dụ: homestay tầng cao, giường phụ, check-in muộn..." />
      </div>
    </div>

    <div className="flex justify-between pt-4">
      <button onClick={onBack} className="px-6 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors">
        Quay lại
      </button>
      <button onClick={onNext} className="px-6 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl hover:opacity-90 transition-opacity shadow-sm">
        Tiếp tục
      </button>
    </div>
  </div>
);

export const CheckoutPromoStep = ({
  promoCode,
  onPromoCodeChange,
  onApplyPromo,
  promoError,
  appliedCoupon,
  priceDetails,
  checkoutTotals,
  depositPct,
  onDepositPctChange,
  onDepositPctBlur,
  depositCash,
  onDepositCashChange,
  depositError,
  onBack,
  onNext
}) => (
  <div className="space-y-4 text-left animate-fadeUp">
    <p className="text-sm font-semibold text-on-surface mb-3">Bước 3: Ưu đãi & Đặt cọc</p>

    <div className="space-y-2">
      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide">Nhập mã ưu đãi / giảm giá</label>
      <div className="flex gap-2">
        <input type="text" value={promoCode} onChange={(event) => onPromoCodeChange(event.target.value)} className="flex-grow px-4 py-2 rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary uppercase" placeholder="Ví dụ: HOMER20" />
        <button onClick={onApplyPromo} className="px-4 bg-secondary text-on-secondary rounded-xl text-sm font-bold hover:opacity-90 transition-opacity">
          Áp dụng
        </button>
      </div>
      {promoError && <p className="text-xs text-error font-medium">{promoError}</p>}
      {appliedCoupon && (
        <p className="text-xs text-green-600 font-bold">
          Đã áp dụng mã {appliedCoupon.code} (-{checkoutTotals.discount.toLocaleString('vi-VN')}đ)
        </p>
      )}
    </div>

    <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-4 space-y-3">
      <div className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Chi tiết tiền</div>
      <div className="flex justify-between text-sm">
        <span className="text-on-surface-variant font-medium">Giá gốc</span>
        <span className="font-bold text-on-surface">{(priceDetails?.baseTotal || 0).toLocaleString('vi-VN')}đ</span>
      </div>
      {(priceDetails?.weekendSurchargeTotal || 0) > 0 ? (
        <div className="flex justify-between text-sm">
          <span className="text-amber-800 font-medium">Phụ thu cuối tuần</span>
          <span className="font-bold text-amber-700">+{priceDetails.weekendSurchargeTotal.toLocaleString('vi-VN')}đ</span>
        </div>
      ) : null}
      {(priceDetails?.holidaySurchargeTotal || 0) > 0 ? (
        <div className="flex justify-between text-sm">
          <span className="text-red-800 font-medium">Phụ thu ngày lễ</span>
          <span className="font-bold text-red-700">+{priceDetails.holidaySurchargeTotal.toLocaleString('vi-VN')}đ</span>
        </div>
      ) : null}
      <div className="flex justify-between text-sm">
        <span className="text-on-surface-variant font-medium">Giảm giá</span>
        <span className="font-bold text-primary">-{checkoutTotals.discount.toLocaleString('vi-VN')}đ</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-on-surface-variant font-medium">VAT 8%</span>
        <span className="font-bold text-secondary">+{checkoutTotals.vatAmount.toLocaleString('vi-VN')}đ</span>
      </div>
      <div className="flex justify-between text-sm border-t border-outline-variant/30 pt-2">
        <span className="text-on-surface font-bold">Tổng thanh toán</span>
        <span className="font-bold text-primary">{checkoutTotals.grandTotal.toLocaleString('vi-VN')}đ</span>
      </div>
      <p className="text-[11px] leading-relaxed text-on-surface-variant">
        Tổng thanh toán = giá gốc + phụ thu cuối tuần + phụ thu ngày lễ - giảm giá + VAT 8%.
      </p>
    </div>

    <div className="space-y-2">
      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wide">Nhập số tiền đặt cọc (30% - 100%)</label>
      <div className="flex gap-3 items-center">
        <div className="flex-1 relative">
          <input type="number" min="30" max="100" value={depositPct} onChange={onDepositPctChange} onBlur={onDepositPctBlur} className="w-full px-4 py-2.5 pr-8 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary" placeholder="Tỷ lệ" />
          <span className="absolute right-3 top-2.5 text-sm text-on-surface-variant font-semibold">%</span>
        </div>
        <span className="text-sm font-semibold text-on-surface-variant">hoặc</span>
        <input type="text" value={depositCash} onChange={onDepositCashChange} className="flex-1 px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary" placeholder="Nhập số tiền cọc" />
      </div>
      {depositError && <p className="text-xs text-error font-medium">{depositError}</p>}
      <p className="text-xs text-on-surface-variant font-light">
        Số tiền cọc tối thiểu (30%): <span className="font-semibold text-on-surface">{(Math.round(checkoutTotals.grandTotal * 0.3)).toLocaleString('vi-VN')}đ</span>
      </p>
    </div>

    <div className="flex justify-between pt-4">
      <button onClick={onBack} className="px-6 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors">
        Quay lại
      </button>
      <button onClick={onNext} className="px-6 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl hover:opacity-90 transition-opacity shadow-sm">
        Tiếp tục
      </button>
    </div>
  </div>
);

export const CheckoutPaymentStep = ({
  paymentMethod,
  onPaymentMethodChange,
  isCartCheckoutMode,
  cartCheckoutItems = [],
  room,
  calCheckIn,
  calCheckOut,
  currentNights,
  guestCount,
  checkoutTotals,
  formatDate,
  onBack,
  onConfirm,
  isSubmitting = false
}) => (
  <div className="space-y-4 text-left animate-fadeUp">
    <p className="text-sm font-semibold text-on-surface mb-3">Bước 4: Phương thức thanh toán</p>

    <div className="flex flex-col gap-3">
      {[
        ['bank', 'qr_code_2', 'Thanh toán QR qua SePay', 'Quét mã QR chuyển khoản ngân hàng']
      ].map(([value, icon, label, description]) => (
        <label key={value} className="flex items-center gap-3 p-3.5 border border-outline-variant rounded-2xl cursor-pointer hover:bg-surface-container-low transition-colors">
          <input type="radio" name="payment" value={value} checked={paymentMethod === value} onChange={() => onPaymentMethodChange(value)} className="text-primary focus:ring-primary border-outline-variant w-4 h-4" />
          <span className="material-symbols-outlined text-primary">{icon}</span>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-on-surface">{label}</span>
            <span className="text-xs text-on-surface-variant font-semibold">{description}</span>
          </div>
        </label>
      ))}
    </div>

    <div className="bg-surface-container rounded-2xl p-4 text-xs space-y-2.5">
      <div className="font-bold text-sm text-on-surface pb-1.5 border-b border-outline-variant/30 flex justify-between">
        <span>Thông tin đặt homestay</span>
        <span className="text-primary">
          {isCartCheckoutMode ? `Lên lịch (${cartCheckoutItems.length} căn)` : room?.ten_can}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-on-surface-variant">Thời gian:</span>
        <span className="font-semibold text-on-surface">
          {formatDate(calCheckIn)} → {formatDate(calCheckOut)} ({currentNights} đêm)
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-on-surface-variant">Số khách:</span>
        <span className="font-semibold text-on-surface">
          {isCartCheckoutMode ? 'Thanh toán gộp' : `${guestCount} khách`}
        </span>
      </div>
      <div className="flex justify-between border-t border-outline-variant/30 pt-2">
        <span className="text-on-surface-variant">Số tiền cọc thanh toán ngay:</span>
        <span className="font-bold text-primary text-sm">{checkoutTotals.deposit.toLocaleString('vi-VN')}đ</span>
      </div>
      <div className="flex justify-between text-[11px] text-on-surface-variant/80">
        <span>Số tiền còn lại (Thanh toán tại quầy):</span>
        <span className="font-semibold">{checkoutTotals.remaining.toLocaleString('vi-VN')}đ</span>
      </div>
    </div>

    <div className="flex justify-between pt-4">
      <button onClick={onBack} className="px-6 py-2.5 rounded-xl border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors">
        Quay lại
      </button>
      <button disabled={isSubmitting} onClick={onConfirm} className="px-6 py-2.5 bg-primary text-on-primary font-bold text-sm rounded-xl hover:opacity-90 transition-opacity shadow-md disabled:cursor-wait disabled:opacity-60">
        {isSubmitting ? 'Đang tạo đơn...' : 'Xác nhận đặt homestay'}
      </button>
    </div>
  </div>
);

export const CheckoutSuccessStep = ({ generatedBooking, paymentMethod, calCheckIn, calCheckOut, formatDate }) => (
  <div className="text-center py-6 space-y-5 animate-fadeUp">
    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
      <span className="material-symbols-outlined text-primary text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
    </div>
    <h2 className="text-xl font-bold text-on-surface">Đặt homestay thành công!</h2>
    <p className="text-xs text-on-surface-variant max-w-sm mx-auto leading-relaxed">
      Yêu cầu đặt homestay của bạn đã được ghi nhận. Thông tin xác nhận đã được gửi tới email khách hàng.
    </p>

    <div className="bg-surface-container text-left rounded-2xl p-4 text-xs space-y-2 font-semibold">
      <div className="flex justify-between pb-1.5 border-b border-outline-variant/30 text-on-surface font-extrabold text-sm">
        <span>Mã đơn đặt căn:</span>
        <span className="text-primary font-black">{generatedBooking.code}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-on-surface-variant font-medium">Khách hàng:</span>
        <span className="text-on-surface">{generatedBooking.customerName}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-on-surface-variant font-medium">Số điện thoại:</span>
        <span className="text-on-surface">{generatedBooking.customerPhone}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-on-surface-variant font-medium">Loại homestay:</span>
        <span className="text-on-surface">{generatedBooking.roomName}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-on-surface-variant font-medium">Thời gian lưu trú:</span>
        <span className="text-on-surface">{formatDate(calCheckIn)} → {formatDate(calCheckOut)}</span>
      </div>
      <div className="flex justify-between border-t border-outline-variant/30 pt-2 text-on-surface font-bold">
        <span>Tổng thanh toán:</span>
        <span className="text-primary">{generatedBooking.totalPrice.toLocaleString('vi-VN')}đ</span>
      </div>
      <div className="flex justify-between text-on-surface font-bold text-xs text-green-600">
        <span>Đã đặt cọc ({generatedBooking.depositPct}%):</span>
        <span>{generatedBooking.depositPaid.toLocaleString('vi-VN')}đ</span>
      </div>
    </div>

    {paymentMethod === 'bank' && (
      <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-xs space-y-1.5 text-left font-semibold">
        <div className="font-extrabold flex items-center gap-1.5 text-amber-900 border-b border-amber-200/50 pb-1.5 mb-1.5">
          <span className="material-symbols-outlined text-sm font-bold">account_balance</span>
          Thông tin chuyển khoản đặt cọc
        </div>
        <div><strong>Ngân hàng:</strong> Vietcombank (VCB)</div>
        <div><strong>Số tài khoản:</strong> 1023456789</div>
        <div><strong>Chủ tài khoản:</strong> Homer Complex</div>
        <div><strong>Số tiền cọc cần chuyển:</strong> <span className="text-primary font-bold text-sm">{generatedBooking.depositPaid.toLocaleString('vi-VN')}đ</span></div>
        <div className="bg-amber-100 p-2 rounded-lg border border-amber-300 mt-1 font-mono text-center text-[10px]">
          Cú pháp chuyển khoản bắt buộc: <strong className="text-error">THANH TOAN {generatedBooking.code}</strong>
        </div>
      </div>
    )}

    <div className="pt-4">
      <Link to="/bookings" className="inline-block bg-primary text-on-primary font-bold text-sm px-8 py-3 rounded-xl hover:opacity-90 transition-opacity shadow-sm">
        Xem đơn đặt căn
      </Link>
    </div>
  </div>
);
