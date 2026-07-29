import NationalityField from '../../../components/ui/NationalityField';

const bookingStatusOptions = [
  'Đã xác nhận',
  'Thanh toán thất bại',
  'Hoàn thành',
  'Đang yêu cầu hủy đơn',
  'Đã hủy (Hoàn cọc)',
  'Đã hủy (Không hoàn cọc)'
];

const BookingEditModal = ({
  bookingEditModal,
  setBookingEditModal,
  onSubmit,
  bookings,
  maintenances,
  roomTypes,
  coupons,
  isCancelledEditBooking,
  toEditStayDateTime,
  getEditableAvailableCans,
  onEditDateClick,
  onCanSelectChange,
  recalculateBookingTotals
}) => {
  if (!bookingEditModal.show || !bookingEditModal.data) return null;

  const data = bookingEditModal.data;
  const closeModal = () => setBookingEditModal({ show: false, data: null });
  const formatLocalInputDate = (value) => {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  const parseLocalInputDate = (value) => {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    date.setHours(0, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const updateData = (partial) => {
    setBookingEditModal((prev) => ({ ...prev, data: { ...prev.data, ...partial } }));
  };

  const updateAndRecalculate = (partial, depositFieldChanged = null) => {
    setBookingEditModal((prev) => {
      let newData = { ...prev.data, ...partial };
      newData = recalculateBookingTotals(newData, depositFieldChanged);
      return { ...prev, data: newData };
    });
  };

  const shiftCalendarMonth = (offset) => {
    setBookingEditModal((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        editCalBaseDate: new Date(
          prev.data.editCalBaseDate.getFullYear(),
          prev.data.editCalBaseDate.getMonth() + offset,
          1
        )
      }
    }));
  };

  const renderEditCalendarDays = () => {
    const year = data.editCalBaseDate?.getFullYear() || new Date().getFullYear();
    const month = data.editCalBaseDate?.getMonth() || new Date().getMonth();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const lastDay = new Date(year, month + 1, 0).getDate();

    const checkInTime = data.editCheckIn?.getTime();
    const checkOutTime = data.editCheckOut?.getTime();
    const currentCanIds = (data.draftDetails || []).map((detail) => String(detail.can_homestay_id));
    const busyDates = {};
    const bookedStartDates = new Set();

    bookings.forEach((booking) => {
      if (isCancelledEditBooking(booking.status)) return;
      const bookingCode = booking.code || booking.ma_don;
      const currentCode = data.code || data.ma_don;
      if ((currentCode && bookingCode && String(bookingCode) === String(currentCode))
        || (booking.userEmail === data.userEmail && Number(booking.userBookingIndex) === Number(data.userBookingIndex))) return;

      const bookingStart = toEditStayDateTime(booking.checkIn || booking.checkin, 'checkin');
      const bookingEnd = toEditStayDateTime(booking.checkOut || booking.checkout, 'checkout');
      if (!bookingStart || !bookingEnd) return;

      let usesCurrentRoom = false;
      (Array.isArray(booking.chi_tiet_don_dat) ? booking.chi_tiet_don_dat : [booking]).forEach((detail) => {
        if (detail && currentCanIds.includes(String(detail.can_homestay_id ?? detail.canId ?? detail.id))) {
          usesCurrentRoom = true;
        }
      });

      if (usesCurrentRoom) {
        const cursor = new Date(bookingStart);
        cursor.setHours(0, 0, 0, 0);
        const endDate = new Date(bookingEnd);
        endDate.setHours(0, 0, 0, 0);
        bookedStartDates.add(cursor.getTime());
        while (cursor < endDate) {
          busyDates[cursor.getTime()] = 'booked';
          cursor.setDate(cursor.getDate() + 1);
        }
      }
    });

    maintenances.forEach((maintenance) => {
      if (maintenance.trang_thai === 'hoan_thanh') return;
      if (currentCanIds.includes(String(maintenance.can_homestay_id))) {
        const maintenanceStart = toEditStayDateTime(maintenance.ngay_bat_dau, 'checkin');
        const maintenanceEnd = toEditStayDateTime(maintenance.ngay_ket_thuc, 'checkout');
        if (maintenanceStart && maintenanceEnd) {
          const cursor = new Date(maintenanceStart);
          cursor.setHours(0, 0, 0, 0);
          const endDate = new Date(maintenanceEnd);
          endDate.setHours(0, 0, 0, 0);
          while (cursor < endDate) {
            busyDates[cursor.getTime()] = 'maintenance';
            cursor.setDate(cursor.getDate() + 1);
          }
        }
      }
    });

    const days = Array(offset).fill(null);
    for (let day = 1; day <= lastDay; day += 1) days.push(day);

    return days.map((day, index) => {
      if (!day) return <div key={index}></div>;

      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      const timeVal = date.getTime();
      const isPast = timeVal < today.getTime();
      const isSelected = timeVal === checkInTime || timeVal === checkOutTime;
      const inRange = checkInTime && checkOutTime && timeVal > checkInTime && timeVal < checkOutTime;
      const status = busyDates[timeVal];
      const canUseAsCheckout = status === 'booked'
        && Boolean(checkInTime && timeVal > checkInTime && bookedStartDates.has(timeVal));

      let cls = 'cal-day-btn ';
      if (isPast) {
        cls += 'disabled opacity-40 text-on-surface-variant cursor-not-allowed pointer-events-none ';
      } else if (status === 'booked' && !canUseAsCheckout) {
        cls += 'disabled booked-date cursor-not-allowed ';
      } else if (status === 'maintenance') {
        cls += 'disabled maintenance-date cursor-not-allowed ';
      } else if (isSelected) {
        cls += 'selected ';
      } else if (inRange) {
        cls += 'in-range ';
      }

      return (
        <div
          key={index}
          onClick={() => !isPast && (status !== 'booked' || canUseAsCheckout) && onEditDateClick(timeVal)}
          className={cls}
          title={status === 'booked' ? 'Đã có khách đặt' : status === 'maintenance' ? 'Đang bảo trì' : ''}
        >
          {day}
        </div>
      );
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[650px] max-w-[90vw] animate-scaleUp text-left flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
          <h3 className="font-bold text-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">edit_note</span>
            Chỉnh sửa đơn đặt phòng
          </h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Tên khách hàng *</label>
              <input type="text" required readOnly value={data.customerName || ''} className="rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant cursor-not-allowed py-2 px-3" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Số điện thoại *</label>
              <input type="text" required readOnly value={data.customerPhone || ''} className="rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant cursor-not-allowed py-2 px-3" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Email liên hệ *</label>
              <input type="email" required readOnly value={data.customerEmail || ''} className="rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant cursor-not-allowed py-2 px-3" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Tài khoản lưu trữ *</label>
              <input type="email" required disabled value={data.userEmail || ''} className="rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant/70 cursor-not-allowed py-2 px-3" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Ngày nhận phòng *</label>
              <input
                type="date"
                value={formatLocalInputDate(data.editCheckIn)}
                min={formatLocalInputDate(new Date())}
                onChange={(event) => {
                  const nextCheckIn = parseLocalInputDate(event.target.value);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  if (nextCheckIn && nextCheckIn < today) return;
                  const nextCheckOut = nextCheckIn && data.editCheckOut && data.editCheckOut <= nextCheckIn ? null : data.editCheckOut;
                  updateAndRecalculate({
                    editCheckIn: nextCheckIn,
                    editCheckOut: nextCheckOut,
                    editCalBaseDate: nextCheckIn ? new Date(nextCheckIn.getFullYear(), nextCheckIn.getMonth(), 1) : data.editCalBaseDate
                  });
                }}
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Ngày trả phòng *</label>
              <input
                type="date"
                value={formatLocalInputDate(data.editCheckOut)}
                min={formatLocalInputDate(new Date())}
                onChange={(event) => {
                  const nextCheckOut = parseLocalInputDate(event.target.value);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  if (nextCheckOut && nextCheckOut < today) return;
                  updateAndRecalculate({ editCheckOut: nextCheckOut });
                }}
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3"
              />
            </div>
          </div>

          <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-4">
            <div className="flex justify-between items-center mb-3">
              <span className="font-bold text-on-surface-variant text-xs">Chọn khoảng thời gian đặt phòng:</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => shiftCalendarMonth(-1)} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                </button>
                <span className="font-bold text-on-surface text-[11px] self-center">
                  Tháng {data.editCalBaseDate?.getMonth() + 1} {data.editCalBaseDate?.getFullYear()}
                </span>
                <button type="button" onClick={() => shiftCalendarMonth(1)} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
            </div>
            <div className="w-full">
              <div className="grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2">
                <div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div>CN</div>
              </div>
              <div className="grid grid-cols-7 gap-y-1 justify-items-center text-center">
                {renderEditCalendarDays()}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label className="font-bold text-on-surface-variant text-xs block">Danh sách căn vật lý đã gán:</label>
            <div className="space-y-2">
              {(data.draftDetails || []).map((detail, detailIndex) => {
                const usedIds = new Set((data.draftDetails || [])
                  .filter((_, otherIndex) => otherIndex !== detailIndex)
                  .map((item) => String(item.can_homestay_id)));

                const options = getEditableAvailableCans(detail.loai_homestay_id, data.editCheckIn, data.editCheckOut, data)
                  .filter((can) => !usedIds.has(String(can.id)) || String(can.id) === String(detail.can_homestay_id));

                return (
                  <div key={detailIndex} className="flex items-center justify-between bg-surface-container-lowest border border-outline-variant/30 px-4 py-3 rounded-2xl shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-xl shrink-0">meeting_room</span>
                      <div>
                        <div className="font-bold text-on-surface text-xs">Căn {detail.ten_can}</div>
                        <div className="text-[10px] text-on-surface-variant/80 mt-0.5">
                          {detail.ten_loai} - {((roomTypes.find((roomType) => String(roomType.id) === String(detail.loai_homestay_id))?.price) || detail.gia_goc_mot_dem || detail.don_gia || 0).toLocaleString('vi-VN')}đ
                        </div>
                      </div>
                    </div>
                    <select
                      value={detail.can_homestay_id}
                      onChange={(event) => onCanSelectChange(detailIndex, event.target.value)}
                      className="min-w-[150px] rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3 text-xs font-bold text-primary"
                    >
                      {options.length === 0 ? (
                        <option value="">Không có căn trống</option>
                      ) : (
                        options.map((can) => (
                          <option key={can.id} value={can.id}>{can.ten_can}</option>
                        ))
                      )}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Số tiền còn lại (đ)</label>
              <input
                type="number"
                readOnly
                value={Math.max(0, Number(data.totalPrice || 0) - Number(data.depositPaid || 0))}
                className="rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant py-2 px-3 cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Số đêm (Tự tính)</label>
              <input type="number" readOnly value={data.nights || 1} className="rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant py-2 px-3 cursor-not-allowed" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Tỷ lệ đặt cọc (%)</label>
              <input
                type="number"
                required
                min="0"
                max="100"
                value={data.depositPct || 0}
                onChange={(event) => updateAndRecalculate({ depositPct: event.target.value }, 'pct')}
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Tiền đặt cọc (đ)</label>
              <input
                type="number"
                required
                value={data.depositPaid || 0}
                onChange={(event) => updateAndRecalculate({ depositPaid: event.target.value }, 'paid')}
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Tổng số tiền (đ)</label>
              <input
                type="number"
                required
                value={data.totalPrice || 0}
                onChange={(event) => updateData({ totalPrice: event.target.value })}
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <NationalityField value={data.nationality || 'Việt Nam'} onChange={(value) => updateData({ nationality: value })} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Trạng thái đơn phòng *</label>
              <select value={data.status || 'Đã xác nhận'} onChange={(event) => updateData({ status: event.target.value })} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3">
                {bookingStatusOptions.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-xs">
            <label className="font-semibold text-on-surface-variant">Ghi chú bổ sung</label>
            <textarea rows="3" value={data.notes || ''} onChange={(event) => updateData({ notes: event.target.value })} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3" placeholder="Yêu cầu đặc biệt..."></textarea>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30 select-none">
            <button type="button" onClick={closeModal} className="px-5 py-2.5 border border-outline-variant rounded-xl text-xs font-semibold hover:bg-surface-container">
              Hủy bỏ
            </button>
            <button type="submit" className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-extrabold shadow-md hover:opacity-90 transition-opacity">
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingEditModal;
