const getMaintenanceTag = (status) => {
  if (status === 'dang_bao_tri') {
    return {
      className: 'bg-amber-50 text-amber-700 border border-amber-200',
      text: 'Đang tiến hành'
    };
  }

  if (status === 'hoan_thanh') {
    return {
      className: 'bg-green-50 text-green-700 border border-green-200',
      text: 'Đã hoàn thành'
    };
  }

  return {
    className: 'bg-surface-container text-on-surface-variant',
    text: 'Đang lên lịch'
  };
};

const parseMaintenanceDate = (value) => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  date.setHours(0, 0, 0, 0);
  return date;
};

const getMaintenanceDisplayStatus = (maintenance) => {
  if (maintenance.trang_thai === 'hoan_thanh') return 'hoan_thanh';

  const start = parseMaintenanceDate(maintenance.ngay_bat_dau);
  const end = parseMaintenanceDate(maintenance.ngay_ket_thuc);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (end && end < today) return 'hoan_thanh';
  if (start && end && start <= today && today <= end) return 'dang_bao_tri';
  return maintenance.trang_thai || 'dang_len_lich';
};

const formatVietnamDateTime = (value) => {
  if (!value) return 'Chưa chọn';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date).replace(',', '');
};

const MaintenanceModal = ({
  maintenanceModal,
  setMaintenanceModal,
  onSubmit,
  onEdit,
  onDelete,
  renderCalendarMonth
}) => {
  if (!maintenanceModal.show || !maintenanceModal.canData) return null;

  const closeModal = () => setMaintenanceModal((prev) => ({ ...prev, show: false }));
  const updateForm = (partial) => {
    setMaintenanceModal((prev) => ({ ...prev, form: { ...prev.form, ...partial } }));
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-[150] transition-opacity duration-300 p-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[720px] max-w-[90vw] animate-scaleUp text-left flex flex-col gap-4 max-h-[90vh] min-h-[480px] overflow-hidden">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30 shrink-0">
          <h3 className="font-bold text-sm text-on-surface uppercase tracking-wider flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-600 font-bold">build_circle</span>
            Lịch bảo trì - <span className="text-primary font-bold">{maintenanceModal.canData.ten_can}</span>
          </h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6 flex-grow min-h-0 py-1">
          <form onSubmit={onSubmit} className="flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto border-r border-outline-variant/20 pr-4">
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-on-surface-variant uppercase">Thời gian bảo trì *</label>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-outline-variant/30 bg-surface-container px-3 py-2">
                  <div className="text-[10px] font-bold uppercase text-on-surface-variant">Bắt đầu</div>
                  <div className={`mt-1 text-sm ${maintenanceModal.form.ngay_bat_dau ? 'font-bold text-on-surface' : 'text-on-surface-variant'}`}>
                    {formatVietnamDateTime(maintenanceModal.form.ngay_bat_dau)}
                  </div>
                </div>
                <div className="rounded-xl border border-outline-variant/30 bg-surface-container px-3 py-2">
                  <div className="text-[10px] font-bold uppercase text-on-surface-variant">Kết thúc</div>
                  <div className={`mt-1 text-sm ${maintenanceModal.form.ngay_ket_thuc ? 'font-bold text-on-surface' : 'text-on-surface-variant'}`}>
                    {formatVietnamDateTime(maintenanceModal.form.ngay_ket_thuc)}
                  </div>
                </div>
              </div>
              <div className="min-h-[16px] text-[11px] font-medium text-amber-700">
                {!maintenanceModal.form.ngay_bat_dau
                  ? 'Chọn ngày bắt đầu trên lịch.'
                  : !maintenanceModal.form.ngay_ket_thuc
                    ? 'Đã chọn ngày bắt đầu, tiếp tục chọn ngày kết thúc.'
                    : 'Đã chọn đủ khoảng thời gian bảo trì.'}
              </div>
              <div className="bg-surface-container-low rounded-2xl border border-outline-variant/30 p-3">
                {renderCalendarMonth()}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-on-surface-variant uppercase">Lý do bảo trì *</label>
              <textarea
                required
                value={maintenanceModal.form.ly_do}
                onChange={(event) => updateForm({ ly_do: event.target.value })}
                rows={3}
                className="min-h-[92px] rounded-xl border border-outline-variant bg-transparent px-3 py-2 text-xs resize-y focus:border-primary"
                placeholder="Mô tả sự cố hỏng hóc hoặc mục đích nâng cấp..."
              />
            </div>

            <button
              type="submit"
              className="w-full shrink-0 whitespace-nowrap rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-on-primary shadow-sm transition-opacity hover:opacity-90"
            >
              Thiết lập lịch bảo trì
            </button>
          </form>

          <div className="flex min-h-0 min-w-0 flex-col gap-4">
            <span className="font-extrabold text-[10px] text-on-surface-variant uppercase tracking-wider block">Các lịch bảo trì đã thiết lập</span>
            {maintenanceModal.list.length === 0 ? (
              <div className="text-center py-10 bg-surface-container/20 rounded-2xl text-on-surface-variant text-xs border border-outline-variant/30 select-none">
                Chưa có lịch bảo trì nào được ghi nhận cho căn này.
              </div>
            ) : (
              <div className="flex-1 min-h-0 space-y-3 overflow-y-auto pr-1">
                {maintenanceModal.list.map((maintenance) => {
                  const tag = getMaintenanceTag(getMaintenanceDisplayStatus(maintenance));

                  return (
                    <div key={maintenance.id} className="relative rounded-2xl border border-outline-variant/30 bg-surface-container-low p-3 pr-20 text-xs">
                      <button
                        type="button"
                        onClick={() => onEdit(maintenance)}
                        className="absolute top-3 right-12 flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant/40 bg-surface text-on-surface-variant shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                        title="Sửa lịch"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(maintenance.id)}
                        className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-lg border border-error/20 bg-error/10 text-error shadow-sm transition-colors hover:bg-error/15"
                        title="Xóa lịch"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${tag.className}`}>{tag.text}</span>
                        <span className="font-semibold text-on-surface">
                          {formatVietnamDateTime(maintenance.ngay_bat_dau)} - {formatVietnamDateTime(maintenance.ngay_ket_thuc)}
                        </span>
                      </div>

                      <p className="italic text-on-surface-variant leading-relaxed">"{maintenance.ly_do}"</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-outline-variant/30 shrink-0 select-none">
          <button
            type="button"
            onClick={closeModal}
            className="whitespace-nowrap rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-on-primary shadow-sm transition-opacity hover:opacity-90"
          >
            Hoàn tất đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceModal;
