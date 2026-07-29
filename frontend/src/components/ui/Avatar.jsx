const Avatar = ({ src, name = 'U', size = 'md', className = '' }) => {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base'
  };
  const initials = String(name || 'U').trim().charAt(0).toUpperCase() || 'U';

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={['rounded-full object-cover', sizes[size] || sizes.md, className].join(' ')}
      />
    );
  }

  return (
    <span className={[
      'inline-flex items-center justify-center rounded-full bg-primary/10 font-extrabold text-primary',
      sizes[size] || sizes.md,
      className
    ].join(' ')}>
      {initials}
    </span>
  );
};

export default Avatar;
