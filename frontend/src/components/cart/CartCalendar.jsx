import CalendarRange from '../calendar/CalendarRange';

const CartCalendar = ({
  checkIn,
  checkOut,
  baseDate,
  hoveredDate,
  getDayState,
  onDateClick,
  onHoverDate,
  onPreviousMonth,
  onNextMonth,
  onClear,
  className = ''
}) => {
  return (
    <div className={['rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-sm', className].join(' ')}>
      <CalendarRange
        baseDate={baseDate || new Date()}
        checkIn={checkIn}
        checkOut={checkOut}
        hoveredDate={hoveredDate}
        getDayState={getDayState}
        onDateClick={onDateClick}
        onHoverDate={onHoverDate}
        onPreviousMonth={onPreviousMonth}
        onNextMonth={onNextMonth}
      />
      {(checkIn || checkOut) && onClear ? (
        <button type="button" onClick={onClear} className="mt-3 w-full text-center text-xs font-bold text-primary hover:underline">
          Xóa ngày đã chọn
        </button>
      ) : null}
    </div>
  );
};

export default CartCalendar;
