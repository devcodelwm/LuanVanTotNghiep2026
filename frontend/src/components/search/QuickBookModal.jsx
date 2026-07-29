const QuickBookModal = ({
  open,
  item,
  checkInLabel,
  checkOutLabel,
  calendar,
  canSubmit,
  isSubmitting,
  onClear,
  onClose,
  onSubmit
}) => {
  if (!open || !item) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 transition-opacity duration-300"
      onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}
    >
      <div
        className="flex max-h-[90vh] w-[720px] max-w-[94vw] animate-scaleUp cursor-default flex-col gap-5 overflow-y-auto rounded-3xl border border-outline-variant bg-surface-container-lowest p-6 text-left shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
          <div>
            <h3 className="text-lg font-bold text-on-surface">Đặt ngay {item.ten_can}</h3>
            <p className="mt-1 text-sm text-on-surface-variant">{item.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-outline-variant/40 bg-surface p-4">
            <div className="text-[11px] font-bold uppercase text-on-surface-variant">Ngày nhận</div>
            <div className="mt-1 text-base font-bold text-on-surface">{checkInLabel}</div>
          </div>
          <div className="rounded-xl border border-outline-variant/40 bg-surface p-4">
            <div className="text-[11px] font-bold uppercase text-on-surface-variant">Ngày trả</div>
            <div className="mt-1 text-base font-bold text-on-surface">{checkOutLabel}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant/30 bg-surface p-5">
          {calendar}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onClear}
            className="text-sm font-semibold text-on-surface-variant transition-colors hover:text-primary"
          >
            Xóa ngày đã chọn
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit || isSubmitting}
            className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Đang giữ căn...' : 'Xác nhận đặt ngay'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuickBookModal;
