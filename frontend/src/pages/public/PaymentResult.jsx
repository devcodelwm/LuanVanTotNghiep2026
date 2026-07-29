import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { bookingService, paymentService } from '../../services';

const resultContent = {
  success: {
    icon: 'check_circle',
    title: 'SePay đã tiếp nhận thanh toán',
    message: 'Hệ thống đang đối chiếu giao dịch qua IPN. Trạng thái đơn sẽ được cập nhật tự động.'
  },
  cancelled: {
    icon: 'cancel',
    title: 'Bạn đã hủy thanh toán',
    message: 'Giao dịch đã được hủy. Ngày đặt căn đã được giải phóng.'
  },
  error: {
    icon: 'error',
    title: 'Thanh toán chưa thành công',
    message: 'SePay không thể hoàn tất giao dịch. Vui lòng thử lại hoặc kiểm tra thông tin thanh toán.'
  }
};

const PaymentResult = () => {
  const [params] = useSearchParams();
  const status = params.get('status') || 'error';
  const bookingCode = params.get('booking');
  const content = resultContent[status] || resultContent.error;
  const [reconciliation, setReconciliation] = useState(
    status === 'success' ? { state: 'checking', depositPaid: 0 } : { state: status, depositPaid: 0 }
  );

  useEffect(() => {
    if (status !== 'cancelled' || !bookingCode) return undefined;

    const markCancelledPaymentFailed = async () => {
      try {
        await paymentService.markSePayPaymentFailed(bookingCode);
        bookingService.markLocalBookingPaymentFailed(bookingCode);
      } catch (error) {
        console.warn('Could not mark cancelled SePay payment:', error);
      }
    };

    markCancelledPaymentFailed();
    return undefined;
  }, [bookingCode, status]);

  useEffect(() => {
    if (status !== 'error' || !bookingCode) return undefined;

    paymentService.markSePayPaymentFailed(bookingCode).catch((error) => {
      console.warn('Could not mark failed SePay payment:', error);
    });
    return undefined;
  }, [bookingCode, status]);

  useEffect(() => {
    if (status !== 'success' || !bookingCode) return undefined;

    let active = true;
    let timer;
    let attempts = 0;

    const checkPayment = async () => {
      attempts += 1;
      try {
        const result = await paymentService.reconcileSePayPayment(bookingCode);
        if (!active) return;
        if (result?.paid) {
          setReconciliation({ state: 'paid', depositPaid: Number(result.depositPaid || 0) });
          return;
        }
      } catch (error) {
        console.warn('Could not reconcile SePay payment:', error);
      }

      if (active && attempts < 6) {
        timer = window.setTimeout(checkPayment, 1500);
      } else if (active) {
        setReconciliation({ state: 'checking', depositPaid: 0 });
      }
    };

    checkPayment();
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [bookingCode, status]);

  const resultMessage = reconciliation.state === 'paid'
    ? `Đã xác nhận thanh toán cọc ${reconciliation.depositPaid.toLocaleString('vi-VN')}đ. Đơn đã được cập nhật.`
    : content.message;

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-container-lowest p-6">
      <section className="w-full max-w-lg rounded-3xl border border-outline-variant bg-surface p-8 text-center shadow-lg">
        <span className="material-symbols-outlined text-6xl text-primary">{content.icon}</span>
        <h1 className="mt-4 text-2xl font-black text-on-surface">{content.title}</h1>
        {bookingCode && <p className="mt-2 text-sm font-bold text-primary">Mã đơn: {bookingCode}</p>}
        {status === 'success' && reconciliation.state === 'checking' && (
          <span className="material-symbols-outlined mt-3 animate-spin text-2xl text-primary">progress_activity</span>
        )}
        <p className="mt-3 text-sm leading-6 text-on-surface-variant">{resultMessage}</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link to="/" className="rounded-xl border border-outline-variant px-5 py-2.5 text-sm font-bold text-on-surface">Trang chủ</Link>
          <Link to="/bookings" className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary">Xem đơn</Link>
        </div>
      </section>
    </main>
  );
};

export default PaymentResult;
