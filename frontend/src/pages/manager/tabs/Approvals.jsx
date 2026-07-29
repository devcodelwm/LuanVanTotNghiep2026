import { useState } from 'react';
import CalendarMonth from '../../../components/calendar/CalendarMonth';

const statusOptions = [
  ['all', 'Tất cả trạng thái'],
  ['Đã xác nhận', 'Đã xác nhận'],
  ['Hoàn thành', 'Hoàn thành'],
  ['Thanh toán thất bại', 'Thanh toán thất bại'],
  ['Đang yêu cầu hủy đơn', 'Đang yêu cầu hủy đơn'],
  ['Đã hủy (Hoàn cọc)', 'Đã hủy (Hoàn cọc)'],
  ['Đã hủy (Không hoàn cọc)', 'Đã hủy (Không hoàn cọc)']
];

const getBookingBadgeClass = (status = '') => {
  if (status === 'Đã xác nhận') return 'bg-green-50 text-green-700 border border-green-200';
  if (status === 'Hoàn thành') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (status === 'Thanh toán thất bại') return 'bg-red-50 text-red-700 border border-red-200';
  if (status === 'Đang yêu cầu hủy đơn') return 'bg-orange-50 text-orange-700 border border-orange-200 font-extrabold';
  if (status.includes('Đã hủy')) return 'bg-red-50 text-red-700 border border-red-200';
  return 'bg-surface-container text-on-surface-variant';
};

const getCheckInDateKey = (booking) => {
  const value = String(booking?.checkIn || booking?.checkin || booking?.ngay_nhan || '').trim();
  const isoMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const vietnameseMatch = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (vietnameseMatch) return `${vietnameseMatch[3]}-${vietnameseMatch[2].padStart(2, '0')}-${vietnameseMatch[1].padStart(2, '0')}`;
  return '';
};

const formatFilterDate = (value) => {
  if (!value) return 'dd/mm/yyyy';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
};

