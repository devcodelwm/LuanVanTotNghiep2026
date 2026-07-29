import { Link } from 'react-router-dom';
import { formatCurrencyVi } from '../../utils/price';

const BookingSuccess = ({ booking }) => {
  if (!booking) return null;

  return (
    <section className="mx-auto max-w-2xl rounded-lg border border-green-200 bg-green-50 p-6 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white">
        <span className="material-symbols-outlined text-3xl">check</span>
      </div>
      <h2 className="mt-4 text-xl font-extrabold text-green-900">Đặt căn thành công</h2>
      <p className="mt-2 text-sm font-medium text-green-800">Mã đơn của bạn là <strong>{booking.code}</strong>.</p>

      <div className="mt-5 rounded-lg bg-white p-4 text-left text-sm text-on-surface shadow-sm">
        <div className="flex justify-between"><span>Tổng tiền</span><strong>{formatCurrencyVi(booking.totalPrice)}</strong></div>
        <div className="mt-2 flex justify-between"><span>Đã đặt cọc ({booking.depositPct}%)</span><strong className="text-primary">{formatCurrencyVi(booking.depositPaid)}</strong></div>
        <div className="mt-2 flex justify-between"><span>Còn lại</span><strong>{formatCurrencyVi(Number(booking.totalPrice || 0) - Number(booking.depositPaid || 0))}</strong></div>
      </div>

      <div className="mt-5 rounded-lg border border-green-200 bg-white p-4 text-left text-sm text-green-900">
        <p><strong>Số tiền cọc cần chuyển:</strong> <span className="font-extrabold text-primary">{formatCurrencyVi(booking.depositPaid)}</span></p>
        <p className="mt-1"><strong>Nội dung chuyển khoản:</strong> {booking.code}</p>
      </div>

      <Link to="/bookings" className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-on-primary hover:opacity-90">
        Xem đơn đặt căn
      </Link>
    </section>
  );
};

export default BookingSuccess;
