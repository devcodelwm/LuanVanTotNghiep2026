import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HomerAPI from '../utils/HomerAPI';

const formatDateStr = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export default function MyBookings() {
  const { currentUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Guard routing
  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
    }
  }, [isLoggedIn, navigate]);

  // Bookings list
  const [bookings, setBookings] = useState([]);
  
  // Modals UI
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [activeCancelBooking, setActiveCancelBooking] = useState(null);
  const [activeCancelIndex, setActiveCancelIndex] = useState(-1);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [activeReviewBooking, setActiveReviewBooking] = useState(null);
  const [activeReviewIndex, setActiveReviewIndex] = useState(-1);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState([]);
  const [editingReviewId, setEditingReviewId] = useState(null);

  const [toastMessage, setToastMessage] = useState('');

  const syncBookings = () => {
    if (!currentUser) return;
    const list = HomerAPI.getBookings(currentUser.email);
    setBookings(list);
  };

  useEffect(() => {
    syncBookings();
  }, [currentUser]);

  if (!currentUser) return null;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Badging helper
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'Chờ xác nhận':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-200">Đang xử lý</span>;
      case 'Đã xác nhận':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-100 text-green-700 border border-green-200">Đã duyệt</span>;
      case 'Đang yêu cầu hủy đơn':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">Đang yêu cầu hủy đơn</span>;
      case 'Đã hủy':
      case 'Yêu cầu hủy đã duyệt':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">Đã hủy</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-surface-container text-on-surface-variant">{status}</span>;
    }
  };

  // Open Cancel verification dialog
  const openCancelDialog = (booking, idx) => {
    setActiveCancelBooking(booking);
    setActiveCancelIndex(idx);
    setShowCancelModal(true);
  };

  const getRefundDetails = (booking) => {
    if (!booking) return { days: 0, eligible: false, refund: 0, text: '' };
    
    const today = new Date(); today.setHours(0,0,0,0);
    const checkInDate = new Date(booking.checkIn || booking.checkin);
    checkInDate.setHours(0,0,0,0);

    const diffTime = checkInDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const eligible = diffDays >= 7;
    const refund = eligible ? booking.depositPaid : 0;
    const text = eligible 
      ? `Bạn được hoàn trả 100% số tiền cọc: ${refund.toLocaleString('vi-VN')}đ (Thời gian hủy trước ngày nhận phòng ${diffDays} ngày >= 7 ngày).`
      : `Không được hoàn trả tiền cọc: 0đ do thời gian yêu cầu hủy trễ hạn (< 7 ngày trước ngày nhận phòng).`;

    return { days: diffDays, eligible, refund, text };
  };

  const handleCancelSubmit = () => {
    if (!activeCancelBooking) return;
    const details = getRefundDetails(activeCancelBooking);
    
    const refundInfo = details.eligible 
      ? `Hoàn cọc 100% (${details.refund.toLocaleString('vi-VN')}đ - Khách hủy trước >= 7 ngày)` 
      : `Không hoàn cọc 0đ (Khách hủy trễ < 7 ngày)`;

    // Update LocalStorage booking status
    HomerAPI.updateBookingStatus(currentUser.email, activeCancelIndex, 'Đang yêu cầu hủy đơn', refundInfo);
    
    setShowCancelModal(false);
    setActiveCancelBooking(null);
    syncBookings();
    showToast('Gửi yêu cầu hủy đơn thành công!');
  };

  // Review handler
  const openReviewDialog = (booking, idx) => {
    setActiveReviewBooking(booking);
    setActiveReviewIndex(idx);
    setReviewStars(5);
    setReviewComment('');
    setReviewImages([]);
    setEditingReviewId(null);
    setShowReviewModal(true);
  };

  const openEditReviewDialog = (booking, idx) => {
    const revs = HomerAPI.getReviews();
    const existingRev = revs.find(r => r.bookingCode === booking.code);
    if (existingRev) {
      setActiveReviewBooking(booking);
      setActiveReviewIndex(idx);
      setReviewStars(existingRev.stars || 5);
      setReviewComment(existingRev.comment || '');
      setReviewImages(existingRev.images || []);
      setEditingReviewId(existingRev.id);
      setShowReviewModal(true);
    } else {
      openReviewDialog(booking, idx);
    }
  };

  const compressImage = (file, maxWidth = 300, maxHeight = 300, quality = 0.6) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const base64 = canvas.toDataURL('image/jpeg', quality);
          resolve(base64);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleReviewImages = async (e) => {
    const files = Array.from(e.target.files);
    const list = [];
    for (let file of files) {
      if (file.type.startsWith('image/')) {
        const b64 = await compressImage(file);
        list.push(b64);
      }
    }
    setReviewImages(prev => [...prev, ...list]);
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!activeReviewBooking) return;

    const currentReviews = HomerAPI.getReviews();
    const userAvatar = localStorage.getItem(`homer_avatar_${currentUser.email}`) || (currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U');

    if (editingReviewId) {
      // EDIT MODE
      const revIdx = currentReviews.findIndex(r => r.id === editingReviewId);
      if (revIdx > -1) {
        currentReviews[revIdx] = {
          ...currentReviews[revIdx],
          stars: reviewStars,
          comment: reviewComment.trim(),
          images: reviewImages,
          date: new Date().toISOString(),
          avatar: userAvatar
        };
      }
      localStorage.setItem('homer_reviews', JSON.stringify(currentReviews));
    } else {
      // CREATE MODE
      const newRev = {
        id: 'rev-' + Math.floor(10000 + Math.random() * 90000),
        roomId: activeReviewBooking.roomId,
        bookingCode: activeReviewBooking.code,
        name: currentUser.name,
        email: currentUser.email,
        stars: reviewStars,
        comment: reviewComment.trim(),
        date: new Date().toISOString(),
        avatar: userAvatar,
        images: reviewImages,
        violated: false
      };
      currentReviews.unshift(newRev);
      localStorage.setItem('homer_reviews', JSON.stringify(currentReviews));
    }

    // 3. Mark booking as reviewed
    let currentBookings = HomerAPI.getBookings(currentUser.email);
    if (currentBookings[activeReviewIndex]) {
      currentBookings[activeReviewIndex].reviewSubmitted = true;
      localStorage.setItem(`homer_bookings_${currentUser.email}`, JSON.stringify(currentBookings));
    }

    // Recalculate room average rating
    try {
      const allRooms = HomerAPI.getRooms();
      const rIdx = allRooms.findIndex(r => String(r.id) === String(activeReviewBooking.roomId));
      if (rIdx > -1) {
        const roomReviews = currentReviews.filter(rev => String(rev.roomId) === String(activeReviewBooking.roomId) && !rev.violated);
        if (roomReviews.length > 0) {
          const totalStars = roomReviews.reduce((sum, rev) => sum + rev.stars, 0);
          allRooms[rIdx].rating = (totalStars / roomReviews.length).toFixed(2);
          localStorage.setItem('homer_rooms', JSON.stringify(allRooms));
        }
      }
    } catch (err) {}

    setShowReviewModal(false);
    setActiveReviewBooking(null);
    setEditingReviewId(null);
    syncBookings();
    showToast(editingReviewId ? 'Cập nhật đánh giá thành công!' : 'Gửi đánh giá phòng thành công!');
  };

  return (
    <div className="pt-[100px] md:pt-[120px] pb-stack-lg max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop text-left">
      
      {/* Toast notifier */}
      {toastMessage && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] pointer-events-auto opacity-100 transition-all duration-300">
          <div className="flex items-center gap-3 bg-[#0b1c30] text-white px-5 py-3 rounded-full shadow-2xl text-xs font-semibold">
            <span className="material-symbols-outlined text-sm text-green-400">check_circle</span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <h1 className="font-display-lg text-headline-md md:text-display-lg-mobile text-on-surface font-extrabold mb-6">Lịch sử đặt phòng</h1>

      {bookings.length === 0 ? (
        <div className="text-center py-20 border border-outline-variant/30 rounded-3xl p-8 flex flex-col items-center justify-center bg-surface-container-lowest animate-scaleUp">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">receipt_long</span>
          <h3 className="font-extrabold text-on-surface text-sm">Chưa có lịch sử giao dịch</h3>
          <p className="text-xs text-on-surface-variant mt-1 mb-6">Bạn chưa thực hiện đơn đặt phòng nào tại Homer Complex.</p>
          <button 
            onClick={() => navigate('/')}
            className="px-5 py-2.5 bg-primary text-on-primary font-bold rounded-xl text-xs hover:opacity-90 transition-opacity"
          >
            Tìm phòng ngay
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((booking, idx) => {
            const isPending = booking.status === 'Chờ xác nhận';
            const isConfirmed = booking.status === 'Đã xác nhận';
            const canCancel = isPending || isConfirmed;

            return (
              <div 
                key={booking.code || idx}
                className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col md:flex-row gap-5 items-stretch justify-between animate-scaleUp text-xs"
              >
                {/* Left Section: Image and Room specs */}
                <div className="flex gap-4 items-start">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-surface-container border border-outline-variant/30 shrink-0">
                    <img src={booking.roomImage} alt={booking.roomName} className="w-full h-full object-cover" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-sm text-on-surface hover:text-primary cursor-pointer" onClick={() => navigate(`/room/${booking.roomId}`)}>{booking.roomName}</h3>
                      {renderStatusBadge(booking.status)}
                    </div>
                    <p className="text-[10px] text-on-surface-variant/70 font-semibold uppercase tracking-wide">Mã đơn: <span className="text-primary font-bold">{booking.code}</span></p>
                    <p className="text-on-surface-variant font-medium">Thời gian: {formatDateStr(booking.checkIn)} đến {formatDateStr(booking.checkOut)} ({booking.nights} đêm)</p>
                    <p className="text-on-surface-variant font-medium">Khách lưu trú: {booking.customerName} ({booking.customerPhone})</p>
                    {booking.refundInfo && (
                      <p className="text-red-700 bg-red-50 border border-red-100 rounded px-2 py-0.5 font-bold text-[10px] w-fit">Hủy cọc: {booking.refundInfo}</p>
                    )}
                  </div>
                </div>

                {/* Right Section: Bill and actions */}
                <div className="border-t md:border-t-0 md:border-l border-outline-variant/20 pt-4 md:pt-0 md:pl-6 flex flex-col justify-between items-start md:items-end shrink-0 gap-4 min-w-[200px]">
                  <div className="text-left md:text-right space-y-1 w-full">
                    <div className="flex justify-between md:block">
                      <span className="text-on-surface-variant/70 md:hidden">Tổng tiền thuê: </span>
                      <span className="font-bold text-on-surface">{booking.totalPrice.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <div className="flex justify-between md:block">
                      <span className="text-[10px] text-on-surface-variant/60 md:hidden">Tiền đã cọc ({booking.depositPercent}%): </span>
                      <span className="text-[10px] text-on-surface-variant/60 font-bold block">Đã cọc {booking.depositPercent}%: {booking.depositPaid.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <div className="flex justify-between md:block">
                      <span className="text-[10px] text-on-surface-variant/60 md:hidden">Ngày đặt: </span>
                      <span className="text-[10px] text-on-surface-variant/40 block">Đặt lúc: {new Date(booking.createdAt).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 w-full justify-end flex-wrap">
                    {/* Cancellation Trigger */}
                    {canCancel && (
                      <button 
                        onClick={() => openCancelDialog(booking, idx)}
                        className="px-4 py-2 border border-error text-error hover:bg-error-container/10 font-bold rounded-xl transition-colors text-[11px]"
                      >
                        Yêu cầu hủy đơn
                      </button>
                    )}

                    {/* Review Trigger */}
                    {isConfirmed && !booking.reviewSubmitted && !booking.reviewViolated && (
                      <button 
                        onClick={() => openReviewDialog(booking, idx)}
                        className="px-4 py-2 bg-primary text-on-primary font-bold rounded-xl shadow-sm hover:opacity-90 transition-opacity text-[11px] flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-xs">rate_review</span>
                        Gửi đánh giá
                      </button>
                    )}

                    {isConfirmed && booking.reviewSubmitted && !booking.reviewViolated && (
                      <button 
                        onClick={() => openEditReviewDialog(booking, idx)}
                        className="px-4 py-2 border border-primary text-primary hover:bg-primary/5 font-bold rounded-xl transition-colors text-[11px] flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-xs">edit_note</span>
                        Sửa đánh giá
                      </button>
                    )}

                    {/* Violated review notice alert */}
                    {booking.reviewViolated && (
                      <div className="bg-red-50 border border-red-200 text-error rounded-xl p-2.5 text-[10px] font-bold text-left leading-normal w-full md:max-w-[250px]">
                        ⚠️ Đánh giá của bạn đã bị gỡ bỏ do vi phạm quy chuẩn cộng đồng của Homer Complex.
                      </div>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Dialog Modal */}
      {showCancelModal && activeCancelBooking && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-2xl w-full max-w-md animate-scaleUp space-y-4 text-left">
            <div className="flex justify-between items-center pb-2 border-b border-outline-variant/10">
              <span className="font-extrabold text-xs text-on-surface uppercase tracking-wider flex items-center gap-1">
                <span className="material-symbols-outlined text-error text-sm font-bold">cancel</span>
                Xác nhận hủy đặt phòng
              </span>
              <button 
                onClick={() => setShowCancelModal(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-on-surface-variant font-medium">
              <p>Bạn đang yêu cầu hủy đơn phòng cho căn: <strong>{activeCancelBooking.roomName}</strong>.</p>
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl">
                <span className="font-bold block mb-1">Chính sách hoàn tiền:</span>
                {getRefundDetails(activeCancelBooking).text}
              </div>
              <p className="font-bold text-on-surface">Bạn có chắc chắn muốn gửi yêu cầu hủy đơn đặt phòng này?</p>
            </div>

            <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/10">
              <button 
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all font-bold"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={handleCancelSubmit}
                className="px-4 py-2.5 bg-error text-on-error font-bold rounded-xl shadow-sm hover:opacity-90 transition-opacity"
              >
                Xác nhận gửi yêu cầu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Star review creator Modal */}
      {showReviewModal && activeReviewBooking && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-2xl w-full max-w-md animate-scaleUp space-y-4 text-left">
            <div className="flex justify-between items-center pb-2 border-b border-outline-variant/10">
              <span className="font-extrabold text-xs text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-sm font-bold">rate_review</span>
                {editingReviewId ? 'Cập nhật đánh giá dịch vụ' : 'Gửi đánh giá dịch vụ căn hộ'}
              </span>
              <button 
                onClick={() => setShowReviewModal(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
              
              {/* Star selector */}
              <div className="flex flex-col gap-1.5 items-center py-2 bg-surface-container-low/40 rounded-2xl border border-outline-variant/20">
                <span className="font-semibold text-on-surface-variant">Mức độ hài lòng của bạn</span>
                <div className="flex gap-1 text-primary">
                  {[1, 2, 3, 4, 5].map(starNum => (
                    <button
                      key={starNum}
                      type="button"
                      onClick={() => setReviewStars(starNum)}
                      className="hover:scale-110 transition-transform focus:outline-none"
                    >
                      <span 
                        className="material-symbols-outlined text-[28px]"
                        style={{ fontVariationSettings: `'FILL' ${starNum <= reviewStars ? 1 : 0}` }}
                      >
                        star
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment text */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-on-surface-variant">Bình luận, cảm nhận *</label>
                <textarea 
                  rows="3" 
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Hãy chia sẻ trải nghiệm lưu trú của bạn tại căn hộ..."
                  required
                  className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 focus:outline-none"
                />
              </div>

              {/* Image upload */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-on-surface-variant">Tải lên hình ảnh thực tế (Không bắt buộc)</label>
                <div className="flex gap-2 items-center flex-wrap">
                  <label className="w-16 h-16 rounded-xl border-2 border-dashed border-outline-variant/50 hover:border-primary flex flex-col items-center justify-center cursor-pointer text-on-surface-variant/60 hover:text-primary transition-all">
                    <span className="material-symbols-outlined text-base">add_a_photo</span>
                    <input type="file" multiple accept="image/*" className="hidden" onChange={handleReviewImages} />
                  </label>
                  
                  {reviewImages.map((img, idx) => (
                    <div key={idx} className="w-16 h-16 rounded-xl overflow-hidden bg-surface-container border border-outline-variant/20 relative group">
                      <img src={img} alt="Tải lên" className="w-full h-full object-cover" />
                      <button 
                        type="button" 
                        onClick={() => setReviewImages(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white focus:outline-none"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/10">
                <button 
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all font-bold"
                >
                  Hủy bỏ
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2.5 bg-primary text-on-primary font-bold rounded-xl shadow-sm hover:opacity-90 transition-opacity"
                >
                  Gửi đánh giá
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
