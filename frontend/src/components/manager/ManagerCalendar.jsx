import CalendarMonth from '../calendar/CalendarMonth';

const ManagerCalendar = ({
  baseDate,
  onPreviousMonth,
  onNextMonth,
  getDayState,
  onDayClick,
  onDayMouseEnter,
  onDayMouseLeave,
  legend,
  className = ''
}) => {
  return (
    <div className={['rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-sm', className].join(' ')}>
      <CalendarMonth
        baseDate={baseDate || new Date()}
        showNavigation
        onPreviousMonth={onPreviousMonth}
        onNextMonth={onNextMonth}
        getDayState={getDayState}
        onDayClick={onDayClick}
        onDayMouseEnter={onDayMouseEnter}
        onDayMouseLeave={onDayMouseLeave}
      />
      {legend ? <div className="mt-4 border-t border-outline-variant/40 pt-3">{legend}</div> : null}
    </div>
  );
};

export default ManagerCalendar;
