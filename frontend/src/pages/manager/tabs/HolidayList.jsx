const HolidayList = ({
  holidays,
  filteredHolidays,
  holidayQuery,
  onQueryChange,
  onEditHoliday,
  onDeleteHoliday
}) => {
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex gap-3 items-center shadow-sm select-none">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          <input
            type="text"
            value={holidayQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm tên ngày lễ..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0"
          />
        </div>
        <span className="ml-auto text-[10px] text-on-surface-variant font-bold">
          Hiển thị {filteredHolidays.length} / {holidays.length} ngày lễ
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Tên ngày lễ</th>
                <th className="p-4">Ngày dương lịch</th>
                <th className="p-4 whitespace-nowrap">Lặp hằng năm</th>
                <th className="p-4">Ghi chú</th>
                <th className="p-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredHolidays.map((holiday) => (
                <tr key={holiday.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                  <td className="p-4 font-bold text-on-surface text-sm">
                    <span className="flex items-center gap-1.5 select-none">
                      <span className="material-symbols-outlined text-[16px] text-primary">calendar_today</span>
                      {holiday.ten_ngay_le}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-on-surface whitespace-nowrap">
                    {holiday.ngay_bat_dau && holiday.ngay_ket_thuc && holiday.ngay_bat_dau !== holiday.ngay_ket_thuc
                      ? `Từ ${new Date(holiday.ngay_bat_dau).toLocaleDateString('vi-VN')} đến ${new Date(holiday.ngay_ket_thuc).toLocaleDateString('vi-VN')}`
                      : new Date(holiday.ngay_bat_dau).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    {holiday.lap_lai_hang_nam === 1 ? (
                      <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold">Có lặp</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[10px] font-bold">Chỉ một lần</span>
                    )}
                  </td>
                  <td className="p-4 text-on-surface-variant max-w-xs truncate">{holiday.ghi_chu || 'Không có'}</td>
                  <td className="p-4 text-right select-none whitespace-nowrap">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEditHoliday(holiday)}
                        className="p-2 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                        title="Sửa lễ"
                      >
                        <span className="material-symbols-outlined text-[16px] text-primary">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHoliday(holiday.id)}
                        className="p-2 border border-outline-variant hover:border-error hover:text-error rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                        title="Xóa lễ"
                      >
                        <span className="material-symbols-outlined text-[16px] text-error font-bold">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HolidayList;
