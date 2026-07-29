import { formatDateVi } from '../../utils/date';
import { formatCurrencyVi } from '../../utils/price';

const getStatusBadgeClass = (status = '') => {
  const value = String(status || '').toLowerCase();
  if (value.includes('hoàn thành')) return 'bg-green-50 text-green-700 border-green-200';
  if (value.includes('xác nhận')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (value.includes('hủy') || value.includes('huy')) return 'bg-red-50 text-red-700 border-red-200';
  if (value.includes('thanh toán thất bại') || value.includes('thanh toan that bai')) return 'bg-red-50 text-red-700 border-red-200';
  if (value.includes('yêu cầu') || value.includes('yeu cau')) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
  return 'bg-surface-container text-on-surface-variant border-outline-variant';
};

const InfoRow = ({ icon, label, value, valueClassName = '' }) => (
  <div className="flex items-start gap-2 text-sm">
    <span className="material-symbols-outlined mt-0.5 text-[18px] text-on-surface-variant">{icon}</span>
    <div className="min-w-0">
      <span className="text-on-surface-variant">{label}: </span>
      <span className={`font-semibold text-on-surface ${valueClassName}`}>{value}</span>
    </div>
  </div>
);

const BookingCard = ({
  booking,
  index,
  canCancel = true,
  canReview = false,
  formatDate,
  onCancel,
  onReview
}) => {
  if (!booking) return null;

  const detailRows = Array.isArray(booking.chi_tiet_don_dat) ? booking.chi_tiet_don_dat : [];
  const statusText = String(booking.status || '');
  const statusLower = statusText.toLowerCase();
  const isCancelled = statusLower.includes('hủy') || statusLower.includes('huy');
  const isCancelRequested = statusLower.includes('yêu cầu hủy') || statusLower.includes('yeu cau huy');
  const isGroupedBooking =
    detailRows.length > 1 ||
    String(booking.roomId || '').toLowerCase() === 'cart' ||
    String(booking.roomName || '').toLowerCase().includes('gộp');

  const checkInDate = formatDate?.(booking.checkIn || booking.checkin) || formatDateVi(booking.checkIn || booking.checkin, 'Chưa rõ');
  const checkOutDate = formatDate?.(booking.checkOut || booking.checkout) || formatDateVi(booking.checkOut || booking.checkout, 'Chưa rõ');
  const roomCountText = detailRows.length > 0 ? `${detailRows.length} căn` : '1 căn';
  const nightText = booking.nights || detailRows[0]?.so_dem || 0;
  const remainingAmount = Number(booking.totalPrice || 0) - Number(booking.depositPaid || 0);
  const roomList = detailRows.length > 0
    ? detailRows.map((detail) => detail.ten_can || detail.ten_can).filter(Boolean)
    : [booking.roomName].filter(Boolean);

  const title = booking.roomName || 'Đơn đặt căn';
  const reviewLabel = booking.review ? 'Sửa đánh giá' : 'Đánh giá căn';
  const reviewDisabledLabel = 'Chưa thể đánh giá';
  const reviewButtonClass = canReview
    ? 'rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary/15'
    : 'rounded-full border border-outline-variant/50 bg-surface-container px-4 py-2 text-xs font-bold text-on-surface-variant disabled:cursor-not-allowed';
  const review = booking.review;
  const reviewStars = Number(review?.rating || review?.stars || 0);
  const safeReviewStars = Math.max(0, Math.min(5, reviewStars));
  const reviewImages = review?.images || (review?.image ? [review.image] : []);

  return (
    <article className="overflow-hidden rounded-[24px] border border-outline-variant/50 bg-surface-container-lowest shadow-sm">
      <div className="p-4 md:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold leading-tight text-on-surface">
                  {title}
                  {isGroupedBooking ? (
                    <span className="ml-2 text-base font-bold text-on-surface-variant">
                      ({roomCountText})
                    </span>
                  ) : null}
                </h3>
                <span className="text-sm text-on-surface-variant">- Mã đơn: {booking.code || 'HM-XXXXX'}</span>
              </div>
            </div>

            <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${getStatusBadgeClass(statusText)}`}>
              {statusText || 'Chưa rõ'}
            </span>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <InfoRow icon="meeting_room" label="Căn vật lý" value={`[${roomList.join(', ')}]`} valueClassName="text-primary" />
            <InfoRow icon="event" label="Thời gian" value={`${checkInDate} - ${checkOutDate} (${nightText} đêm)`} />
            <InfoRow icon="group" label="Số khách" value={`${booking.guests || 0} khách`} />
            <InfoRow icon="payments" label="Thanh toán" value={booking.paymentMethod || 'Chưa có'} />
            <InfoRow icon="person" label="Khách hàng" value={booking.customerName || 'Chưa có'} />
            <InfoRow icon="call" label="Điện thoại" value={booking.customerPhone || 'Chưa có'} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/30 pt-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <div>
                <span className="text-on-surface-variant">Tổng cộng: </span>
                <span className="font-extrabold text-on-surface">{formatCurrencyVi(booking.totalPrice)}</span>
              </div>
              <div>
                <span className="text-on-surface-variant">Đã đặt cọc ({booking.depositPct || 0}%): </span>
                <span className="font-extrabold text-primary">{formatCurrencyVi(booking.depositPaid)}</span>
              </div>
              <div>
                <span className="text-on-surface-variant">Còn lại: </span>
                <span className="font-extrabold text-on-surface">{formatCurrencyVi(remainingAmount)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {booking.reviewViolated ? (
                <div className="w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  Đánh giá của bạn vi phạm tiêu chuẩn cộng đồng và không thể đánh giá lại đơn này.
                </div>
              ) : null}
              {canCancel && !isCancelled && !isCancelRequested ? (
                <button
                  type="button"
                  onClick={() => onCancel?.(index)}
                  className="rounded-full border border-red-200 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                >
                  Hủy đặt căn
                </button>
              ) : null}
              {!booking.reviewViolated && !isCancelled ? (
                <button
                  type="button"
                  disabled={!canReview}
                  onClick={() => onReview?.(index)}
                  className={reviewButtonClass}
                >
                  {canReview ? reviewLabel : reviewDisabledLabel}
                </button>
              ) : null}
            </div>
          </div>

          {booking.notes ? (
            <div className="text-xs text-on-surface-variant">
              Ghi chú: <span className="font-medium text-on-surface">{booking.notes}</span>
            </div>
          ) : null}

          {review ? (
            <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-xs">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">rate_review</span>
                  <span className="font-extrabold text-on-surface">Đánh giá của bạn</span>
                  <span className="font-extrabold text-primary">
                    {'★'.repeat(safeReviewStars)}
                    {'☆'.repeat(5 - safeReviewStars)}
                  </span>
                </div>
                {review.date ? (
                  <span className="text-[10px] font-medium text-on-surface-variant">{formatDateVi(review.date, '')}</span>
                ) : null}
              </div>
              {review.comment ? (
                <p className="whitespace-pre-line text-on-surface">{review.comment}</p>
              ) : (
                <p className="italic text-on-surface-variant">Không có nhận xét</p>
              )}
              {reviewImages.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {reviewImages.map((image, imageIndex) => (
                    <button
                      key={imageIndex}
                      type="button"
                      onClick={() => window.open(image)}
                      className="h-14 w-14 overflow-hidden rounded-xl border border-outline-variant/40 bg-surface"
                      title="Xem ảnh đánh giá"
                    >
                      <img src={image} alt={`Ảnh đánh giá ${imageIndex + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {isCancelRequested && booking.refundInfo ? (
            <div className="rounded-2xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-xs font-medium text-yellow-800">
              {booking.refundInfo}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
};

export default BookingCard;
