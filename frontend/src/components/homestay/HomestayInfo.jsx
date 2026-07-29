const defaultItems = [
  { key: 'bedrooms', icon: 'bed', label: 'Phòng ngủ' },
  { key: 'bathrooms', icon: 'bathroom', label: 'Phòng tắm' },
  { key: 'area', icon: 'aspect_ratio', label: 'Diện tích', suffix: 'm²' }
];

const HomestayInfo = ({ homestay, items = defaultItems, className = '' }) => {
  if (!homestay) return null;

  const visibleItems = items
    .map(item => ({ ...item, value: homestay[item.key] }))
    .filter(item => item.value !== undefined && item.value !== null && item.value !== '');

  if (visibleItems.length === 0) {
    return (
      <div className="rounded-2xl bg-surface-container p-4 text-sm font-semibold text-on-surface-variant">
        Chưa có thông tin cơ bản từ backend
      </div>
    );
  }

  return (
    <div className={['grid grid-cols-2 md:grid-cols-4 gap-4', className].filter(Boolean).join(' ')}>
      {visibleItems.map((item) => (
        <div key={item.key} className="flex flex-col items-center justify-center bg-surface-container rounded-2xl p-4 text-center gap-2">
          <span className="material-symbols-outlined text-primary text-[28px]">{item.icon}</span>
          <span className="text-xs text-on-surface-variant">{item.label}</span>
          <span className="font-bold text-on-surface">
            {item.value}{item.suffix ? ` ${item.suffix}` : ''}
          </span>
        </div>
      ))}
    </div>
  );
};

export default HomestayInfo;
