const CartPricing = ({ subtotal = 0, discount = 0, deposit = 0, total = 0, className = '' }) => {
  const format = (value) => Number(value || 0).toLocaleString('vi-VN') + 'd';

  return (
    <div className={['space-y-2 text-sm', className].join(' ')}>
      <div className="flex justify-between text-on-surface-variant">
        <span>Tam tinh</span>
        <span>{format(subtotal)}</span>
      </div>
      {discount ? (
        <div className="flex justify-between text-primary">
          <span>Giam gia</span>
          <span>-{format(discount)}</span>
        </div>
      ) : null}
      {deposit ? (
        <div className="flex justify-between text-on-surface-variant">
          <span>Dat coc</span>
          <span>{format(deposit)}</span>
        </div>
      ) : null}
      <div className="border-t border-outline-variant/40 pt-2">
        <div className="flex justify-between text-base font-extrabold text-on-surface">
          <span>Tong cong</span>
          <span>{format(total)}</span>
        </div>
      </div>
    </div>
  );
};

export default CartPricing;
