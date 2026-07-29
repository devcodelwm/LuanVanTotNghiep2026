import { couponService } from '../../../services';
import NationalityField from '../../../components/ui/NationalityField';

const OnsiteBooking = ({
  roomTypes,
  coupons,
  onsiteBooking,
  onsiteAvailableCans,
  isSubmitting,
  setOnsiteBooking,
  onSubmit,
  onEmailBlur,
  onAddCan,
  onCancel,
  renderCalendarMonth,
  formatDateStr,
  isCalendarExpanded,
  setIsCalendarExpanded
}) => {
  if (roomTypes.length === 0) {
    return (
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-5xl mx-auto animate-fadeUp text-xs relative">
        <div className="text-center py-20 flex flex-col items-center justify-center">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">hotel</span>
          <h3 className="font-extrabold text-on-surface">Không thể đặt homestay</h3>
          <p className="text-xs text-on-surface-variant mt-1">Vui lòng thêm loại homestay và căn homestay trước khi tạo đơn.</p>
        </div>
      </div>
    );
  }

  const updateBooking = (partial) => {
    setOnsiteBooking((prev) => ({ ...prev, ...partial }));
  };

  const selectedCartCount = onsiteBooking.cart.filter((item) => item.selected !== false).length;
  const eligibleCoupons = coupons.filter((coupon) => (
    couponService.validateCoupon(coupon, onsiteBooking.totals?.subtotal || 0).valid
  ));

  return (
    <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-5xl mx-auto animate-fadeUp text-xs relative">
      <h3 className="font-extrabold text-sm text-on-surface mb-6 uppercase tracking-wider border-b border-outline-variant/20 pb-3 flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">add_task</span>
        Đặt homestay tại chỗ
      </h3>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Tên khách hàng đặt *</label>
            <input type="text" required value={onsiteBooking.customerName} onChange={(event) => updateBooking({ customerName: event.target.value })} placeholder="Nguyễn Văn A" className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Số điện thoại *</label>
            <input type="tel" inputMode="numeric" maxLength={10} pattern="0[0-9]{9}" required value={onsiteBooking.customerPhone} onChange={(event) => updateBooking({ customerPhone: event.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="0901234567" className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Email khách hàng *</label>
            <input type="email" required value={onsiteBooking.customerEmail} onChange={(event) => updateBooking({ customerEmail: event.target.value })} onBlur={onEmailBlur} placeholder="customer@example.com" className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <NationalityField value={onsiteBooking.nationality} onChange={(value) => updateBooking({ nationality: value })} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Mã giảm giá áp dụng</label>
            <select value={onsiteBooking.couponCode} onChange={(event) => updateBooking({ couponCode: event.target.value })} className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3">
              <option value="">Không áp dụng</option>
              {eligibleCoupons.map((coupon) => (
                <option key={coupon.code} value={coupon.code}>
                  {coupon.code} (Giảm {coupon.type === 'tien_mat' ? `${Number(coupon.discount || 0).toLocaleString('vi-VN')}đ` : `${coupon.discount}%`})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 items-start">
          <div className="space-y-4">
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4">
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold text-on-surface-variant">Lịch chọn ngày lưu trú chung:</span>
                <button
                  type="button"
                  onClick={() => setIsCalendarExpanded((expanded) => !expanded)}
                  className="text-primary hover:underline font-bold text-[10px] flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {isCalendarExpanded ? 'expand_less' : 'calendar_month'}
                  </span>
                  {isCalendarExpanded ? 'Thu lịch' : 'Đổi ngày'}
                </button>
              </div>
              {isCalendarExpanded ? <div className="flex relative w-full">
                <button type="button" className="absolute left-0 top-1/2 -translate-y-1/2 -ml-3 w-8 h-8 rounded-full bg-surface shadow-md border border-outline-variant/20 flex items-center justify-center text-on-surface hover:text-primary z-10" onClick={() => setOnsiteBooking((prev) => ({ ...prev, calBaseDate: new Date(prev.calBaseDate.getFullYear(), prev.calBaseDate.getMonth() - 1, 1) }))}>
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                </button>
                {renderCalendarMonth(0)}
                <button type="button" className="absolute right-0 sm:-mr-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface shadow-md border border-outline-variant/20 flex items-center justify-center text-on-surface hover:text-primary z-10" onClick={() => setOnsiteBooking((prev) => ({ ...prev, calBaseDate: new Date(prev.calBaseDate.getFullYear(), prev.calBaseDate.getMonth() + 1, 1) }))}>
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div> : (
                <div className="rounded-xl border border-dashed border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-[10px] text-on-surface-variant">
                  {onsiteBooking.checkIn && onsiteBooking.checkOut
                    ? `${formatDateStr(onsiteBooking.checkIn)} → ${formatDateStr(onsiteBooking.checkOut)}`
                    : 'Chọn ngày nhận và ngày trả trên lịch.'}
                </div>
              )}
              {(onsiteBooking.checkIn || onsiteBooking.checkOut) && (
                <button type="button" onClick={() => { updateBooking({ checkIn: null, checkOut: null, hoverDate: null, cart: [] }); setIsCalendarExpanded(true); }} className="mt-3 text-[10px] font-bold text-primary hover:underline w-full text-center">Xóa ngày đã chọn</button>
              )}
            </div>

            <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="font-bold text-on-surface-variant block">Tất cả căn trống theo ngày đã chọn</span>
                  <span className="text-[10px] text-on-surface-variant">Có thể lọc theo loại homestay và thêm nhiều căn khác loại vào lịch.</span>
                </div>
                <div className="flex items-center gap-2">
                  <select value={onsiteBooking.selectedRoomTypeId} onChange={(event) => updateBooking({ selectedRoomTypeId: event.target.value })} className="text-xs rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3 min-w-[190px]">
                    <option value="">Tất cả loại homestay</option>
                    {roomTypes.filter((type) => type.trang_thai !== 'ngung_kinh_doanh').map((roomType) => <option key={roomType.id} value={roomType.id}>{roomType.name}</option>)}
                  </select>
                  <span className="text-[10px] font-bold text-primary whitespace-nowrap">{onsiteAvailableCans.length} căn trống</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-1">
                {(!onsiteBooking.checkIn || !onsiteBooking.checkOut) ? (
                  <div className="md:col-span-2 text-center py-6 border border-dashed border-outline-variant/50 rounded-xl text-on-surface-variant">
                    Chọn ngày nhận và ngày trả để xem toàn bộ căn homestay còn trống.
                  </div>
                ) : onsiteAvailableCans.length === 0 ? (
                  <div className="md:col-span-2 text-center py-6 border border-dashed border-outline-variant/50 rounded-xl text-on-surface-variant">
                    Không còn căn homestay nào trống trong khoảng ngày này.
                  </div>
                ) : (
                  onsiteAvailableCans.map((item) => (
                    <div key={item.can.id} className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-3 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-extrabold text-on-surface flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[17px] text-primary">meeting_room</span>
                            Căn {item.can.ten_can}
                          </div>
                          <div className="text-[10px] text-on-surface-variant mt-0.5">{item.type.name} · {onsiteBooking.totals.nights} đêm</div>
                        </div>
                        <span className="font-bold text-primary whitespace-nowrap">{item.priceObj.grandTotal.toLocaleString('vi-VN')}đ</span>
                      </div>
                      <button type="button" onClick={() => onAddCan(item.type, item.can, item.priceObj)} disabled={item.isInCart} className="w-full rounded-lg border border-primary text-primary hover:bg-primary/10 disabled:opacity-50 disabled:cursor-not-allowed py-2 px-2 font-bold text-[10px] flex items-center justify-center gap-1">
                        <span className="material-symbols-outlined text-[15px]">{item.isInCart ? 'check' : 'event_note'}</span>
                        {item.isInCart ? 'Đã trong lịch' : 'Thêm vào lịch'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className={`bg-surface-container-lowest border-2 ${onsiteBooking.cart.length > 0 ? 'border-primary/50' : 'border-outline-variant/30'} rounded-2xl p-4 shadow-sm lg:sticky lg:top-4`}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="font-extrabold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">event_note</span>
                  Lên lịch đặt homestay
                </span>
                <span className="text-[10px] text-on-surface-variant block mt-1">Các căn trong lịch sẽ lưu chung 1 đơn.</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary text-on-primary text-[10px] font-bold">{onsiteBooking.cart.length} căn</span>
            </div>
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {onsiteBooking.cart.length === 0 ? (
                <div className="text-center py-5 border border-dashed border-outline-variant/50 rounded-xl text-on-surface-variant">
                  Chưa có căn nào. Chọn ngày, chọn căn trống rồi thêm vào lịch.
                </div>
              ) : (
                onsiteBooking.cart.map((item, index) => (
                  <div key={`${item.can_homestay_id}-${index}`} className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low border border-outline-variant/30 rounded-xl px-3 py-2">
                    <label className="flex items-start gap-2 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={item.selected !== false}
                        onChange={(event) => {
                          setOnsiteBooking((prev) => {
                            const newCart = [...prev.cart];
                            newCart[index].selected = event.target.checked;
                            return { ...prev, cart: newCart };
                          });
                        }}
                        className="mt-1 rounded border-outline-variant text-primary focus:ring-primary"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-on-surface flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-primary">meeting_room</span>
                          Căn {item.ten_can}
                        </div>
                        <div className="text-[10px] text-on-surface-variant">
                          {item.ten_loai} · {item.so_dem} đêm
                          {(item.weekendSurchargeTotal > 0 || item.holidaySurchargeTotal > 0) && (
                            <span className="block mt-0.5 font-semibold text-secondary">
                              +{(item.weekendSurchargeTotal + item.holidaySurchargeTotal).toLocaleString('vi-VN')}đ phụ phí
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-primary">{item.thanh_tien.toLocaleString('vi-VN')}đ</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOnsiteBooking((prev) => {
                            const newCart = [...prev.cart];
                            newCart.splice(index, 1);
                            return { ...prev, cart: newCart };
                          });
                        }}
                        className="p-1.5 text-error hover:bg-error-container/20 rounded-lg transition-all"
                        title="Xóa"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {onsiteBooking.cart.length > 0 && onsiteBooking.totals && (
          <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4 space-y-2 text-xs">
            <h4 className="font-bold text-on-surface mb-3">Chi tiết tiền thanh toán</h4>
            <div className="flex justify-between items-center text-on-surface-variant">
              <span>Tiền gốc ({selectedCartCount} căn)</span>
              <span>{onsiteBooking.totals.baseSum?.toLocaleString('vi-VN')}đ</span>
            </div>
            {onsiteBooking.totals.weekendSurcharge > 0 && (
              <div className="flex justify-between items-center text-on-surface-variant">
                <span>Phụ thu cuối tuần</span>
                <span>+{onsiteBooking.totals.weekendSurcharge.toLocaleString('vi-VN')}đ</span>
              </div>
            )}
            {onsiteBooking.totals.holidaySurcharge > 0 && (
              <div className="flex justify-between items-center text-on-surface-variant">
                <span>Phụ thu ngày lễ</span>
                <span>+{onsiteBooking.totals.holidaySurcharge.toLocaleString('vi-VN')}đ</span>
              </div>
            )}
            {onsiteBooking.totals.discount > 0 && (
              <div className="flex justify-between items-center text-primary font-bold">
                <span>Giảm giá (Coupon)</span>
                <span>-{onsiteBooking.totals.discount.toLocaleString('vi-VN')}đ</span>
              </div>
            )}
            {(onsiteBooking.totals.vatAmount || 0) > 0 && (
              <div className="flex justify-between items-center text-secondary font-bold">
                <span>VAT 8%</span>
                <span>+{onsiteBooking.totals.vatAmount.toLocaleString('vi-VN')}đ</span>
              </div>
            )}
            <div className="pt-2 border-t border-outline-variant/20 flex justify-between items-center">
              <span className="font-extrabold text-on-surface">Tổng tiền</span>
              <span className="font-extrabold text-primary text-sm">{onsiteBooking.totals.grandTotal?.toLocaleString('vi-VN')}đ</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Số đêm</label>
            <input type="number" readOnly value={onsiteBooking.totals.nights || 0} className="rounded-xl border border-outline-variant/50 bg-surface-container-low text-on-surface-variant py-2 px-3 cursor-not-allowed" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Tỷ lệ cọc (%) *</label>
            <input
              type="number"
              required
              min="0"
              max="100"
              value={onsiteBooking.depositPct}
              onChange={(event) => {
                const value = event.target.value === '' ? 0 : Number(event.target.value);
                updateBooking({ depositPct: Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0)) });
              }}
              className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Tiền đặt cọc (đ) *</label>
            <input
              type="number"
              required
              value={onsiteBooking.depositPaid}
              onChange={(event) => {
                const val = Number(event.target.value);
                const grandTotal = onsiteBooking.totals.grandTotal;
                const pct = grandTotal > 0 ? Math.min(100, Math.max(0, Math.round((val / grandTotal) * 100))) : 0;
                updateBooking({ depositPaid: val, depositPct: pct });
              }}
              className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-on-surface-variant">Tổng tiền (đ) *</label>
            <input type="number" readOnly value={onsiteBooking.totals.grandTotal || 0} className="rounded-xl border border-outline-variant/50 bg-surface-container-low focus:border-primary focus:ring-primary py-2 px-3 font-bold" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-semibold text-on-surface-variant">Yêu cầu đặc biệt / Ghi chú</label>
          <textarea rows="2" value={onsiteBooking.notes} onChange={(event) => updateBooking({ notes: event.target.value })} className="rounded-xl border border-outline-variant/50 bg-surface focus:border-primary focus:ring-primary py-2 px-3" placeholder="Ví dụ: ưu tiên căn gần nhau, check-in muộn..."></textarea>
        </div>

        <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/20">
          <button type="button" onClick={onCancel} disabled={isSubmitting} className="px-5 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed">
            Hủy bỏ
          </button>
          <button type="submit" disabled={isSubmitting} className="min-w-[190px] px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-90 transition-opacity font-bold shadow-sm shadow-primary/20 disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2">
            {isSubmitting && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
            {isSubmitting ? 'Đang tạo đơn...' : 'Tạo đơn đặt homestay'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OnsiteBooking;
