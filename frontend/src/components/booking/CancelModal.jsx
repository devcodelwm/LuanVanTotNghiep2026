import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { formatCurrencyVi } from '../../utils/price';

const CancelModal = ({ open, cancelInfo, onClose, onConfirm }) => {
  const info = cancelInfo || {};
  const resetInfo = () => onClose?.();

  return (
    <Modal
      open={open}
      title="Yêu cầu hủy đặt căn"
      onClose={resetInfo}
      size="md"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={resetInfo}>Quay lại</Button>
          <Button variant="danger" onClick={onConfirm}>Xác nhận hủy đơn</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-on-surface">
          Bạn đang yêu cầu hủy căn đặt <strong>{info.roomName || 'Căn hộ'}</strong>.
        </p>

        {info.refundEligible ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <p>Đơn đặt căn cách ngày nhận phòng <strong>{info.diffDays} ngày</strong> (từ 7 ngày trở lên).</p>
            <p className="mt-2 font-bold">Đủ điều kiện hoàn cọc 100%.</p>
            <p className="mt-1">Số tiền cọc hoàn trả dự kiến: <strong>{formatCurrencyVi(info.refundAmount)}</strong>.</p>
          </div>
        ) : (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p>
              Đơn đặt căn này {info.diffDays <= 0 ? 'hôm nay nhận phòng' : `chỉ còn ${info.diffDays} ngày trước ngày nhận phòng`} (dưới 7 ngày).
            </p>
            <p className="mt-2 font-bold">Không được hoàn trả tiền cọc.</p>
            <p className="mt-1">Số tiền cọc hoàn trả dự kiến: <strong>{formatCurrencyVi(0)}</strong>.</p>
          </div>
        )}

        <p className="rounded-lg bg-surface-container p-3 text-xs font-medium text-on-surface-variant">
          Sau khi xác nhận, yêu cầu hủy đơn sẽ được gửi đến hệ thống quản trị để kiểm tra và xử lý.
        </p>
      </div>
    </Modal>
  );
};

export default CancelModal;
