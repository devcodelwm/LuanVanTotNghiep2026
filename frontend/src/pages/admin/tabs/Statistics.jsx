import { useMemo, useState } from 'react';
import { ManagerStatsCard, ManagerTable } from '../../../components/manager';

const formatMoney = (value) => `${Number(value || 0).toLocaleString('vi-VN')}đ`;
const formatNumber = (value) => Number(value || 0).toLocaleString('vi-VN');

const isCancelled = (status) => {
  const text = String(status || '').toLowerCase();
  return text.includes('hủy') || text.includes('huy') || text.includes('cancel');
};

const isCancelledWithoutRefund = (status) => {
  const text = String(status || '').toLowerCase();
  return text.includes('không hoàn cọc') || text.includes('khong hoan coc') || text.includes('not_refunded');
};

const getRevenueContribution = (booking) => {
  const status = String(booking?.status || '').toLowerCase();
  if (isSuccessful(status)) return Number(booking?.totalPrice || 0);
  if (isCancelledWithoutRefund(status)) return Number(booking?.depositPaid || 0);
  return 0;
};

const isSuccessful = (status) => ['đã xác nhận', 'hoàn thành'].includes(String(status || '').toLowerCase());

const getBookingDate = (booking) => String(
  booking?.createdAt || booking?.created_at || booking?.checkIn || booking?.checkin || ''
).slice(0, 10);

const getCouponCode = (booking) => String(
  booking?.couponCode || booking?.coupon_code || booking?.ma_giam_gia || booking?.discountCode || ''
).trim().toUpperCase();

const getNights = (booking) => {
  const start = new Date(booking?.checkIn || booking?.checkin);
  const end = new Date(booking?.checkOut || booking?.checkout);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
};

const getBookingRoomIds = (booking) => {
  const details = Array.isArray(booking?.chi_tiet_don_dat) ? booking.chi_tiet_don_dat : [];
  const ids = details.map((detail) => detail.can_homestay_id || detail.can_id || detail.canId).filter(Boolean);
  if (ids.length) return ids.map(String);
  return booking?.roomId || booking?.can_homestay_id ? [String(booking.roomId || booking.can_homestay_id)] : [];
};

const toLocalDate = (value) => {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const isRoomBookedOnDate = (booking, date) => {
  if (isCancelled(booking?.status)) return false;
  const start = toLocalDate(booking?.checkIn || booking?.checkin);
  const end = toLocalDate(booking?.checkOut || booking?.checkout);
  return Boolean(start && end && date >= start && date < end);
};

const toDateInputValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPeriodRange = (period, selectedDate) => {
  if (!selectedDate) return { fromDate: '', toDate: '' };
  const date = new Date(`${selectedDate}T00:00:00`);
  if (period === 'day') return { fromDate: selectedDate, toDate: selectedDate };

  if (period === 'week') {
    const mondayOffset = (date.getDay() + 6) % 7;
    const start = new Date(date);
    start.setDate(date.getDate() - mondayOffset);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { fromDate: toDateInputValue(start), toDate: toDateInputValue(end) };
  }

  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return { fromDate: toDateInputValue(start), toDate: toDateInputValue(end) };
};

const MiniBarChart = ({ data, money = false }) => {
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="flex h-52 items-end gap-2 border-b border-outline-variant/30 px-2 pb-1">
      {data.map((item) => (
        <div key={item.label} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
          <span className="hidden text-[10px] font-bold text-on-surface-variant group-hover:block">
            {money ? formatMoney(item.value) : formatNumber(item.value)}
          </span>
          <div className="w-full rounded-t-md bg-primary/80 transition-all group-hover:bg-primary" style={{ height: `${Math.max((item.value / max) * 160, item.value ? 8 : 2)}px` }} />
          <span className="max-w-full truncate text-[10px] font-bold text-on-surface-variant">{item.label}</span>
        </div>
      ))}
    </div>
  );
};

