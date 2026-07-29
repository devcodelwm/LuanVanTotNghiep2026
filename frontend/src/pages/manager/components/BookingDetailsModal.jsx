const BookingDetailsModal = ({ bookingDetailsModal, setBookingDetailsModal, formatDateStr }) => {
  if (!bookingDetailsModal.show || !bookingDetailsModal.data) return null;

  const booking = bookingDetailsModal.data;
  const closeModal = () => setBookingDetailsModal({ show: false, data: null });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[500px] max-w-[90vw] animate-scaleUp text-left flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
          <h3 className="font-bold text-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">receipt_long</span>
            Chi tiết đơn đặt phòng
          </h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-2 gap-y-2.5 text-xs text-on-surface-variant">
            <span className="font-bold">Mã đặt phòng:</span>
            <span className="text-right text-on-surface font-extrabold">{booking.code}</span>

            <span className="font-bold">Ngày tạo đơn:</span>
            <span className="text-right text-on-surface font-semibold">{booking.createdAt ? new Date(booking.createdAt).toLocaleString('vi-VN') : 'N/A'}</span>

            <span className="font-bold">Khách hàng:</span>
            <span className="text-right text-on-surface font-bold">{booking.customerName}</span>

            <span className="font-bold">Số điện thoại:</span>
            <span className="text-right text-on-surface font-bold">{booking.customerPhone || 'N/A'}</span>

            <span className="font-bold">Email liên hệ:</span>
            <span className="text-right text-on-surface font-bold">{booking.customerEmail || 'N/A'}</span>

            <span className="font-bold">Email tài khoản:</span>
            <span className="text-right text-on-surface font-semibold">{booking.userEmail}</span>

            <span className="font-bold">Quốc tịch:</span>
            <span className="text-right text-on-surface font-semibold">{booking.nationality || 'Việt Nam'}</span>

            <span className="font-bold">Căn hộ / Phòng:</span>
            <span className="text-right text-on-surface font-bold">{booking.roomName || 'N/A'}</span>

            <span className="font-bold">Thời gian lưu trú:</span>
            <span className="text-right text-on-surface font-bold">
              {formatDateStr(booking.checkIn)} - {formatDateStr(booking.checkOut)} ({booking.nights} đêm)
            </span>

            <span className="font-bold">Giờ nhận / trả:</span>
            <span className="text-right text-on-surface font-semibold">{booking.arrivalTime || 'Mặc định (Sau 14:00 - Trước 12:00)'}</span>

            <div className="col-span-2 border-t border-outline-variant/20 pt-2 space-y-2">
              <span className="font-bold text-on-surface-variant block">Danh sách căn vật lý đã gán:</span>
              <div className="space-y-1.5">
                {(booking.chi_tiet_don_dat || []).map((detail, index) => (
                  <div key={index} className="flex items-center justify-between bg-surface-container/30 border border-outline-variant/20 px-3 py-2 rounded-xl">
                    <div>
                      <span className="font-bold text-primary flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">meeting_room</span>
                        Căn {detail.ten_can}
                      </span>
                      <div className="text-[10px] text-on-surface-variant mt-0.5">
                        {detail.ten_loai || 'Loại homestay'}{detail.thanh_tien ? ` · ${detail.thanh_tien.toLocaleString('vi-VN')}đ` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-2 border-t border-outline-variant/20 pt-2 grid grid-cols-2 gap-y-2.5">
              <span className="font-bold">Tổng số tiền thanh toán:</span>
              <span className="text-right text-on-surface font-black">{(booking.totalPrice || 0).toLocaleString('vi-VN')}đ</span>

              <span className="font-bold">Tiền đặt cọc ({booking.depositPct || 30}%):</span>
              <span className="text-right text-primary font-black">{(booking.depositPaid || 0).toLocaleString('vi-VN')}đ</span>

              <span className="font-bold">Còn lại:</span>
              <span className="text-right text-on-surface-variant font-bold">
                {((booking.totalPrice || 0) - (booking.depositPaid || 0)).toLocaleString('vi-VN')}đ
              </span>

              <span className="font-bold">Phương thức đặt cọc:</span>
              <span className="text-right text-on-surface font-semibold">{booking.paymentMethod || 'N/A'}</span>
            </div>
          </div>

          {booking.notes && (
            <div className="bg-surface-container p-3 rounded-2xl border border-outline-variant/30 text-xs">
              <span className="font-bold text-on-surface block mb-1">Ghi chú bổ sung:</span>
              <span className="italic text-on-surface-variant font-medium">"{booking.notes}"</span>
            </div>
          )}

          {booking.refundInfo && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-2xl text-xs font-semibold">
              <strong>Thông tin hủy/hoàn cọc:</strong> {booking.refundInfo}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-outline-variant/30 select-none">
          <button
            onClick={closeModal}
            className="px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-extrabold shadow-md"
          >
            Đóng chi tiết
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingDetailsModal;
