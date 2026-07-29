import CalendarDay from './CalendarDay';
import { MONTH_LABELS, WEEKDAY_LABELS } from './constants';

const getMonthOffset = (year, month) => {
  const firstDay = new Date(year, month, 1).getDay();
  return firstDay === 0 ? 6 : firstDay - 1;
};

const CalendarMonth = ({
  baseDate,
  monthOffset = 0,
  monthLabels = MONTH_LABELS,
  weekdayLabels = WEEKDAY_LABELS,
  showHeader = true,
  showWeekdays = true,
  showNavigation = false,
  onPreviousMonth,
  onNextMonth,
  getDayState,
  renderDay,
  onDayClick,
  onDayMouseEnter,
  onDayMouseLeave,
  rootClassName = 'select-none',
  headerClassName = 'flex items-center justify-between mb-3',
  monthLabelClassName = 'font-semibold text-sm text-on-surface',
  weekdaysClassName = 'grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70 mb-2',
  gridClassName = 'grid grid-cols-7 gap-y-1 text-center',
  spacerClassName = '',
  navButtonClassName = 'w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors',
  dayComponent = 'div'
}) => {
  const monthDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + monthOffset, 1);
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const offset = getMonthOffset(year, month);
  const lastDay = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < offset; i += 1) {
    cells.push(<div key={`spacer-${monthOffset}-${i}`} className={spacerClassName} />);
  }

  for (let day = 1; day <= lastDay; day += 1) {
    const date = new Date(year, month, day);
    date.setHours(0, 0, 0, 0);
    const dayState = getDayState?.(date) || {};

    cells.push(
      renderDay ? (
        renderDay(date, dayState)
      ) : (
        <CalendarDay
          key={`day-${monthOffset}-${day}`}
          as={dayComponent}
          date={date}
          className={dayState.className || 'cal-day-btn'}
          disabled={dayState.disabled}
          selectable={dayState.selectable}
          title={dayState.title}
          onClick={onDayClick}
          onMouseEnter={onDayMouseEnter}
          onMouseLeave={onDayMouseLeave}
        />
      )
    );
  }

  return (
    <div className={rootClassName}>
      {showHeader && (
        <div className={headerClassName}>
          {showNavigation ? (
            <button type="button" onClick={onPreviousMonth} className={navButtonClassName}>
              <span className="material-symbols-outlined text-base">chevron_left</span>
            </button>
          ) : null}
          <span className={monthLabelClassName}>{monthLabels[month]} {year}</span>
          {showNavigation ? (
            <button type="button" onClick={onNextMonth} className={navButtonClassName}>
              <span className="material-symbols-outlined text-base">chevron_right</span>
            </button>
          ) : null}
        </div>
      )}

      {showWeekdays && (
        <div className={weekdaysClassName}>
          {weekdayLabels.map((label) => <div key={label}>{label}</div>)}
        </div>
      )}

      <div className={gridClassName}>{cells}</div>
    </div>
  );
};

export default CalendarMonth;
