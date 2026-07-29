const CouponList = ({
  coupons,
  filteredCoupons,
  couponQuery,
  onQueryChange,
  onEditCoupon,
  onDeleteCoupon,
  getCouponUsageCount
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex gap-3 items-center shadow-sm select-none">
        <div className="relative flex-grow max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          <input
            type="text"
            value={couponQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm kiếm mã giảm giá..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0"
          />
        </div>
        <span className="ml-auto text-[10px] text-on-surface-variant font-bold">
          Hiển thị {filteredCoupons.length} / {coupons.length} mã
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Mã giảm giá (Code)</th>
                <th className="p-4">Chiết khấu</th>
                <th className="p-4">Đơn hàng tối thiểu</th>
                <th className="p-4">Thời gian hiệu lực</th>
                <th className="p-4">Lượt sử dụng</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredCoupons.map((coupon) => {
                const count = getCouponUsageCount(coupon.code);
                return (
                  <tr key={coupon.code} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                    <td className="p-4 font-black text-primary text-sm uppercase">{coupon.code}</td>
                    <td className="p-4 font-bold text-on-surface">
                      {coupon.type === 'tien_mat'
                        ? `${Number(coupon.discount || 0).toLocaleString('vi-VN')}đ`
                        : `${coupon.discount}%`}
                    </td>
                    <td className="p-4 font-bold text-on-surface-variant">{(coupon.minPrice || 0).toLocaleString('vi-VN')}đ</td>
                    <td className="p-4 text-on-surface-variant">
                      {coupon.ngay_bat_dau && coupon.ngay_ket_thuc
                        ? `${new Date(coupon.ngay_bat_dau).toLocaleDateString('vi-VN')} - ${new Date(coupon.ngay_ket_thuc).toLocaleDateString('vi-VN')}`
                        : 'Không giới hạn thời gian'}
                    </td>
                    <td className="p-4 font-semibold">
                      {count} / {coupon.gioi_han_su_dung || '∞'}
                    </td>
                    <td className="p-4 text-right select-none">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEditCoupon(coupon)}
                          className="p-2 border border-outline-variant hover:border-primary hover:text-primary rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Sửa mã"
                        >
                          <span className="material-symbols-outlined text-[16px] text-primary">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCoupon(coupon.code)}
                          className="p-2 border border-outline-variant hover:border-error hover:text-error rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                          title="Xóa mã"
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

export default CouponList;
