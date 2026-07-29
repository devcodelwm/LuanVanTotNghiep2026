const Select = ({
  label,
  error,
  className = '',
  selectClassName = '',
  options = [],
  children,
  ...props
}) => {
  const renderedOptions = children || options.map((option) => {
    const value = typeof option === 'object' ? option.value : option;
    const optionLabel = typeof option === 'object' ? option.label : option;

    return (
      <option key={value} value={value} disabled={option.disabled}>
        {optionLabel}
      </option>
    );
  });

  return (
    <label className={['block', className].join(' ')}>
      {label ? <span className="mb-1.5 block text-xs font-bold text-on-surface-variant">{label}</span> : null}
      <select
        className={[
          'h-11 w-full rounded-lg border bg-surface-container-lowest px-3 text-sm text-on-surface outline-none transition-colors focus:border-primary',
          error ? 'border-red-400' : 'border-outline-variant/60',
          selectClassName
        ].join(' ')}
        {...props}
      >
        {renderedOptions}
      </select>
      {error ? <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span> : null}
    </label>
  );
};

export default Select;
