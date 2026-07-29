import EmptyState from '../ui/EmptyState';

const CartEmpty = ({ onBrowse }) => (
  <EmptyState
    icon="event_note"
    title="Gio hang trong"
    description="Chua co can homestay nao trong gio hang."
    actionLabel={onBrowse ? 'Kham pha phong' : undefined}
    onAction={onBrowse}
  />
);

export default CartEmpty;
