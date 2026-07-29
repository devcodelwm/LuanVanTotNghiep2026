const initialHolidayData = {
  id: null,
  ten_ngay_le: '',
  ngay_bat_dau: null,
  ngay_ket_thuc: null,
  lap_lai_hang_nam: 1,
  ghi_chu: '',
  calBaseDate: new Date(),
  hoverDate: null
};

const HolidayModal = ({ holidayModal, setHolidayModal, onSubmit, renderCalendarMonth }) => {
  if (!holidayModal.show) return null;

  const closeModal = () => setHolidayModal({ show: false, mode: 'create', data: initialHolidayData });
  const updateData = (partial) => {
    setHolidayModal((prev) => ({ ...prev, data: { ...prev.data, ...partial } }));
  };

  const shiftMonth = (offset) => {
    setHolidayModal((prev) => {
      const nextDate = new Date(prev.data.calBaseDate);
      nextDate.setMonth(nextDate.getMonth() + offset);
      return { ...prev, data: { ...prev.data, calBaseDate: nextDate } };
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[800px] max-w-[95vw] max-h-[90vh] overflow-y-auto animate-scaleUp text-left flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
          <h3 className="font-bold text-lg text-on-surface">{holidayModal.mode === 'create' ? 'Thêm ngày lễ mới' : 'Sửa ngày lễ'}</h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Tên ngày lễ *</label>
            <input
              type="text"
              required
              value={holidayModal.data.ten_ngay_le}
              onChange={(event) => updateData({ ten_ngay_le: event.target.value })}
              placeholder="Ví dụ: Quốc Khánh 2/9"
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Chọn khoảng ngày *</label>
            <div className="bg-surface-container-low border border-outline-variant/50 rounded-2xl p-4 flex flex-col sm:flex-row gap-6 justify-center">
              <div className="flex items-center gap-4 text-primary">
                <button type="button" onClick={() => shiftMonth(-1)} className="p-2 hover:bg-primary/10 rounded-full transition-colors flex items-center justify-center">
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
              </div>
              {renderCalendarMonth(0)}
              <div className="hidden sm:block">
                {renderCalendarMonth(1)}
              </div>
              <div className="flex items-center gap-4 text-primary">
                <button type="button" onClick={() => shiftMonth(1)} className="p-2 hover:bg-primary/10 rounded-full transition-colors flex items-center justify-center">
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            </div>
            {holidayModal.data.ngay_bat_dau && (
              <div className="text-xs font-medium text-primary mt-1">
                Đã chọn: {holidayModal.data.ngay_bat_dau.toLocaleDateString('vi-VN')} {holidayModal.data.ngay_ket_thuc ? `đến ${holidayModal.data.ngay_ket_thuc.toLocaleDateString('vi-VN')}` : ''}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Lặp lại hàng năm</label>
            <select
              value={holidayModal.data.lap_lai_hang_nam}
              onChange={(event) => updateData({ lap_lai_hang_nam: Number(event.target.value) })}
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:ring-0"
            >
              <option value={1}>Lặp lại định kỳ hàng năm</option>
              <option value={0}>Chỉ áp dụng một lần duy nhất</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Ghi chú</label>
            <input
              type="text"
              value={holidayModal.data.ghi_chu}
              onChange={(event) => updateData({ ghi_chu: event.target.value })}
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:border-primary"
            />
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
              Lưu ngày lễ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HolidayModal;
