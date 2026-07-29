const MONTH_PRICE_CONFIGS = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: `T${index + 1}`
}));

const sanitizeNonNegativeDecimal = (value) => String(value)
  .replace(/,/g, '.')
  .replace(/[^0-9.]/g, '')
  .replace(/(\..*)\./g, '$1');

const PriceConfig = ({
  roomTypes,
  monthlyPriceAdjustments,
  onPriceConfigChange,
  onSavePriceConfig,
  onMonthlyPriceConfigChange,
  onSaveMonthlyPriceConfig
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant/30 bg-surface-container-low flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-on-surface">Cấu hình giá</h3>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">
              Quản lý phụ thu cuối tuần và phụ thu ngày lễ theo từng loại homestay.
            </p>
          </div>
          <span className="material-symbols-outlined text-primary text-[22px]">payments</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low/60 border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Loại homestay</th>
                <th className="p-4">Giá gốc / đêm</th>
                <th className="p-4 text-center">Phụ thu cuối tuần (%)</th>
                <th className="p-4 text-center">Phụ thu ngày lễ (%)</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {roomTypes.map((type) => (
                <tr key={`price-config-${type.id}`} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[18px]">{type.icon || 'hotel'}</span>
                      <span className="font-bold text-on-surface text-sm">{type.name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-extrabold text-primary">
                    {(type.price || 0).toLocaleString('vi-VN')}đ
                  </td>
                  <td className="p-4">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={type.gia_tri_phu_thu_cuoi_tuan ?? ''}
                      onKeyDown={(event) => {
                        if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                      }}
                      onChange={(event) => onPriceConfigChange(type.id, 'gia_tri_phu_thu_cuoi_tuan', sanitizeNonNegativeDecimal(event.target.value))}
                      className="w-28 mx-auto block text-center rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 text-xs font-bold"
                    />
                  </td>
                  <td className="p-4">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={type.gia_tri_phu_thu_ngay_le ?? ''}
                      onKeyDown={(event) => {
                        if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
                      }}
                      onChange={(event) => onPriceConfigChange(type.id, 'gia_tri_phu_thu_ngay_le', sanitizeNonNegativeDecimal(event.target.value))}
                      className="w-28 mx-auto block text-center rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 px-3 text-xs font-bold"
                    />
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSavePriceConfig(type)}
                      className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity shadow-sm"
                    >
                      Lưu
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant/30 bg-surface-container-low flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-on-surface">Giá theo tháng</h3>
            <p className="text-[11px] text-on-surface-variant font-medium mt-0.5">
              Chọn tháng trong năm và nhập tỷ lệ % tăng/giảm trực tiếp trên giá gốc. Áp dụng chung cho tất cả loại homestay.
            </p>
          </div>
          <button
            type="button"
            onClick={onSaveMonthlyPriceConfig}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity shadow-sm flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">save</span>
            Lưu
          </button>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 xl:grid-cols-12 gap-2">
            {MONTH_PRICE_CONFIGS.map((month) => {
              const value = monthlyPriceAdjustments[month.value] ?? 0;
              return (
                <label key={`monthly-adjustment-${month.value}`} className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-on-surface-variant text-center">{month.label}</span>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      value={value}
                      onChange={(event) => onMonthlyPriceConfigChange(month.value, event.target.value)}
                      className="w-full text-center rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2 pl-2 pr-6 text-[11px] font-bold"
                      placeholder="0"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-on-surface-variant font-bold">%</span>
                  </div>
                </label>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-on-surface-variant font-medium">
            Ví dụ: nhập 15 là tăng 15%, nhập -10 là giảm 10% trên giá gốc của các đêm trong tháng đó.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PriceConfig;
