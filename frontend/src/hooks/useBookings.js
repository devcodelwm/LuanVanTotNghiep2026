import { useCallback, useEffect, useState } from 'react';
import { BOOKING_STATUS, storageKeyFor } from '../constants';
import { readJson, writeJson } from '../utils';

const syncCompletedStatus = (booking, now = new Date()) => {
  if (!booking) return booking;
  const checkoutStr = booking.checkOut || booking.checkout;
  if (!checkoutStr) return booking;

  const checkoutAt = new Date(checkoutStr);
  checkoutAt.setHours(12, 0, 0, 0);

  if (booking.status === BOOKING_STATUS.CONFIRMED && now > checkoutAt) {
    return { ...booking, status: BOOKING_STATUS.COMPLETED };
  }

  return booking;
};

export const useBookings = (email) => {
  const [bookings, setBookings] = useState([]);

  const reloadBookings = useCallback(() => {
    if (!email) {
      setBookings([]);
      return [];
    }

    const key = storageKeyFor.bookings(email);
    const stored = readJson(null, key, []);
    const synced = Array.isArray(stored)
      ? stored.map((booking) => syncCompletedStatus(booking)).filter(Boolean)
      : [];

    if (JSON.stringify(stored) !== JSON.stringify(synced)) {
      writeJson(null, key, synced);
    }

    setBookings(synced);
    return synced;
  }, [email]);

  useEffect(() => {
    reloadBookings();
  }, [reloadBookings]);

  return {
    bookings,
    reloadBookings
  };
};
