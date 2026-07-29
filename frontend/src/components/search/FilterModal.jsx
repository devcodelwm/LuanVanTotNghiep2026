import { DEFAULT_LIMITS } from '../../constants';

const DEFAULT_RATINGS = [
  { id: 'all', label: 'Tất cả' },
  { id: '3.0', label: '★ 3.0+' },
  { id: '3.5', label: '★ 3.5+' },
  { id: '4.0', label: '★ 4.0+' },
  { id: '4.5', label: '★ 4.5+' },
  { id: '4.8', label: '★ 4.8+' }
];

const DEFAULT_AMENITIES = [
  { id: 'wifi', label: 'Wifi miễn phí' },
  { id: 'pool', label: 'Hồ bơi' },
  { id: 'kitchen', label: 'Nhà bếp' },
  { id: 'gym', label: 'Phòng gym' },
  { id: 'parking', label: 'Chỗ đậu xe' },
  { id: 'ac', label: 'Điều hòa' }
];

const FilterModal = ({
  open,
  filters,
  ratings = DEFAULT_RATINGS,
  amenities = DEFAULT_AMENITIES,
  onChange,
  onReset,
  onApply,
  onClose
}) => {
  if (!open) return null;

  const current = filters || {};
  const setPatch = (patch) => onChange?.({ ...current, ...patch });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 transition-opacity duration-300">
      <div className="flex w-[450px] max-w-[90vw] animate-scaleUp cursor-default flex-col gap-6 rounded-3xl border border-outline-variant bg-surface-container-lowest p-6 text-left shadow-2xl">
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
          <h3 className="text-lg font-bold text-on-surface">Bộ lọc tìm kiếm</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-bold text-on-surface">Khoảng giá (đêm)</span>
          <div className="flex items-center gap-3">
            <div className="flex flex-grow flex-col rounded-xl border border-outline-variant p-2 px-3">
              <span className="text-[10px] font-medium text-on-surface-variant">Giá tối thiểu</span>
              <input
                type="number"
                value={current.minPrice ?? 0}
                onChange={(event) => setPatch({ minPrice: Number(event.target.value) })}
                className="w-full border-0 bg-transparent p-0 text-sm focus:outline-none focus:ring-0"
                min="0"
                step="500000"
              />
            </div>
            <span className="text-on-surface-variant">-</span>
            <div className="flex flex-grow flex-col rounded-xl border border-outline-variant p-2 px-3">
              <span className="text-[10px] font-medium text-on-surface-variant">Giá tối đa</span>
              <input
                type="number"
                value={current.maxPrice ?? DEFAULT_LIMITS.DEFAULT_MAX_PRICE}
                onChange={(event) => setPatch({ maxPrice: Number(event.target.value) })}
                className="w-full border-0 bg-transparent p-0 text-sm focus:outline-none focus:ring-0"
                min="0"
                step="500000"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-bold text-on-surface">Đánh giá tối thiểu</span>
          <div className="flex flex-wrap gap-2">
            {ratings.map((rating) => (
              <button
                key={rating.id}
                type="button"
                onClick={() => setPatch({ minRating: rating.id })}
                className={`select-none rounded-full border border-outline-variant px-4 py-2 text-xs font-semibold transition-all hover:border-on-surface ${
                  current.minRating === rating.id ? 'border-primary bg-primary text-on-primary' : ''
                }`}
              >
                {rating.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-bold text-on-surface">Tiện ích</span>
          <div className="grid grid-cols-2 gap-3">
            {amenities.map((amenity) => {
              const checked = current.amenities?.includes(amenity.id) || false;
              return (
                <label key={amenity.id} className="flex cursor-pointer select-none items-center gap-2 text-sm text-on-surface">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => {
                      const currentAmenities = current.amenities || [];
                      const nextAmenities = event.target.checked
                        ? [...currentAmenities, amenity.id]
                        : currentAmenities.filter((item) => item !== amenity.id);
                      setPatch({ amenities: nextAmenities });
                    }}
                    className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <span>{amenity.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-outline-variant/30 pt-4">
          <button
            type="button"
            onClick={onReset}
            className="text-sm font-semibold text-on-surface-variant underline transition-colors hover:text-primary"
          >
            Xóa tất cả
          </button>
          <button
            type="button"
            onClick={onApply}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-on-primary transition-colors hover:bg-primary-container"
          >
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterModal;
