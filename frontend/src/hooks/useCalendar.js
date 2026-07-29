import { useCallback, useMemo, useState } from 'react';
import { resetTime } from '../utils';

export const useCalendar = (initialBaseDate = new Date()) => {
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [hoveredDate, setHoveredDate] = useState(null);
  const [baseDate, setBaseDate] = useState(() => {
    const date = new Date(initialBaseDate);
    date.setDate(1);
    date.setHours(0, 0, 0, 0);
    return date;
  });

  const clearDates = useCallback(() => {
    setCheckIn(null);
    setCheckOut(null);
    setHoveredDate(null);
  }, []);

  const selectDate = useCallback((date) => {
    const nextDate = resetTime(date);
    setCheckIn((currentCheckIn) => {
      setCheckOut((currentCheckOut) => {
        if (!currentCheckIn || currentCheckOut || nextDate < currentCheckIn) {
          return null;
        }
        if (nextDate.getTime() === currentCheckIn.getTime()) {
          return null;
        }
        return nextDate;
      });

      if (!currentCheckIn || checkOut || nextDate < currentCheckIn) {
        return nextDate;
      }
      if (nextDate.getTime() === currentCheckIn.getTime()) {
        return null;
      }
      return currentCheckIn;
    });
  }, [checkOut]);

  const goToPreviousMonth = useCallback(() => {
    setBaseDate((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1));
  }, []);

  const goToNextMonth = useCallback(() => {
    setBaseDate((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1));
  }, []);

  return useMemo(() => ({
    checkIn,
    checkOut,
    hoveredDate,
    baseDate,
    setCheckIn,
    setCheckOut,
    setHoveredDate,
    setBaseDate,
    selectDate,
    clearDates,
    goToPreviousMonth,
    goToNextMonth
  }), [baseDate, checkIn, checkOut, clearDates, goToNextMonth, goToPreviousMonth, hoveredDate, selectDate]);
};

