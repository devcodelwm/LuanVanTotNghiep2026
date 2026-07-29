const amenityOptions = [
  { id: 'wifi', label: 'Wifi miễn phí' },
  { id: 'ac', label: 'Điều hòa' },
  { id: 'kitchen', label: 'Bếp nấu ăn' },
  { id: 'pool', label: 'Hồ bơi' },
  { id: 'gym', label: 'Gym' },
  { id: 'parking', label: 'Bãi đỗ xe' },
  { id: 'washer', label: 'Máy giặt' }
];

const iconOptions = [
  'hotel', 'house', 'apartment', 'villa', 'cottage',
  'meeting_room', 'holiday_village', 'cabin', 'chalet', 'bungalow',
  'camping', 'bed', 'chair', 'local_cafe', 'balcony',
  'pool', 'home', 'location_city', 'maps_home_work', 'storefront',
  'domain', 'deck', 'nature_people', 'forest'
];

const RoomTypeModal = ({ typeModal, setTypeModal, onSubmit }) => {
  if (!typeModal.show) return null;

  const closeModal = () => setTypeModal({ show: false, mode: 'create', data: {} });
  const updateData = (partial) => {
    setTypeModal((prev) => ({ ...prev, data: { ...prev.data, ...partial } }));
  };

  const toggleAmenity = (amenityId, checked) => {
    const currentAmenities = typeModal.data.amenities || [];
    const newAmenities = checked
      ? [...currentAmenities, amenityId]
      : currentAmenities.filter((amenity) => amenity !== amenityId);
    updateData({ amenities: newAmenities });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[650px] max-w-[90vw] animate-scaleUp text-left flex flex-col gap-4 overflow-hidden max-h-[90vh]">
        <div className="flex justify-between items-center pb-3 border-b border-outline-variant/20 shrink-0 mb-2">
          <h3 className="font-extrabold text-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">category</span>
            {typeModal.mode === 'create' ? 'Thêm loại homestay mới' : 'Chỉnh sửa loại homestay'}
          </h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 overflow-y-auto pr-2 flex-grow text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-on-surface-variant text-sm">Tên loại homestay *</label>
              <input
                type="text"
                required
                value={typeModal.data.name || ''}
                onChange={(event) => updateData({ name: event.target.value })}
                placeholder="Ví dụ: Villa 6 người"
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-on-surface-variant text-sm">Giá gốc / đêm *</label>
              <input
                type="number"
                required
                min="0"
                value={typeModal.data.price || ''}
                onKeyDown={(event) => {
                  if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                }}
                onChange={(event) => updateData({ price: event.target.value.replace(/[^0-9]/g, '') })}
                placeholder="Ví dụ: 1200000"
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 text-sm"
              />
            </div>

            <div className="col-span-1 md:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4 bg-surface-container/30 p-4 rounded-2xl border border-outline-variant/35">
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-on-surface-variant text-xs">Sức chứa (Khách) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={typeModal.data.maxGuests || ''}
                  onKeyDown={(event) => {
                    if (['.', ',', '-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                  }}
                  onChange={(event) => updateData({ maxGuests: event.target.value.replace(/[^0-9]/g, '') })}
                  className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-2 text-xs"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-on-surface-variant text-xs">Diện tích (m²)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={typeModal.data.area || ''}
                  onKeyDown={(event) => {
                    if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                  }}
                  onChange={(event) => updateData({
                    area: event.target.value
                      .replace(/,/g, '.')
                      .replace(/[^0-9.]/g, '')
                      .replace(/(\..*)\./g, '$1')
                  })}
                  className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-2 text-xs"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-on-surface-variant text-xs">Phòng ngủ</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={typeModal.data.bedrooms || ''}
                  onKeyDown={(event) => {
                    if (['.', ',', '-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                  }}
                  onChange={(event) => updateData({ bedrooms: event.target.value.replace(/[^0-9]/g, '') })}
                  className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-2 text-xs"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-bold text-on-surface-variant text-xs">Phòng tắm</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={typeModal.data.bathrooms || ''}
                  onKeyDown={(event) => {
                    if (['.', ',', '-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                  }}
                  onChange={(event) => updateData({ bathrooms: event.target.value.replace(/[^0-9]/g, '') })}
                  className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-2 text-xs"
                />
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 bg-surface-container/30 p-4 rounded-2xl border border-outline-variant/35">
              <span className="font-bold text-on-surface text-sm block mb-3">Tiện ích</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {amenityOptions.map((amenity) => (
                  <label key={amenity.id} className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={typeModal.data.amenities?.includes(amenity.id) || false}
                      onChange={(event) => toggleAmenity(amenity.id, event.target.checked)}
                      className="w-4 h-4 rounded text-primary focus:ring-primary border border-outline-variant"
                    />
                    <span className="text-xs text-on-surface-variant">{amenity.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 flex flex-col gap-1.5">
              <label className="font-bold text-on-surface-variant text-sm mb-1">Chọn biểu tượng đại diện *</label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 p-3 bg-surface-container-lowest rounded-2xl border border-outline-variant/30 max-h-[140px] overflow-y-auto hide-scrollbar">
                {iconOptions.map((iconName) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => updateData({ icon: iconName })}
                    className={`icon-select-btn flex flex-col items-center gap-1 py-1.5 rounded-xl border transition-all text-center ${
                      typeModal.data.icon === iconName
                        ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                        : 'border-outline-variant/30 hover:border-outline-variant text-on-surface-variant'
                    }`}
                    title={iconName}
                  >
                    <span className="material-symbols-outlined notranslate text-[20px]">{iconName}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 flex flex-col gap-1.5">
              <label className="font-bold text-on-surface-variant text-sm">Mô tả ngắn</label>
              <textarea
                required
                value={typeModal.data.description || ''}
                onChange={(event) => updateData({ description: event.target.value })}
                rows={2}
                className="rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 text-sm"
                placeholder="Mô tả sơ lược về loại homestay..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30 select-none shrink-0">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 border border-outline-variant rounded-xl text-xs font-semibold hover:bg-surface-container"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-primary text-on-primary rounded-xl text-xs font-extrabold shadow-md"
            >
              Lưu loại homestay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RoomTypeModal;
