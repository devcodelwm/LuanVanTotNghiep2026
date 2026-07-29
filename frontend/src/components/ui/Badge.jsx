const Badge = ({ variant = 'neutral', className = '', children }) => {
  const variants = {
    neutral: 'bg-surface-container text-on-surface-variant',
    success: 'bg-green-50 text-green-700 border border-green-100',
    warning: 'bg-amber-50 text-amber-700 border border-amber-100',
    danger: 'bg-red-50 text-red-700 border border-red-100',
    primary: 'bg-primary/10 text-primary border border-primary/10'
  };

  return (
    <span className={[
      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold',
      variants[variant] || variants.neutral,
      className
    ].join(' ')}>
      {children}
    </span>
  );
};

export default Badge;
