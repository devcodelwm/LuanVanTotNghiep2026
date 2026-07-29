import Button from './Button';
import Modal from './Modal';

const ConfirmDialog = ({
  open,
  title = 'Xac nhan',
  message,
  confirmLabel = 'Xac nhan',
  cancelLabel = 'Huy',
  confirmVariant = 'danger',
  onConfirm,
  onCancel
}) => {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={confirmVariant} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      }
    >
      <p className="text-sm leading-6 text-on-surface-variant">{message}</p>
    </Modal>
  );
};

export default ConfirmDialog;
