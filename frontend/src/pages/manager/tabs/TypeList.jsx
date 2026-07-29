const TypeList = ({
  roomTypes,
  filteredTypes,
  rooms,
  typeQuery,
  onQueryChange,
  onEditType,
  onDeleteType
}) => {
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex gap-3 items-center shadow-sm select-none">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          <input
            type="text"
            value={typeQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm kiếm loại homestay..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0"
          />
        </div>
        <span className="ml-auto text-[10px] text-on-surface-variant font-bold">
          Hiển thị {filteredTypes.length} / {roomTypes.length} loại
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Tên loại Homestay</th>
                <th className="p-4 text-center">Biểu tượng</th>
                <th className="p-4">Giá niêm yết</th>
                <th className="p-4">Sức chứa</th>
                <th className="p-4 text-center">Số lượng căn</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredTypes.map((type) => {
                const typeCansCount = rooms.filter((can) => can.loai_homestay_id === type.id).length;
                return (
                  <tr key={type.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                    <td className="p-4 font-bold text-on-surface text-sm">{type.name}</td>
                    <td className="p-4 text-center">
                      <span className="material-symbols-outlined text-primary text-[20px]">{type.icon || 'hotel'}</span>
                    </td>
                    <td className="p-4 font-extrabold text-primary">
                      {type.price.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="p-4 font-semibold text-on-surface-variant">
                      Tối đa {type.maxGuests} khách
                    </td>
                    <td className="p-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                        {typeCansCount} căn
                      </span>
                    </td>
                    <td className="p-4 text-right select-none">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEditType(type)}
                          className="p-2 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Sửa loại"
                        >
                          <span className="material-symbols-outlined text-[16px] text-primary">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteType(type.id)}
                          className="p-2 border border-outline-variant hover:border-error hover:text-error rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Xóa loại"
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

export default TypeList;
