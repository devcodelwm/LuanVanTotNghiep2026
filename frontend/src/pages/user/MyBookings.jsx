import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useNotification } from '../../contexts/useNotification';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { BookingCard, CancelModal, ReviewModal } from '../../components/booking';
import { bookingService, homestayTypeService, reviewService, userService } from '../../services';
import { setRedirectAfterLogin } from '../../services/apiStore';
import { formatDateVi } from '../../utils/date';

const emptyCancelModal = {
  show: false,
  index: null,
  refundHtml: '',
  diffDays: 0,
  refundEligible: false,
  refundAmount: 0
};

const MyBookings = () => {
  const navigate = useNavigate();
  const { isLoggedIn, userEmail } = useAuth();
  const { showToast } = useNotification();
  const reviewPhotoInputRef = useRef(null);

  const [bookings, setBookings] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancelModal, setCancelModal] = useState(emptyCancelModal);
  const [ratingModal, setRatingModal] = useState({
    show: false,
    index: null,
    title: 'Đánh giá căn',
    stars: 5,
    comment: '',
    images: [],
    imageFiles: [],
    roomImage: '',
    roomName: '',
    code: ''
  });

  useEffect(() => {
    if (!isLoggedIn) {
      showToast('Vui lòng đăng nhập trước khi xem đơn đặt căn!', 'error');
      setRedirectAfterLogin('/bookings');
      navigate('/login');
    }
  }, [isLoggedIn, navigate, showToast]);

  const loadAndSyncBookings = useCallback(() => {
    const email = userEmail || 'guest@homer.com';
    const storedBookings = bookingService.getUserBookings(email);
    const now = new Date();
    let changed = false;

    const synced = storedBookings.map((booking) => {
      if (!booking) return booking;

      const checkoutStr = booking.checkOut || booking.checkout;
      if (checkoutStr) {
        const checkoutAt = new Date(checkoutStr);
        checkoutAt.setHours(12, 0, 0, 0);
        if (booking.status === 'Đã xác nhận' && now > checkoutAt) {
          changed = true;
          return { ...booking, status: 'Hoàn thành' };
        }
      }

      if (!booking.roomImage) {
        const detail = Array.isArray(booking.chi_tiet_don_dat) ? booking.chi_tiet_don_dat[0] : null;
        const listing = homestayTypeService.getListingByCanId(detail?.can_homestay_id || (booking.roomId !== 'cart' ? booking.roomId : null));
        if (listing?.image) {
          changed = true;
          return { ...booking, roomImage: listing.image };
        }
      }

      return booking;
    }).filter(Boolean);

    if (changed) {
      bookingService.saveUserBookings(email, synced);
    }
    setBookings(synced);
  }, [userEmail]);

  useEffect(() => {
    if (userEmail) {
      loadAndSyncBookings();
      bookingService.loadBookingsFromApi(userEmail)
        .then(loadAndSyncBookings)
        .catch(() => {});
    }
  }, [userEmail, loadAndSyncBookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        String(booking.code || '').toLowerCase().includes(query) ||
        String(booking.roomName || '').toLowerCase().includes(query) ||
        (booking.chi_tiet_don_dat || []).some((detail) => String(detail.ten_can || '').toLowerCase().includes(query));

      const matchesStatus = statusFilter === 'all' || booking.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [bookings, searchQuery, statusFilter]);

  const handleOpenCancelModal = (index) => {
    const booking = bookings[index];
    if (!booking) return;

    const checkInStr = booking.checkIn || booking.checkin || new Date().toISOString();
    let checkInDate = new Date(checkInStr);
    if (Number.isNaN(checkInDate.getTime())) {
      checkInDate = new Date();
    }
    checkInDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffTime = checkInDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const depositVal = booking.depositPaid || 0;
    const refundEligible = diffDays >= 7;
    const refundAmount = refundEligible ? depositVal : 0;

    setCancelModal({
      show: true,
      index,
      diffDays,
      refundEligible,
      refundAmount,
      roomName: booking.roomName || 'Căn hộ'
    });
  };

  const handleConfirmCancel = () => {
    if (cancelModal.index === null) return;

    const email = userEmail || 'guest@homer.com';
    const updated = [...bookings];
    const booking = updated[cancelModal.index];
    if (!booking) return;

    const refundInfoVal = cancelModal.refundEligible
      ? `Theo chính sách: được hoàn tiền cọc (${cancelModal.refundAmount.toLocaleString('vi-VN')}đ)`
      : 'Theo chính sách: không được hoàn tiền cọc (0đ)';

    updated[cancelModal.index] = {
      ...booking,
      status: 'Đang yêu cầu hủy đơn',
      refundInfo: refundInfoVal,
      cancelTargetStatus: cancelModal.refundEligible ? 'Đã hủy (Hoàn cọc)' : 'Đã hủy (Không hoàn cọc)',
      cancelRefundEligible: cancelModal.refundEligible,
      cancelRefundAmount: cancelModal.refundAmount,
      cancelPolicyDays: cancelModal.diffDays
    };

    bookingService.saveUserBookings(email, updated);
    setBookings(updated);
    setCancelModal(emptyCancelModal);
    showToast('Đã gửi yêu cầu hủy đặt căn thành công!');
  };

  const handleOpenRatingModal = (index) => {
    const booking = bookings[index];
    if (!booking) return;

    if (booking.status !== 'Hoàn thành') {
      showToast('Chỉ có thể đánh giá khi đơn đã hoàn thành!', 'error');
      return;
    }

    setRatingModal({
      show: true,
      index,
      title: booking.review ? 'Chỉnh sửa đánh giá' : 'Đánh giá căn',
      stars: booking.review?.rating || 5,
      comment: booking.review?.comment || '',
      images: booking.review?.images || (booking.review?.image ? [booking.review.image] : []),
      imageFiles: [],
      roomImage: booking.roomImage || '',
      roomName: booking.roomName || 'Căn hộ',
      code: booking.code || 'HM-XXXXX'
    });
  };

  const handleRatingPhotoUpload = (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    const availableSlots = Math.max(0, 6 - (ratingModal.images || []).length);
    if (availableSlots === 0) {
      showToast('Mỗi đánh giá chỉ được tối đa 6 ảnh.', 'error');
      event.target.value = '';
      return;
    }

    const acceptedFiles = [];
    files.slice(0, availableSlots).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        showToast(`Tệp ${file.name} không phải là ảnh.`, 'error');
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        showToast(`Ảnh ${file.name} vượt quá 3MB.`, 'error');
        return;
      }

      acceptedFiles.push({
        file,
        preview: URL.createObjectURL(file)
      });
    });

    if (files.length > availableSlots) {
      showToast('Chỉ giữ tối đa 6 ảnh cho mỗi đánh giá.', 'error');
    }

    if (acceptedFiles.length) {
      setRatingModal((prev) => ({
        ...prev,
        images: [...prev.images, ...acceptedFiles.map((item) => item.preview)],
        imageFiles: [...(prev.imageFiles || []), ...acceptedFiles]
      }));
    }
    event.target.value = '';
  };

  const handleRemoveRatingImage = (idx) => {
    setRatingModal((prev) => {
      const removedImage = prev.images[idx];
      if (removedImage?.startsWith('blob:')) {
        URL.revokeObjectURL(removedImage);
      }

      return {
        ...prev,
        images: prev.images.filter((_, imageIndex) => imageIndex !== idx),
        imageFiles: (prev.imageFiles || []).filter((item) => item?.preview !== removedImage)
      };
    });
  };

  const closeRatingModal = () => {
    setRatingModal((prev) => {
      (prev.imageFiles || []).forEach((item) => {
        if (item?.preview?.startsWith('blob:')) URL.revokeObjectURL(item.preview);
      });
      return { ...prev, show: false, index: null, images: [], imageFiles: [] };
    });
  };

  const handleConfirmReview = async () => {
    if (ratingModal.index === null) return;

    const email = userEmail || 'guest@homer.com';
    const updatedBookings = [...bookings];
    const booking = updatedBookings[ratingModal.index];
    if (!booking) return;

    const existingImages = ratingModal.images.filter((image) => (
      typeof image === 'string' &&
      !image.startsWith('blob:') &&
      !image.startsWith('data:image/')
    ));
    const imageFiles = (ratingModal.imageFiles || []).map((item) => item.file);
    const reviewObj = {
      rating: ratingModal.stars,
      comment: ratingModal.comment.trim(),
      image: existingImages[0] || null,
      images: existingImages,
      date: new Date().toISOString()
    };

    const details = Array.isArray(booking.chi_tiet_don_dat) ? booking.chi_tiet_don_dat : [];
    const uniqueIds = (items) => [...new Set(items.filter(Boolean).map(String))];
    const canIds = uniqueIds(details.map((detail) => detail.can_homestay_id));
    const loaiIds = uniqueIds(details.map((detail) => detail.loai_homestay_id));
    const roomIds = uniqueIds([booking.roomId && booking.roomId !== 'cart' ? booking.roomId : null, ...canIds]);

    const reviewKeys = {
      roomId: roomIds[0] || booking.roomId || '',
      loaiId: loaiIds[0] || '',
      canIds,
      loaiIds,
      roomIds
    };

    try {
      const savedReview = await reviewService.upsertReviewWithApi({
        id: booking.review?.id,
        bookingCode: booking.code,
        name: booking.customerName || 'Khách hàng',
        email,
        stars: ratingModal.stars,
        comment: ratingModal.comment.trim(),
        image: existingImages[0] || null,
        images: existingImages,
        date: new Date().toISOString(),
        avatar: (booking.customerName || 'K').trim().charAt(0).toUpperCase(),
        avatarUrl: userService.getAvatar(email) || null,
        ...reviewKeys
      }, imageFiles);

      const nextReview = {
        id: savedReview.id,
        rating: savedReview.stars || savedReview.rating || reviewObj.rating,
        stars: savedReview.stars || savedReview.rating || reviewObj.rating,
        comment: savedReview.comment ?? reviewObj.comment,
        image: savedReview.image || reviewObj.image,
        images: savedReview.images || reviewObj.images,
        date: savedReview.date || reviewObj.date
      };

      updatedBookings[ratingModal.index] = {
        ...booking,
        review: nextReview,
        reviewViolated: false
      };
      setBookings(updatedBookings);

      bookingService.loadBookingsFromApi(email)
        .then(setBookings)
        .catch(() => {});

      closeRatingModal();
      showToast('Đã lưu đánh giá homestay thành công!');
    } catch (error) {
      console.warn('Could not save review to SQL:', error);
      showToast('Không thể lưu đánh giá xuống SQL!', 'error');
    }
  };

  if (!isLoggedIn) return null;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />

      <main className="mx-auto flex w-full max-w-container-max flex-grow flex-col gap-6 px-margin-mobile pb-12 pt-[100px] text-left md:px-margin-desktop">
        <div className="flex flex-col justify-between gap-4 border-b border-outline-variant/30 pb-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-xl font-bold text-on-surface">Đơn đặt căn của tôi</h1>
            <p className="mt-0.5 text-xs font-medium text-on-surface-variant">Quản lý và xem lại lịch sử đặt căn homestay của bạn.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-64 rounded-lg border border-outline-variant/60 bg-transparent px-3 py-2 pr-8 text-xs focus:border-primary focus:ring-0"
                placeholder="Tìm kiếm mã đơn hoặc tên căn..."
              />
              <span className="material-symbols-outlined absolute right-2.5 top-2.5 text-sm text-on-surface-variant">search</span>
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-44 rounded-lg border border-outline-variant/60 bg-transparent px-3 py-2 text-xs focus:border-primary"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Đã xác nhận">Đã xác nhận</option>
              <option value="Hoàn thành">Hoàn thành</option>
              <option value="Thanh toán thất bại">Thanh toán thất bại</option>
              <option value="Đang yêu cầu hủy đơn">Đang yêu cầu hủy đơn</option>
              <option value="Đã hủy (Hoàn cọc)">Đã hủy (Hoàn cọc)</option>
              <option value="Đã hủy (Không hoàn cọc)">Đã hủy (Không hoàn cọc)</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {filteredBookings.length === 0 ? (
            <div className="flex select-none flex-col items-center justify-center rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-8 py-20 text-center shadow-sm">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-container-low">
                <span className="material-symbols-outlined text-[32px] text-outline">receipt_long</span>
              </div>
              <h3 className="text-lg font-bold text-on-surface">Không tìm thấy đơn đặt căn nào</h3>
              <p className="mx-auto mb-6 mt-1 max-w-sm text-xs leading-relaxed text-on-surface-variant">
                {bookings.length === 0
                  ? 'Hãy khám phá các căn hộ cao cấp và tiện nghi của Homer để lên kế hoạch cho chuyến đi ngay hôm nay!'
                  : 'Không tìm thấy đơn đặt căn khớp với điều kiện tìm kiếm và bộ lọc của bạn.'}
              </p>
              {bookings.length === 0 ? (
                <Link to="/" className="rounded-lg bg-primary px-6 py-3 text-xs font-bold text-on-primary shadow-sm shadow-primary/10 transition-opacity hover:opacity-90">
                  Khám phá căn ngay
                </Link>
              ) : null}
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const globalIdx = bookings.findIndex((item) => item.code === booking.code);
              const canCancel = booking.status === 'Đã xác nhận';
              const canReview = booking.status === 'Hoàn thành';

              return (
                <BookingCard
                  key={booking.code}
                  booking={booking}
                  index={globalIdx}
                  canCancel={canCancel}
                  canReview={canReview}
                  formatDate={(value) => formatDateVi(value, 'Chưa rõ')}
                  onCancel={handleOpenCancelModal}
                  onReview={handleOpenRatingModal}
                />
              );
            })
          )}
        </div>
      </main>

      <CancelModal
        open={cancelModal.show}
        cancelInfo={cancelModal}
        onClose={() => setCancelModal(emptyCancelModal)}
        onConfirm={handleConfirmCancel}
      />

      <ReviewModal
        open={ratingModal.show}
        reviewState={ratingModal}
        photoInputRef={reviewPhotoInputRef}
        onClose={closeRatingModal}
        onChange={(patch) => setRatingModal((prev) => ({ ...prev, ...patch }))}
        onUpload={handleRatingPhotoUpload}
        onRemoveImage={handleRemoveRatingImage}
        onConfirm={handleConfirmReview}
      />

      <Footer />
    </div>
  );
};

export default MyBookings;

