const RoomModal = ({ roomModal, roomTypes, setRoomModal, onSubmit, onImageUpload }) => {
  if (!roomModal.show) return null;

  const closeModal = () => {
    (roomModal.data.imageFiles || []).forEach((item) => {
      if (item?.preview?.startsWith('blob:')) URL.revokeObjectURL(item.preview);
    });
    setRoomModal({
      show: false,
      mode: 'create',
      data: {
        id: null,
        loai_homestay_id: '',
        ten_can: '',
        trang_thai: 'hoat_dong',
        images: [],
        imageFiles: []
      }
    });
  };
  const updateData = (partial) => {
    setRoomModal((prev) => ({ ...prev, data: { ...prev.data, ...partial } }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[400px] max-w-[90vw] animate-scaleUp text-left flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
          <h3 className="font-bold text-lg text-on-surface">{roomModal.mode === 'create' ? 'Thêm căn homestay mới' : 'Sửa căn homestay'}</h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Mã căn *</label>
            <input
              type="text"
              required
              value={roomModal.data.ten_can}
              onChange={(event) => updateData({ ten_can: event.target.value })}
              placeholder="Ví dụ: STUDIO-101"
              className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary py-2.5 px-3"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Loại Homestay *</label>
            <select
              required
              value={roomModal.data.loai_homestay_id}
              onChange={(event) => updateData({ loai_homestay_id: event.target.value })}
              className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary py-2.5 px-3 focus:ring-0"
            >
              <option value="">Chọn loại homestay</option>
              {roomTypes.map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Trạng thái hoạt động</label>
            <select
              value={roomModal.data.trang_thai}
              onChange={(event) => updateData({ trang_thai: event.target.value })}
              className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary py-2.5 px-3 focus:ring-0"
            >
              <option value="hoat_dong">Hoạt động (hoat_dong)</option>
              <option value="ngung_su_dung">Ngừng sử dụng (ngung_su_dung)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Hình ảnh (Tải lên)</label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={onImageUpload}
              className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
            />
            {(roomModal.data.images && roomModal.data.images.length > 0) && (
              <div className="flex flex-wrap gap-2 mt-2">
                {roomModal.data.images.map((image, index) => (
                  <div key={index} className="relative w-16 h-16 rounded-md overflow-hidden border border-outline-variant group">
                    <img src={image} alt="room" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        const newImages = [...roomModal.data.images];
                        const [removedImage] = newImages.splice(index, 1);
                        if (removedImage?.startsWith('blob:')) {
                          URL.revokeObjectURL(removedImage);
                        }
                        const imageFiles = (roomModal.data.imageFiles || [])
                          .filter((item) => item?.preview !== removedImage);
                        updateData({ images: newImages, imageFiles });
                      }}
                      className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Xóa ảnh"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30 select-none">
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
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RoomModal;
