const CategoryTabs = ({ categories = [], activeCategory = 'all', onChange, className = '' }) => {
  const isAllActive = activeCategory === 'all' || activeCategory === '';

  return (
    <div id="category-filters" className={['flex flex-grow items-center gap-6 overflow-x-auto hide-scrollbar py-2 pr-4 select-none', className].join(' ')}>
      <button
        type="button"
        onClick={() => onChange?.('all')}
        className={`flex min-w-max flex-col items-center gap-2 border-b-2 pb-2 transition-all ${
          isAllActive
            ? 'border-on-surface text-on-surface opacity-100'
            : 'border-transparent text-on-surface-variant opacity-70 hover:text-on-surface hover:opacity-100'
        }`}
      >
        <span className="material-symbols-outlined text-[28px]">home</span>
        <span className={`font-label-sm text-label-sm ${isAllActive ? 'font-semibold' : ''}`}>Tất cả</span>
      </button>

      {categories.map((category) => {
        const value = String(category.id ?? category.value ?? '');
        const active = String(activeCategory) === value;

        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange?.(value)}
            className={`flex min-w-max flex-col items-center gap-2 border-b-2 pb-2 transition-all ${
              active
                ? 'border-on-surface text-on-surface opacity-100'
                : 'border-transparent text-on-surface-variant opacity-70 hover:text-on-surface hover:opacity-100'
            }`}
          >
            <span className="material-symbols-outlined text-[28px]">{category.icon || 'hotel'}</span>
            <span className={`font-label-sm text-label-sm ${active ? 'font-semibold' : ''}`}>{category.ten_loai || category.label || category.name || value}</span>
          </button>
        );
      })}
    </div>
  );
};

export default CategoryTabs;
