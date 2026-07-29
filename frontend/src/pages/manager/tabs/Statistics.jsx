const Statistics = ({ adminStats }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 select-none">
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl font-bold">monetization_on</span>
          </div>
          <div>
            <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Tổng doanh thu duyệt</p>
            <h3 className="text-lg font-black text-on-surface mt-0.5">{adminStats.totalRevenue.toLocaleString('vi-VN')}đ</h3>
            <p className="text-[9px] text-emerald-600/80 font-semibold mt-0.5">Đã gồm cọc giữ lại từ đơn hủy</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/5 text-primary border border-primary/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl font-bold">account_balance_wallet</span>
          </div>
          <div>
            <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Tiền cọc giữ khách</p>
            <h3 className="text-lg font-black text-on-surface mt-0.5">{adminStats.totalDeposit.toLocaleString('vi-VN')}đ</h3>
            <p className="text-[9px] text-on-surface-variant/70 font-semibold mt-0.5">Đang nắm giữ cọc</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl font-bold">receipt_long</span>
          </div>
          <div>
            <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider">Số lượng đơn hàng</p>
            <h3 className="text-lg font-black text-on-surface mt-0.5">{adminStats.totalBookings} đơn</h3>
            <p className="text-[9px] text-on-surface-variant/70 font-semibold mt-0.5">Tổng số đơn đặt homestay</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-5 shadow-sm flex flex-col justify-center">
          <p className="text-[10px] text-on-surface-variant/70 font-bold uppercase tracking-wider mb-2">Trạng thái đơn hàng</p>
          <div className="flex items-center justify-between text-[10px] font-bold text-on-surface-variant space-y-0.5 flex-wrap">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> {adminStats.confirmedCount} Duyệt</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> {adminStats.completedCount} Hoàn thành</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> {adminStats.cancelledCount} Hủy</span>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm">
        <h3 className="font-extrabold text-sm text-on-surface mb-4 uppercase tracking-wider flex items-center gap-2 select-none">
          <span className="material-symbols-outlined text-primary text-base">hotel</span>
          Hiệu suất kinh doanh theo từng loại phòng
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold text-[10px] uppercase tracking-wider select-none">
                <th className="p-3">Tên phòng</th>
                <th className="p-3">Giá phòng / Đêm</th>
                <th className="p-3 text-center">Tổng lượt đặt</th>
                <th className="p-3 text-center">Số đơn đã duyệt</th>
                <th className="p-3">Doanh thu</th>
                <th className="p-3 w-40">Tỷ lệ đóng góp doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {adminStats.roomPerformance.map((roomStat) => {
                const pct = Math.round((roomStat.revenue / adminStats.maxRevenue) * 100);
                return (
                  <tr key={roomStat.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                    <td className="p-3 font-bold text-on-surface">{roomStat.name}</td>
                    <td className="p-3 font-semibold text-on-surface-variant">{roomStat.price.toLocaleString('vi-VN')}đ</td>
                    <td className="p-3 text-center font-bold text-on-surface">{roomStat.totalCount}</td>
                    <td className="p-3 text-center font-bold text-green-600">{roomStat.confirmedCount}</td>
                    <td className="p-3 font-extrabold text-primary">{roomStat.revenue.toLocaleString('vi-VN')}đ</td>
                    <td className="p-3 select-none">
                      <div className="flex items-center gap-2">
                        <div className="flex-grow bg-surface-container h-2 rounded-full overflow-hidden">
                          <div className="bg-primary h-full rounded-full" style={{ width: `${pct}%` }}></div>
                        </div>
                        <span className="font-extrabold text-[10px] text-on-surface-variant/80 min-w-[24px] text-right">{pct}%</span>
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

export default Statistics;
