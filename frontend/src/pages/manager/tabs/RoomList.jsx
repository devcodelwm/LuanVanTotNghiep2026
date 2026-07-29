const RoomList = ({
  rooms,
  filteredRooms,
  roomTypes,
  maintenances,
  roomQuery,
  onQueryChange,
  onOpenMaintenance,
  onEditRoom,
  onDeleteRoom
}) => {
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex gap-3 items-center shadow-sm select-none">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          <input
            type="text"
            value={roomQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm tên căn hoặc loại homestay..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0"
          />
        </div>
        <span className="ml-auto text-[10px] text-on-surface-variant font-bold">
          Hiển thị {filteredRooms.length} / {rooms.length} căn homestay
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Tên căn</th>
                <th className="p-4">Loại Homestay</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.map((can) => {
                const typeObj = roomTypes.find((type) => type.id === can.loai_homestay_id);
                const isMaintenance = maintenances.some((maintenance) => (
                  String(maintenance.can_homestay_id) === String(can.id) &&
                  maintenance.trang_thai === 'dang_bao_tri'
                ));

                let badgeClass = 'bg-green-50 text-green-700 border border-green-200';
                let badgeText = 'Đang hoạt động';
                if (can.trang_thai === 'ngung_su_dung') {
                  badgeClass = 'bg-red-50 text-red-700 border border-red-200';
                  badgeText = 'Ngừng sử dụng';
                } else if (isMaintenance) {
                  badgeClass = 'bg-amber-50 text-amber-700 border border-amber-200';
                  badgeText = 'Đang bảo trì';
                }

                return (
                  <tr key={can.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                    <td className="p-4 font-bold text-on-surface text-sm">
                      <span className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px] text-primary">{typeObj?.icon || 'hotel'}</span>
                        {can.ten_can}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-on-surface-variant">{typeObj?.name || 'Chưa phân loại'}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>{badgeText}</span>
                    </td>
                    <td className="p-4 text-right select-none">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenMaintenance(can)}
                          className="p-2 border border-outline-variant hover:border-amber-600 hover:text-amber-600 rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Lịch bảo trì"
                        >
                          <span className="material-symbols-outlined text-[16px] text-amber-600 font-bold">build_circle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditRoom(can)}
                          className="p-2 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Sửa căn"
                        >
                          <span className="material-symbols-outlined text-[16px] text-primary">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRoom(can.id)}
                          className="p-2 border border-outline-variant hover:border-error hover:text-error rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Xóa căn"
                        >
                          <span className="material-symbols-outlined text-[16px] text-error font-bold">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RoomList;
