const Button = ({
  type = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  children,
  ...props
}) => {
  const variants = {
    primary: 'bg-primary text-on-primary hover:opacity-90 shadow-sm',
    secondary: 'bg-secondary-container text-on-secondary-container hover:opacity-90',
    outline: 'border border-outline-variant text-on-surface hover:bg-surface-container',
    ghost: 'text-on-surface hover:bg-surface-container',
    danger: 'bg-red-600 text-white hover:bg-red-700'
  };

  const sizes = {
    sm: 'h-9 px-3 text-xs',
    md: 'h-11 px-4 text-sm',
    lg: 'h-12 px-5 text-sm'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
