import Input from '../ui/Input';
import Select from '../ui/Select';

const ManagerSearch = ({
  value,
  onChange,
  placeholder = 'Tìm kiếm...',
  countLabel,
  filters = [],
  actions,
  className = ''
}) => {
  return (
    <div className={['flex flex-col gap-3 rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between', className].join(' ')}>
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
        <div className="relative min-w-[240px] flex-1">
          <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-on-surface-variant">
            search
          </span>
          <Input
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            placeholder={placeholder}
            inputClassName="pl-10"
          />
        </div>

        {filters.map((filter) => (
          <Select
            key={filter.key || filter.label}
            value={filter.value}
            onChange={(event) => filter.onChange?.(event.target.value)}
            options={filter.options || []}
            className="min-w-[180px]"
          />
        ))}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3">
        {countLabel ? <span className="text-xs font-bold text-on-surface-variant">{countLabel}</span> : null}
        {actions}
      </div>
    </div>
  );
};

export default ManagerSearch;
