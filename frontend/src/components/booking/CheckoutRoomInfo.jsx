import { formatCurrencyVi } from '../../utils/price';

const CheckoutRoomInfo = ({
  room,
  cartItems = [],
  isCartMode = false,
  checkInLabel,
  checkOutLabel,
  guestCount,
  totalRooms,
  nights,
  priceDetails
}) => {
  const rows = isCartMode ? cartItems : room ? [room] : [];

  return (
    <section className="space-y-4">
      <div className="rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4">
        <div className="mb-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <div>
            <p className="text-xs font-bold uppercase text-on-surface-variant">Nhận phòng</p>
            <p className="font-bold text-on-surface">{checkInLabel}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-on-surface-variant">Trả phòng</p>
            <p className="font-bold text-on-surface">{checkOutLabel}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-on-surface-variant">Số khách</p>
            <p className="font-bold text-on-surface">{guestCount || 1}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-on-surface-variant">Số căn</p>
            <p className="font-bold text-on-surface">{totalRooms || rows.length || 1}</p>
          </div>
        </div>

        <div className="space-y-3">
          {rows.map((item, index) => (
            <div key={item.id || item.can_homestay_id || index} className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
              <img src={item.image || item.hinh_anh || '/favicon.svg'} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-extrabold text-on-surface">{item.ten_loai || item.name || item.roomName || 'Homestay'}</h3>
                <p className="mt-1 text-xs font-medium text-on-surface-variant">{item.ten_can || item.roomCode || item.address || 'Homer Complex'}</p>
              </div>
              <p className="text-right text-sm font-extrabold text-primary">{formatCurrencyVi(item.price || item.gia_ngay_thuong)}</p>
            </div>
          ))}
        </div>
      </div>

      {priceDetails ? (
        <div className="rounded-lg bg-surface-container p-4 text-sm">
          <div className="flex justify-between"><span>{nights || 0} đêm</span><strong>{formatCurrencyVi(priceDetails.baseTotal)}</strong></div>
          <div className="mt-2 flex justify-between text-on-surface-variant"><span>Phụ thu cuối tuần</span><span>{formatCurrencyVi(priceDetails.weekendSurchargeTotal)}</span></div>
          <div className="mt-2 flex justify-between text-on-surface-variant"><span>Phụ thu ngày lễ</span><span>{formatCurrencyVi(priceDetails.holidaySurchargeTotal)}</span></div>
          <div className="mt-3 flex justify-between border-t border-outline-variant/50 pt-3 text-base font-extrabold text-on-surface">
            <span>Tổng tạm tính</span>
            <span>{formatCurrencyVi(priceDetails.grandTotal)}</span>
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default CheckoutRoomInfo;
