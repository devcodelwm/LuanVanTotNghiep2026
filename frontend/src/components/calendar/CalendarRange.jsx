import CalendarMonth from './CalendarMonth';

const CalendarRange = ({
  baseDate,
  months = 2,
  monthClassName = '',
  wrapperClassName = 'grid grid-cols-1 sm:grid-cols-2 gap-6',
  ...calendarProps
}) => {
  return (
    <div className={wrapperClassName}>
      {Array.from({ length: months }).map((_, index) => (
        <div key={index} className={monthClassName}>
          <CalendarMonth
            baseDate={baseDate}
            monthOffset={index}
            showNavigation={false}
            {...calendarProps}
          />
        </div>
      ))}
    </div>
  );
};

export default CalendarRange;
