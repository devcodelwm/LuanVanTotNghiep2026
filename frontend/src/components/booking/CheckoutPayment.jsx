import { formatCurrencyVi } from '../../utils/price';

const paymentOptions = [
  { value: 'bank', label: 'Thanh toán QR qua SePay', icon: 'qr_code_2' }
];

const CheckoutPayment = ({ paymentMethod, onPaymentMethodChange, totals }) => {
  return (
    <section className="space-y-4">
      <div className="grid gap-3">
        {paymentOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onPaymentMethodChange?.(option.value)}
            className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${paymentMethod === option.value ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'}`}
          >
            <span className="material-symbols-outlined">{option.icon}</span>
            <span className="font-bold">{option.label}</span>
          </button>
        ))}
      </div>

      <div className="rounded-lg bg-surface-container p-4 text-sm">
        <div className="flex justify-between">
          <span>Số tiền cần thanh toán trước</span>
          <strong className="text-primary">{formatCurrencyVi(totals?.deposit)}</strong>
        </div>
        <div className="mt-2 flex justify-between text-on-surface-variant">
          <span>Thanh toán khi nhận phòng</span>
          <span>{formatCurrencyVi(totals?.remaining)}</span>
        </div>
      </div>
    </section>
  );
};

export default CheckoutPayment;
