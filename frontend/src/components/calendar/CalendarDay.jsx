const CalendarDay = ({
  date,
  children,
  className = '',
  disabled = false,
  selectable = true,
  title = '',
  onClick,
  onMouseEnter,
  onMouseLeave,
  as: Component = 'div'
}) => {
  const interactive = selectable && !disabled;

  return (
    <Component
      type={Component === 'button' ? 'button' : undefined}
      disabled={Component === 'button' ? !interactive : undefined}
      className={className}
      title={title}
      role={Component === 'div' && interactive ? 'button' : undefined}
      onClick={() => interactive && onClick?.(date)}
      onMouseEnter={() => interactive && onMouseEnter?.(date)}
      onMouseLeave={() => onMouseLeave?.(date)}
    >
      {children ?? date.getDate()}
    </Component>
  );
};

export default CalendarDay;