const RevenueLineChart = ({ data, highlightedMonth = null }) => {
  const width = 720;
  const height = 250;
  const padding = { top: 18, right: 18, bottom: 34, left: 92 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const max = Math.max(...data.map((item) => item.value), 1);
  const points = data.map((item, index) => ({
    ...item,
    x: padding.left + (index * chartWidth) / (data.length - 1),
    y: padding.top + chartHeight - (item.value / max) * chartHeight
  }));
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[620px] w-full" role="img" aria-label="Biểu đồ doanh thu theo 12 tháng">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding.top + chartHeight - ratio * chartHeight;
          return (
            <g key={ratio}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="stroke-outline-variant/30" strokeWidth="1" />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="fill-on-surface-variant text-[10px] font-bold">
                {formatMoney(max * ratio)}
              </text>
            </g>
          );
        })}
        <path d={path} fill="none" className="stroke-primary" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <g key={point.label} className="group">
            <circle
              cx={point.x}
              cy={point.y}
              r={index === highlightedMonth ? 9 : 5}
              className={index === highlightedMonth ? 'fill-[#0B1F3A] stroke-primary' : 'fill-surface-container-lowest stroke-primary'}
              strokeWidth="3"
            />
            <title>{`${point.label}: ${formatMoney(point.value)}`}</title>
            <text x={point.x} y={height - 10} textAnchor="middle" className="fill-on-surface-variant text-[10px] font-bold">{point.label}</text>
          </g>
        ))}
        <text x={padding.left - 8} y={padding.top + 4} textAnchor="end" className="fill-on-surface-variant text-[10px] font-bold">{formatMoney(max)}</text>
      </svg>
    </div>
  );
};