const Approvals = ({
  bookings,
  filteredBookings,
  bookingQuery,
  bookingStatusFilter,
  onQueryChange,
  onStatusFilterChange,
  onApproveCancelRequest,
  onCancelBookingByHost,
  onViewBooking,
  onEditBooking,
  canEditBooking,
  formatDateStr
}) => {
  const [checkInFilter, setCheckInFilter] = useState('');
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [datePickerBaseDate, setDatePickerBaseDate] = useState(() => new Date());
  const visibleBookings = [...filteredBookings]
    .filter((booking) => !checkInFilter || getCheckInDateKey(booking) >= checkInFilter)
    .sort((a, b) => getCheckInDateKey(a).localeCompare(getCheckInDateKey(b)));

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-wrap gap-3 items-end shadow-sm select-none">
        <div className="relative flex-grow max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          <input
            type="text"
            value={bookingQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm tên, số điện thoại, mã đơn, căn..."
            className="w-full h-[38px] pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0"
          />
        </div>

        <select
          value={bookingStatusFilter}
          onChange={(event) => onStatusFilterChange(event.target.value)}
          className="h-[38px] text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3 min-w-[150px]"
        >
          {statusOptions.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <div className="relative text-[10px] font-bold leading-none text-on-surface-variant">
          <span>Check-in từ ngày</span>
          <button type="button" onClick={() => setIsDatePickerOpen((open) => !open)} className="mt-1 flex h-[38px] min-w-[140px] items-center justify-between gap-3 rounded-xl border border-outline-variant bg-transparent px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary">
            <span>{formatFilterDate(checkInFilter)}</span>
            <span className="material-symbols-outlined text-base text-on-surface-variant">calendar_month</span>
          </button>
          {isDatePickerOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-[290px] rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-xl">
              <CalendarMonth
                baseDate={datePickerBaseDate}
                showNavigation
                onPreviousMonth={() => setDatePickerBaseDate((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
                onNextMonth={() => setDatePickerBaseDate((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
                getDayState={(date) => {
                  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                  return { className: key === checkInFilter ? 'cal-day-btn bg-primary text-on-primary font-extrabold' : 'cal-day-btn hover:bg-surface-container' };
                }}
                onDayClick={(date) => {
                  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                  setCheckInFilter(key);
                  setIsDatePickerOpen(false);
                }}
                rootClassName="select-none"
                headerClassName="mb-3 flex items-center justify-between text-center"
                monthLabelClassName="text-sm font-extrabold text-on-surface"
                weekdaysClassName="mb-2 grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70"
                gridClassName="grid grid-cols-7 gap-y-1 text-center"
                navButtonClassName="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-container"
              />
            </div>
          )}
        </div>

        {checkInFilter && (
          <button type="button" onClick={() => setCheckInFilter('')} className="self-end rounded-xl border border-outline-variant px-3 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container">
            Xóa ngày
          </button>
        )}

        <span className="ml-auto text-[10px] text-on-surface-variant font-bold">
          Hiển thị {visibleBookings.length} / {bookings.length} đơn hàng
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Khách hàng</th>
                <th className="p-4">Căn hộ / Mã đơn</th>
                <th className="p-4">Thời gian</th>
                <th className="p-4">Đặt cọc / Tổng đơn</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {visibleBookings.map((booking, index) => {
                const details = booking.chi_tiet_don_dat || [];
                const canCodes = details.map((detail) => detail.ten_can).join(', ') || 'Chưa gán';
                const badgeClass = getBookingBadgeClass(booking.status);

                return (
                  <tr key={booking.code || index} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-on-surface">{booking.customerName}</div>
                      <div className="text-[10px] text-on-surface-variant/70 mt-0.5 font-medium">{booking.userEmail}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-primary">{canCodes}</div>
                      <div className="text-[10px] text-on-surface-variant/70 mt-0.5 font-medium">Mã: <strong>{booking.code}</strong></div>
                    </td>
                    <td className="p-4">
                      <div>{formatDateStr(booking.checkIn)} đến {formatDateStr(booking.checkOut)}</div>
                      <div className="text-[10px] text-on-surface-variant/70 mt-0.5 font-medium">{booking.nights} đêm · {booking.guests} khách</div>
                    </td>
                    <td className="p-4 font-bold text-primary">
                      <div>{(booking.depositPaid || 0).toLocaleString('vi-VN')}đ</div>
                      <div className="text-[10px] text-on-surface-variant/70 mt-0.5 font-medium">Tổng: {(booking.totalPrice || 0).toLocaleString('vi-VN')}đ</div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>{booking.status}</span>
                      {booking.is_onsite && (
                        <div className="text-[10px] text-outline-variant mt-1 italic font-semibold">Đặt tại chỗ</div>
                      )}
                      {booking.status === 'Đang yêu cầu hủy đơn' && booking.refundInfo && (
                        <div className="text-[9px] text-amber-800 mt-1 max-w-[160px] italic leading-tight font-medium bg-amber-50 p-1 rounded">{booking.refundInfo}</div>
                      )}
                      {booking.status.includes('Đã hủy') && booking.refundInfo && (
                        <div className="text-[10px] text-gray-500 mt-1 italic font-medium">
                          {booking.refundInfo.includes('chủ động hủy') ? 'Hủy do quản lý chủ động' : 'Hủy do yêu cầu của khách'}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-right select-none">
                      <div className="flex justify-end gap-1.5">
                        {booking.status === 'Đang yêu cầu hủy đơn' && (
                          <button
                            type="button"
                            onClick={() => onApproveCancelRequest(booking.userEmail, booking.userBookingIndex, booking.code)}
                            className="px-2.5 py-1.5 bg-primary text-on-primary hover:opacity-90 rounded-xl transition-all text-[9px] font-extrabold"
                          >
                            Duyệt hủy
                          </button>
                        )}

                        {booking.status === 'Đã xác nhận' && (
                          <button
                            type="button"
                            onClick={() => onCancelBookingByHost(booking.userEmail, booking.userBookingIndex, booking.code)}
                            className="p-1.5 border border-outline-variant hover:border-red-600 rounded-xl transition-all"
                            title="Hủy đơn"
                          >
                            <span className="material-symbols-outlined text-[16px] text-red-600 font-bold">cancel</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onViewBooking(booking)}
                          className="p-1.5 border border-outline-variant hover:border-secondary hover:text-secondary rounded-xl transition-all"
                          title="Xem chi tiết"
                        >
                          <span className="material-symbols-outlined text-[16px]">visibility</span>
                        </button>
                        {(!canEditBooking || canEditBooking(booking)) && (
                          <button
                            type="button"
                            onClick={() => onEditBooking(booking)}
                            className="p-1.5 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all"
                            title="Sửa đơn"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Approvals;
