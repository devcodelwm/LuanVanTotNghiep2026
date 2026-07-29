import { useMemo } from 'react';
import { formatDateVi } from '../../utils/date';

const monthLabels = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12'
];

const weekdayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const toDateKey = (year, month, day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

const DobPicker = ({
  value,
  disabled = false,
  open = false,
  baseDate,
  showMonthSelect = false,
  showYearSelect = false,
  pickerRef,
  onToggleOpen,
  onBaseDateChange,
  onToggleMonthSelect,
  onToggleYearSelect,
  onChange
}) => {
  const currentBaseDate = baseDate || new Date(1990, 0, 1);
  const year = currentBaseDate.getFullYear();
  const month = currentBaseDate.getMonth();

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const result = [];
    for (let nextYear = currentYear; nextYear >= 1900; nextYear--) {
      result.push(nextYear);
    }
    return result;
  }, []);

  const selectedDateKey = useMemo(() => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return toDateKey(date.getFullYear(), date.getMonth(), date.getDate());
  }, [value]);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const items = [];

    for (let spacer = 0; spacer < offset; spacer++) {
      items.push(<div key={`spacer-${spacer}`} />);
    }

    for (let day = 1; day <= lastDay; day++) {
      const dateKey = toDateKey(year, month, day);
      const selected = selectedDateKey === dateKey;
      items.push(
        <button
          key={dateKey}
          type="button"
          onClick={() => onChange?.(dateKey)}
          className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${selected ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface hover:bg-surface-container hover:text-primary'}`}
        >
          {day}
        </button>
      );
    }

    return items;
  }, [month, onChange, selectedDateKey, year]);

  return (
    <div className="relative flex flex-col gap-1.5" ref={pickerRef}>
      <label className="text-xs font-bold uppercase text-on-surface-variant">Ngày sinh</label>
      <button
        type="button"
        disabled={disabled}
        onClick={onToggleOpen}
        className={`flex rounded-lg border border-outline-variant/60 px-3 py-2.5 text-left text-xs transition-colors ${disabled ? 'cursor-not-allowed bg-surface-container-lowest' : 'bg-surface-container-lowest hover:border-primary'} ${!value ? 'text-on-surface-variant' : 'text-on-surface'}`}
      >
        <span className="flex-1">{value ? formatDateVi(value) : 'Chọn ngày sinh'}</span>
        <span className="material-symbols-outlined text-base">calendar_month</span>
      </button>

      {open ? (
        <div className="absolute left-0 top-full z-[50] mt-2 w-[280px] rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-xl">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-lg border border-outline-variant/60 bg-surface px-2 py-1.5 text-xs font-bold text-on-surface"
                onClick={onToggleMonthSelect}
              >
                <span>{monthLabels[month]}</span>
                <span className="material-symbols-outlined text-base">expand_more</span>
              </button>
              {showMonthSelect ? (
                <div className="absolute left-0 top-full z-[60] mt-1 max-h-40 w-[120px] overflow-y-auto rounded-lg border border-outline-variant/50 bg-surface-container-lowest py-1 shadow-xl">
                  {monthLabels.map((label, index) => (
                    <button
                      key={label}
                      type="button"
                      className={`block w-full px-3 py-2 text-left text-xs ${month === index ? 'bg-primary text-on-primary font-bold' : 'text-on-surface hover:bg-surface-container'}`}
                      onClick={() => onBaseDateChange?.(new Date(year, index, 1))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="relative w-[90px]">
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-lg border border-outline-variant/60 bg-surface px-2 py-1.5 text-xs font-bold text-on-surface"
                onClick={onToggleYearSelect}
              >
                <span>{year}</span>
                <span className="material-symbols-outlined text-base">expand_more</span>
              </button>
              {showYearSelect ? (
                <div className="absolute right-0 top-full z-[60] mt-1 max-h-40 w-full overflow-y-auto rounded-lg border border-outline-variant/50 bg-surface-container-lowest py-1 text-center shadow-xl">
                  {years.map((nextYear) => (
                    <button
                      key={nextYear}
                      type="button"
                      className={`block w-full px-2 py-2 text-xs ${year === nextYear ? 'bg-primary text-on-primary font-bold' : 'text-on-surface hover:bg-surface-container'}`}
                      onClick={() => onBaseDateChange?.(new Date(nextYear, month, 1))}
                    >
                      {nextYear}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center text-[10px] font-bold text-on-surface-variant/70">
            {weekdayLabels.map((label) => <div key={label}>{label}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center">{cells}</div>
        </div>
      ) : null}
    </div>
  );
};

export default DobPicker;