const Statistics = ({ stats, bookings = [], coupons = [], rooms = [], roomTypes = [], reviews = [] }) => {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(String(currentDate.getMonth() + 1).padStart(2, '0'));
  const [selectedYear, setSelectedYear] = useState(String(currentDate.getFullYear()));
  const highlightedMonth = Number(selectedYear) === currentDate.getFullYear() ? currentDate.getMonth() : null;
  const periodDate = `${selectedYear}-${selectedMonth}-01`;
  const { fromDate, toDate } = getPeriodRange('month', periodDate);
  const availableYears = Array.from({ length: 7 }, (_, index) => currentDate.getFullYear() - 3 + index);

  const report = useMemo(() => {
    const selectedBookings = bookings.filter((booking) => {
      const date = getBookingDate(booking);
      return (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
    });
    const successfulBookings = selectedBookings.filter((booking) => isSuccessful(String(booking.status || '').toLowerCase()));
    const cancelledBookings = selectedBookings.filter((booking) => isCancelled(booking.status));
    const retainedCancellationAmount = cancelledBookings
      .filter((booking) => isCancelledWithoutRefund(booking.status))
      .reduce((sum, booking) => sum + Number(booking.depositPaid || 0), 0);
    const revenue = selectedBookings.reduce((sum, booking) => sum + getRevenueContribution(booking), 0);
    const discount = successfulBookings.reduce((sum, booking) => sum + Number(booking.couponDiscount || booking.discount || 0), 0);
    const nights = successfulBookings.reduce((sum, booking) => sum + getNights(booking), 0);
    const couponUsage = selectedBookings.filter((booking) => getCouponCode(booking) && !isCancelled(booking.status));

    const monthly = {};
    selectedBookings.forEach((booking) => {
      const date = getBookingDate(booking);
      const contribution = getRevenueContribution(booking);
      if (!contribution) return;
      const key = date ? date.slice(0, 7) : 'Khác';
      monthly[key] = (monthly[key] || 0) + contribution;
    });

    const reportYear = String(periodDate || new Date().getFullYear()).slice(0, 4);
    const yearlyRevenue = Array.from({ length: 12 }, (_, monthIndex) => ({
      label: `T${monthIndex + 1}`,
      value: bookings
        .filter((booking) => getBookingDate(booking).startsWith(`${reportYear}-${String(monthIndex + 1).padStart(2, '0')}`))
        .reduce((sum, booking) => sum + getRevenueContribution(booking), 0)
    }));

    const typePerformance = roomTypes.map((type) => {
      const related = selectedBookings.filter((booking) => (
        booking.roomId === type.id || (booking.chi_tiet_don_dat || []).some((item) => String(item.loai_homestay_id || item.loai_id) === String(type.id))
      ));
      return {
        id: type.id,
        name: type.name || type.ten_loai || 'Chưa đặt tên',
        bookings: related.length,
        revenue: related.reduce((sum, booking) => sum + getRevenueContribution(booking), 0)
      };
    }).sort((a, b) => b.revenue - a.revenue);

    const reviewValues = reviews.map((review) => Number(review.rating || review.star || review.so_sao || 0)).filter(Boolean);
    const couponRows = coupons.map((coupon) => {
      const code = String(coupon.code || coupon.ma || '').trim().toUpperCase();
      const used = couponUsage.filter((booking) => getCouponCode(booking) === code);
      return { ...coupon, code, used: used.length, discount: used.reduce((sum, booking) => sum + Number(booking.couponDiscount || booking.discount || 0), 0) };
    }).sort((a, b) => b.used - a.used);

    const rangeStart = toLocalDate(fromDate);
    const rangeEnd = toLocalDate(toDate);
    const totalDays = rangeStart && rangeEnd ? Math.max(1, Math.round((rangeEnd - rangeStart) / 86400000) + 1) : 0;
    const activeRooms = rooms.filter((room) => room.trang_thai !== 'ngung_hoat_dong');
    const roomAvailability = activeRooms.map((room) => {
      let bookedNights = 0;
      for (let offset = 0; offset < totalDays; offset += 1) {
        const date = new Date(rangeStart);
        date.setDate(rangeStart.getDate() + offset);
        if (selectedBookings.some((booking) => getBookingRoomIds(booking).includes(String(room.id)) && isRoomBookedOnDate(booking, date))) bookedNights += 1;
      }
      return { id: room.id, name: room.ten_can || room.name || `Căn ${room.id}`, bookedNights, vacantNights: Math.max(0, totalDays - bookedNights) };
    }).sort((a, b) => b.vacantNights - a.vacantNights);

    const dailyAvailability = [];
    if (rangeStart && rangeEnd) {
      for (let date = new Date(rangeStart); date <= rangeEnd; date.setDate(date.getDate() + 1)) {
        const currentDate = new Date(date);
        const bookedRoomIds = new Set(selectedBookings.flatMap((booking) => isRoomBookedOnDate(booking, currentDate) ? getBookingRoomIds(booking) : []));
        dailyAvailability.push({
          date: toDateInputValue(currentDate),
          label: currentDate.getDate(),
          booked: bookedRoomIds.size,
          vacant: Math.max(0, activeRooms.length - bookedRoomIds.size)
        });
      }
    }
    const midpoint = Math.ceil(dailyAvailability.length / 2);
    const firstHalfVacant = dailyAvailability.slice(0, midpoint).reduce((sum, day) => sum + day.vacant, 0);
    const secondHalfVacant = dailyAvailability.slice(midpoint).reduce((sum, day) => sum + day.vacant, 0);
    const mostVacantDay = [...dailyAvailability].sort((a, b) => b.vacant - a.vacant)[0];

    return {
      selectedBookings,
      successfulBookings,
      cancelledBookings,
      revenue,
      retainedCancellationAmount,
      discount,
      nights,
      monthly: Object.entries(monthly).sort(([a], [b]) => a.localeCompare(b)).slice(-8).map(([label, value]) => ({ label: label === 'Khác' ? label : label.replace('-', '/'), value })),
      yearlyRevenue,
      typePerformance,
      couponRows,
      mostUsedCoupon: couponRows[0] || null,
      roomAvailability,
      dailyAvailability,
      mostVacantRoom: roomAvailability[0] || null,
      busiestRoom: [...roomAvailability].sort((a, b) => b.bookedNights - a.bookedNights)[0] || null,
      emptierPeriod: firstHalfVacant >= secondHalfVacant ? 'Đầu tháng' : 'Cuối tháng',
      firstHalfVacant,
      secondHalfVacant,
      mostVacantDay,
      couponUsage: couponUsage.length,
      cancelRate: selectedBookings.length ? (cancelledBookings.length / selectedBookings.length) * 100 : 0,
      averageOrder: successfulBookings.length ? revenue / successfulBookings.length : 0,
      averageNights: successfulBookings.length ? nights / successfulBookings.length : 0,
      averageRating: reviewValues.length ? reviewValues.reduce((sum, value) => sum + value, 0) / reviewValues.length : 0
    };
  }, [bookings, coupons, fromDate, periodDate, reviews, roomTypes, toDate]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-black text-on-surface">Báo cáo &amp; Thống kê</h2>
          <p className="mt-1 text-xs font-medium text-on-surface-variant">Theo dõi doanh thu và đơn đặt căn.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs font-bold text-on-surface-variant">Tháng<select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="mt-1 block rounded-md border border-outline-variant bg-transparent px-3 py-2 text-xs">{Array.from({ length: 12 }, (_, index) => { const month = String(index + 1).padStart(2, '0'); return <option key={month} value={month}>Tháng {index + 1}</option>; })}</select></label>
          <label className="text-xs font-bold text-on-surface-variant">Năm<select value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)} className="mt-1 block rounded-md border border-outline-variant bg-transparent px-3 py-2 text-xs">{availableYears.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ManagerStatsCard icon="monetization_on" tone="green" label="Tổng doanh thu" value={formatMoney(report.revenue)} helper={`${report.successfulBookings.length} đơn thành công · ${formatMoney(report.retainedCancellationAmount)} cọc hủy giữ lại`} />
        <ManagerStatsCard icon="receipt_long" tone="blue" label="Tổng số đơn" value={`${formatNumber(report.selectedBookings.length)} đơn`} helper={`${formatNumber(report.nights)} đêm lưu trú`} />
        <ManagerStatsCard icon="cancel" tone="red" label="Tỷ lệ hủy đơn" value={`${report.cancelRate.toFixed(1)}%`} helper={`${report.cancelledBookings.length} đơn bị hủy`} />
        <ManagerStatsCard icon="sell" tone="yellow" label="Mã giảm giá" value={`${report.couponUsage} lượt dùng`} helper={`Đã giảm ${formatMoney(report.discount)}`} />
      </div>

      <div>
        <section className="rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-on-surface"><span className="material-symbols-outlined text-base text-primary">monitoring</span>Doanh thu theo 12 tháng ({String(periodDate).slice(0, 4)})</h3>
          <RevenueLineChart data={report.yearlyRevenue} highlightedMonth={highlightedMonth} />
        </section>
      </div>

      <section className="rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-on-surface"><span className="material-symbols-outlined text-base text-primary">event_available</span>Phân tích căn trống trong kỳ</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-md bg-amber-50 p-4"><p className="text-[10px] font-bold uppercase text-amber-700">Căn trống nhiều nhất</p><p className="mt-2 text-lg font-black text-amber-900">{report.mostVacantRoom?.name || 'Chưa có dữ liệu'}</p><p className="mt-1 text-xs font-semibold text-amber-700">{report.mostVacantRoom ? `${report.mostVacantRoom.vacantNights} ngày trống` : '—'}</p></div>
          <div className="rounded-md bg-green-50 p-4"><p className="text-[10px] font-bold uppercase text-green-700">Căn chạy nhất</p><p className="mt-2 text-lg font-black text-green-900">{report.busiestRoom?.name || 'Chưa có dữ liệu'}</p><p className="mt-1 text-xs font-semibold text-green-700">{report.busiestRoom ? `${report.busiestRoom.bookedNights} ngày được đặt` : '—'}</p></div>
          <div className="rounded-md bg-blue-50 p-4"><p className="text-[10px] font-bold uppercase text-blue-700">Mã dùng nhiều nhất</p><p className="mt-2 text-lg font-black text-blue-900">{report.mostUsedCoupon?.code || 'Chưa có dữ liệu'}</p><p className="mt-1 text-xs font-semibold text-blue-700">{report.mostUsedCoupon ? `${report.mostUsedCoupon.used} lượt sử dụng` : '—'}</p></div>
        </div>

        <div className="mt-5 rounded-md border border-outline-variant/30 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-on-surface-variant">Lịch số căn còn trống mỗi ngày</p><div className="flex items-center gap-3 text-[10px] font-bold text-on-surface-variant"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-green-500" />Trống ít</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-yellow-400" />Trống vừa</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500" />Trống nhiều</span></div></div>
          {report.dailyAvailability.length ? (
            <div className="grid grid-cols-7 gap-2 sm:grid-cols-10 md:grid-cols-14">
              {report.dailyAvailability.map((day) => {
                const occupancyRatio = rooms.length ? day.booked / rooms.length : 0;
                const tileClass = occupancyRatio < 0.45 ? 'border-red-200 bg-red-50 text-red-800' : occupancyRatio < 0.75 ? 'border-yellow-200 bg-yellow-50 text-yellow-800' : 'border-green-200 bg-green-50 text-green-800';
                return <div key={day.date} title={`${day.date}: ${day.vacant} căn trống`} className={`rounded-md border p-2 text-center ${tileClass}`}><p className="text-xs font-black">{day.label}</p><p className="mt-1 text-[9px] font-bold">{day.vacant} trống</p></div>;
              })}
            </div>
          ) : <p className="py-8 text-center text-xs text-on-surface-variant">Chọn kỳ thống kê để xem lịch trống.</p>}
          {report.dailyAvailability.length > 1 && <p className="mt-4 text-xs font-bold text-on-surface-variant">{report.emptierPeriod} còn trống nhiều hơn: {report.emptierPeriod === 'Đầu tháng' ? report.firstHalfVacant : report.secondHalfVacant} lượt trống so với {report.emptierPeriod === 'Đầu tháng' ? report.secondHalfVacant : report.firstHalfVacant} lượt.</p>}
        </div>
      </section>

      <section className="rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-on-surface"><span className="material-symbols-outlined text-base text-primary">hotel</span>Hiệu suất theo loại căn</h3>
        <ManagerTable columns={[{ key: 'name', label: 'Tên loại căn' }, { key: 'bookings', label: 'Lượt đặt', className: 'text-center' }, { key: 'revenue', label: 'Doanh thu' }, { key: 'ratio', label: 'Tỷ lệ doanh thu' }]} rows={report.typePerformance} getRowKey={(row) => row.id} renderRow={(row) => { const ratio = report.revenue ? (row.revenue / report.revenue) * 100 : 0; return <tr key={row.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20"><td className="p-3 font-bold text-on-surface">{row.name}</td><td className="p-3 text-center font-bold">{row.bookings}</td><td className="p-3 font-extrabold text-primary">{formatMoney(row.revenue)}</td><td className="p-3"><div className="flex items-center gap-2"><div className="h-2 flex-grow overflow-hidden rounded-full bg-surface-container"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(ratio, 100)}%` }} /></div><span className="min-w-10 text-right text-[10px] font-bold">{ratio.toFixed(1)}%</span></div></td></tr>; }} />
      </section>

      <section className="rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-on-surface"><span className="material-symbols-outlined text-base text-primary">sell</span>Hiệu quả mã giảm giá</h3>
        <ManagerTable columns={[{ key: 'code', label: 'Mã giảm giá' }, { key: 'used', label: 'Lượt sử dụng', className: 'text-center' }, { key: 'discount', label: 'Tổng tiền đã giảm' }, { key: 'limit', label: 'Giới hạn' }]} rows={report.couponRows} getRowKey={(row) => row.code} renderRow={(row) => <tr key={row.code} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20"><td className="p-3 font-extrabold text-primary">{row.code || '—'}</td><td className="p-3 text-center font-bold">{row.used}</td><td className="p-3 font-bold">{formatMoney(row.discount)}</td><td className="p-3 text-on-surface-variant">{row.gioi_han_su_dung || 'Không giới hạn'}</td></tr>} emptyText="Chưa có mã giảm giá được sử dụng." />
      </section>
    </div>
  );
};

export default Statistics;
