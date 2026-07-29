import Button from '../ui/Button';

const CartAvailableList = ({ items = [], onAdd, className = '' }) => {
  return (
    <div className={['space-y-2', className].join(' ')}>
      {items.map((item) => (
        <div key={item.id || item.canId} className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant/50 p-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-on-surface">{item.ten_can || item.name || 'Can homestay'}</div>
            <div className="text-xs text-on-surface-variant">{Number(item.price || 0).toLocaleString('vi-VN')}d/dem</div>
          </div>
          <Button size="sm" variant="outline" onClick={() => onAdd?.(item)}>Them</Button>
        </div>
      ))}
    </div>
  );
};

export default CartAvailableList;
