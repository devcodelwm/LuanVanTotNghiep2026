import Button from '../ui/Button';
import CartEmpty from './CartEmpty';

const CartPanel = ({ items = [], renderItem, pricing, canCheckout = false, onCheckout, onBrowse, className = '' }) => {
  if (!items.length) {
    return <CartEmpty onBrowse={onBrowse} />;
  }

  return (
    <div className={['grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]', className].join(' ')}>
      <div className="space-y-3">
        {items.map((item) => renderItem(item))}
      </div>
      <aside className="rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-4">
        {pricing}
        <Button className="mt-4 w-full" disabled={!canCheckout} onClick={onCheckout}>Thanh toan</Button>
      </aside>
    </div>
  );
};

export default CartPanel;
