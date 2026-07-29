import Button from '../ui/Button';
import Modal from '../ui/Modal';

const ReviewModal = ({
  open,
  reviewState,
  photoInputRef,
  onClose,
  onChange,
  onUpload,
  onRemoveImage,
  onConfirm
}) => {
  const state = reviewState || {};

  return (
    <Modal
      open={open}
      title={state.title || 'Đánh giá căn'}
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button onClick={onConfirm}>Gửi đánh giá</Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
          <img src={state.roomImage || '/favicon.svg'} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
          <div className="min-w-0">
            <h4 className="truncate text-sm font-extrabold text-on-surface">{state.roomName || 'Căn hộ'}</h4>
            <p className="mt-0.5 text-xs font-medium text-on-surface-variant">Mã đơn: {state.code || 'HM-XXXXX'}</p>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase text-on-surface-variant">Đánh giá sao chỗ ở</label>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= Number(state.stars || 0);
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => onChange?.({ stars: star })}
                  className="rounded-full p-1 text-primary hover:bg-primary/10"
                  aria-label={`${star} sao`}
                >
                  <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}` }}>
                    star
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase text-on-surface-variant">Nội dung đánh giá</label>
          <textarea
            value={state.comment || ''}
            onChange={(event) => onChange?.({ comment: event.target.value })}
            rows={4}
            className="mt-2 w-full resize-none rounded-lg border border-outline-variant bg-surface-container-lowest p-3 text-sm outline-none focus:border-primary"
            placeholder="Chia sẻ trải nghiệm của bạn..."
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="text-xs font-bold uppercase text-on-surface-variant">Ảnh đánh giá</label>
            <Button size="sm" variant="outline" onClick={() => photoInputRef?.current?.click()}>
              <span className="material-symbols-outlined text-base">add_photo_alternate</span>
              Thêm ảnh
            </Button>
          </div>
          <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={onUpload} />
          {state.images?.length ? (
            <div className="flex flex-wrap gap-2.5">
              {state.images.map((imgSrc, idx) => (
                <div key={`${imgSrc}-${idx}`} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-outline-variant">
                  <img src={imgSrc} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onRemoveImage?.(idx)}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-scrim/70 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Xóa ảnh"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-outline-variant p-4 text-center text-xs font-medium text-on-surface-variant">
              Chưa có ảnh đánh giá.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ReviewModal;
