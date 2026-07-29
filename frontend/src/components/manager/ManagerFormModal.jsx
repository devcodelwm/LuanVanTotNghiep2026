import Button from '../ui/Button';
import Modal from '../ui/Modal';

const ManagerFormModal = ({
  open,
  title,
  children,
  onClose,
  onSubmit,
  submitLabel = 'Lưu',
  cancelLabel = 'Hủy',
  submitting = false,
  size = 'lg'
}) => {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size={size}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>{cancelLabel}</Button>
          <Button type="submit" form="manager-form-modal" disabled={submitting}>{submitLabel}</Button>
        </div>
      }
    >
      <form id="manager-form-modal" onSubmit={onSubmit} className="space-y-4">
        {children}
      </form>
    </Modal>
  );
};

export default ManagerFormModal;
