import Button from '../ui/Button';
import Input from '../ui/Input';
import { formatCurrencyVi } from '../../utils/price';

const CheckoutPromo = ({
  promoCode,
  promoError,
  appliedCoupon,
  depositPct,
  depositCash,
  depositError,
  totals,
  onPromoChange,
  onApplyPromo,
  onDepositPctChange,
  onDepositCashChange
}) => {
  return (
    <section className="space-y-5">
      <form onSubmit={onApplyPromo} className="rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4">
        <label className="text-xs font-bold uppercase text-on-surface-variant">Mã giảm giá</label>
        <div className="mt-2 flex gap-2">
          <Input className="flex-1" value={promoCode} onChange={(event) => onPromoChange?.(event.target.value)} placeholder="Nhập mã giảm giá" />
          <Button type="submit">Áp dụng</Button>
        </div>
        {promoError ? <p className="mt-2 text-xs font-bold text-error">{promoError}</p> : null}
        {appliedCoupon ? <p className="mt-2 text-xs font-bold text-green-700">Đã áp dụng mã {appliedCoupon.code}</p> : null}
      </form>

      <div className="rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Tỷ lệ đặt cọc (%)" type="number" min="30" max="100" value={depositPct} onChange={onDepositPctChange} />
          <Input label="Số tiền đặt cọc" value={depositCash} onChange={onDepositCashChange} />
        </div>
        {depositError ? <p className="mt-2 text-xs font-bold text-error">{depositError}</p> : null}
        <p className="mt-2 text-xs font-medium text-on-surface-variant">Tỷ lệ đặt cọc bắt buộc từ 30% đến 100%.</p>
      </div>

      <div className="rounded-lg bg-surface-container p-4 text-sm">
        <div className="flex justify-between"><span>Tạm tính</span><strong>{formatCurrencyVi(totals?.subtotal)}</strong></div>
        <div className="mt-2 flex justify-between text-green-700"><span>Giảm giá</span><strong>-{formatCurrencyVi(totals?.discount)}</strong></div>
        <div className="mt-3 flex justify-between border-t border-outline-variant/50 pt-3 text-base font-extrabold">
          <span>Tổng thanh toán</span>
          <span>{formatCurrencyVi(totals?.grandTotal)}</span>
        </div>
        <div className="mt-2 flex justify-between text-primary"><span>Cọc trước</span><strong>{formatCurrencyVi(totals?.deposit)}</strong></div>
        <div className="mt-1 flex justify-between text-on-surface-variant"><span>Còn lại</span><span>{formatCurrencyVi(totals?.remaining)}</span></div>
      </div>
    </section>
  );
};

export default CheckoutPromo;
