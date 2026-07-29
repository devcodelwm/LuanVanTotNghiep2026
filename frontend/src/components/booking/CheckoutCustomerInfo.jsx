import Input from '../ui/Input';
import Select from '../ui/Select';
import { sanitizePhone } from '../../utils/validation';
import NationalityField from '../ui/NationalityField';

const CheckoutCustomerInfo = ({
  bookingType,
  onBookingTypeChange,
  customerName,
  customerPhone,
  customerEmail,
  nationality,
  specialNotes,
  arrivalTime,
  onChange
}) => {
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-surface-container p-1">
        <button
          type="button"
          onClick={() => onBookingTypeChange?.('self')}
          className={`rounded-lg py-2.5 text-sm font-bold transition-colors ${bookingType === 'self' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
        >
          Tôi là khách lưu trú
        </button>
        <button
          type="button"
          onClick={() => onBookingTypeChange?.('other')}
          className={`rounded-lg py-2.5 text-sm font-bold transition-colors ${bookingType === 'other' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
        >
          Đặt hộ người khác
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Họ tên" value={customerName} onChange={(event) => onChange?.({ customerName: event.target.value })} />
        <Input label="Số điện thoại" type="tel" inputMode="numeric" maxLength={10} pattern="0[0-9]{9}" value={customerPhone} onChange={(event) => onChange?.({ customerPhone: sanitizePhone(event.target.value) })} />
        <Input label="Email" value={customerEmail} onChange={(event) => onChange?.({ customerEmail: event.target.value })} />
        <NationalityField value={nationality} onChange={(value) => onChange?.({ nationality: value })} required />
      </div>

      <Input label="Thời gian nhận/trả" value={arrivalTime || ''} readOnly />

      <div>
        <label className="text-xs font-bold uppercase text-on-surface-variant">Ghi chú đặc biệt</label>
        <textarea
          value={specialNotes || ''}
          onChange={(event) => onChange?.({ specialNotes: event.target.value })}
          rows={3}
          className="mt-2 w-full resize-none rounded-lg border border-outline-variant bg-surface-container-lowest p-3 text-sm outline-none focus:border-primary"
          placeholder="Yêu cầu thêm nếu có..."
        />
      </div>
    </section>
  );
};

export default CheckoutCustomerInfo;
