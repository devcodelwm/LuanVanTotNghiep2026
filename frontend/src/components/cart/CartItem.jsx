import Button from '../ui/Button';

const formatCurrency = (value) => `${Number(value || 0).toLocaleString('vi-VN')}đ`;

const CartItem = ({
  item,
  checked = true,
  onToggle,
  onRemove,
  children,
  label,
  pricing,
  dailyBasePrice,
  dateLabel,
  showDailyPrice = false,
  showPricing = true,
  compact = false,
  highlightChecked = false
}) => {
  const isSelectionItem = label || pricing || dailyBasePrice !== undefined;
  const shouldShowPricing = showPricing !== false;
  const shouldShowDailyPrice = showDailyPrice || shouldShowPricing;

  if (isSelectionItem) {
    const wrapperClass = compact
      ? 'flex gap-3 rounded-xl border border-outline-variant/30 bg-surface-container/20 p-3 transition-colors hover:bg-surface-container/40'
      : `flex gap-3 rounded-2xl border p-3 transition-colors ${highlightChecked && checked ? 'border-primary/30 bg-primary/5' : 'border-outline-variant/30 bg-surface-container-lowest'}`;
    const checkboxClass = compact
      ? 'mt-1 h-4 w-4 cursor-pointer rounded border-outline-variant text-primary focus:ring-primary'
      : 'mt-1 h-5 w-5 shrink-0 cursor-pointer rounded border-outline-variant text-primary focus:ring-primary';
    const titleClass = compact
      ? 'truncate text-xs font-bold text-on-surface'
      : 'truncate text-sm font-bold text-on-surface';
    const priceClass = compact
      ? 'mt-1 block text-[10px] font-extrabold text-primary'
      : 'mt-2 block text-sm font-extrabold text-primary';
    const detailsClass = compact ? 'mt-1 space-y-1' : 'mt-2 flex flex-col gap-1';
    const badgeClass = compact
      ? 'inline-block w-max rounded border px-1.5 py-0.5 text-[9px] font-semibold'
      : 'inline-block w-max rounded border px-1.5 py-0.5 text-[10px] font-semibold';
    const totalClass = compact
      ? 'mt-0.5 block text-[10px] font-extrabold text-primary'
      : 'mt-1 block text-sm font-extrabold text-primary';

    return (
      <div className={wrapperClass}>
        <input
          type="checkbox"
          checked={checked}
          onChange={() => onToggle?.(item)}
          className={checkboxClass}
        />
        <div className="min-w-0 flex-grow">
          <div className="flex items-start justify-between gap-2">
            <span className={titleClass}>{label || `${item?.ten_can || ''} - ${item?.name || item?.ten_loai || 'Homestay'}`}</span>
            <button
              type="button"
              onClick={() => onRemove?.(item)}
              className={compact ? 'shrink-0 text-on-surface-variant/40 transition-colors hover:text-primary' : 'shrink-0 p-1 text-on-surface-variant transition-colors hover:text-error'}
            >
              <span className={compact ? 'material-symbols-outlined text-base' : 'material-symbols-outlined text-[20px]'}>delete</span>
            </button>
          </div>

          {shouldShowDailyPrice && dailyBasePrice !== undefined ? (
            <span className={priceClass}>{formatCurrency(dailyBasePrice)} / đêm</span>
          ) : null}

          {dateLabel ? (
            <span className={compact ? 'mt-1 block text-[10px] text-on-surface-variant' : 'mt-1 block text-xs text-on-surface-variant'}>
              {dateLabel}
            </span>
          ) : null}

          {shouldShowPricing && pricing ? (
            <div className={detailsClass}>
              {pricing.weekendSurchargeTotal > 0 ? (
                <span className={`${badgeClass} border-amber-200/40 bg-amber-50/60 text-amber-700`}>
                  Phụ thu cuối tuần: +{formatCurrency(pricing.weekendSurchargeTotal)}
                </span>
              ) : null}
              {pricing.holidaySurchargeTotal > 0 ? (
                <span className={`${badgeClass} border-red-200/40 bg-red-50/60 text-red-700`}>
                  Phụ thu ngày lễ: +{formatCurrency(pricing.holidaySurchargeTotal)}
                </span>
              ) : null}
              <span className={totalClass}>{formatCurrency(pricing.grandTotal)}</span>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <article className="rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-4">
      <div className="flex items-start gap-3">
        {onToggle ? (
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(item)}
            className="mt-1 h-4 w-4 accent-primary"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-extrabold text-on-surface">{item?.name || item?.ten_loai || 'Homestay'}</h3>
          <p className="mt-1 text-xs text-on-surface-variant">{item?.ten_can || item?.roomCode || ''}</p>
          {children ? <div className="mt-3">{children}</div> : null}
        </div>
        {onRemove ? <Button size="sm" variant="ghost" onClick={() => onRemove(item)}>Xóa</Button> : null}
      </div>
    </article>
  );
};

export default CartItem;
