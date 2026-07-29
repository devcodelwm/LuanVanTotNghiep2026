const Input = ({
  label,
  error,
  className = '',
  inputClassName = '',
  ...props
}) => {
  return (
    <label className={['block', className].join(' ')}>
      {label ? <span className="mb-1.5 block text-xs font-bold text-on-surface-variant">{label}</span> : null}
      <input
        className={[
          'h-11 w-full rounded-lg border bg-surface-container-lowest px-3 text-sm text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/60 focus:border-primary',
          error ? 'border-red-400' : 'border-outline-variant/60',
          inputClassName
        ].join(' ')}
        {...props}
      />
      {error ? <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span> : null}
    </label>
  );
};

export default Input;
