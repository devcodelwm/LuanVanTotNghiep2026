export const BOOKING_STATUS = {
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn thành',
  CANCEL_REQUESTED: 'Đang yêu cầu hủy đơn',
  CANCELLED_REFUNDED: 'Đã hủy (Hoàn cọc)',
  CANCELLED_NOT_REFUNDED: 'Đã hủy (Không hoàn cọc)',
  CANCELLED_REFUND_MONEY: 'Đã hủy (Hoàn tiền)',
  LEGACY_CANCELLED: 'da_huy'
};

export const ROOM_STATUS = {
  ACTIVE: 'hoat_dong',
  DISABLED: 'ngung_su_dung',
  MAINTENANCE: 'dang_bao_tri'
};

export const MAINTENANCE_STATUS = {
  SCHEDULED: 'dang_len_lich',
  IN_PROGRESS: 'dang_bao_tri',
  DONE: 'hoan_thanh'
};
