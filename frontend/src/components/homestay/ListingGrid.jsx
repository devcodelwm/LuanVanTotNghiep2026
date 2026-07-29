import EmptyState from '../ui/EmptyState';

const ListingGrid = ({ items = [], renderItem, emptyTitle = 'Khong co du lieu', emptyDescription = '', className = '' }) => {
  if (!items.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className={['grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', className].join(' ')}>
      {items.map((item) => renderItem(item))}
    </div>
  );
};

export default ListingGrid;
