import { storageKeyFor } from '../constants/storage.js';
import { apiGet, apiPost, apiPut } from './apiClient.js';
import { clearStoreByPrefix, listStoreKeys, readStoreJson, writeStoreJson } from './apiStore.js';

const rememberApiFailure = (error) => console.warn('Homer API booking sync failed:', error);

const getBookingsKey = (email) => storageKeyFor.bookings(email);

const readUserBookings = (email) => {
  return readStoreJson(getBookingsKey(email), []);
};

const writeUserBookings = (email, bookings) => {
  const nextBookings = Array.isArray(bookings) ? bookings : [];
  return writeStoreJson(getBookingsKey(email), nextBookings);
};

const clearBookingKeys = () => {
  clearStoreByPrefix('homer_bookings_');
};

const writeGroupedBookings = (bookings) => {
  const grouped = {};

  clearBookingKeys();

  (Array.isArray(bookings) ? bookings : []).forEach((booking) => {
    const email = booking.userEmail || booking.customerEmail || 'guest@homer.com';
    if (!grouped[email]) grouped[email] = [];
    grouped[email].push(booking);
  });

  Object.entries(grouped).forEach(([email, rows]) => writeUserBookings(email, rows));
};

const withUserBookingIndexes = (bookings) => {
  const indexesByEmail = {};

  return (Array.isArray(bookings) ? bookings : []).map((booking) => {
    const userEmail = booking.userEmail || booking.customerEmail || 'guest@homer.com';
    const userBookingIndex = indexesByEmail[userEmail] || 0;
    indexesByEmail[userEmail] = userBookingIndex + 1;

    return {
      ...booking,
      userEmail,
      userBookingIndex
    };
  });
};

export const getUserBookings = (email) => {
  if (!email) return [];
  return readUserBookings(email);
};

export const saveUserBookings = (email, bookings) => {
  if (!email) return [];
  const nextBookings = writeUserBookings(email, bookings);
  apiPut('/bookings', { email, bookings: nextBookings }).catch(rememberApiFailure);
  return nextBookings;
};

export const saveUserBookingsWithApi = async (email, bookings) => {
  if (!email) return [];
  const nextBookings = writeUserBookings(email, bookings);
  const response = await apiPut('/bookings', { email, bookings: nextBookings });
  const savedBookings = Array.isArray(response.data) ? response.data : nextBookings;
  writeUserBookings(email, savedBookings);
  return savedBookings;
};

export const prependUserBooking = (email, booking) => {
  const bookings = getUserBookings(email);
  return saveUserBookings(email, [booking, ...bookings].filter(Boolean));
};

export const getAllBookings = () => {
  const allBookings = [];

  listStoreKeys().forEach((key) => {
    if (!key || !key.startsWith('homer_bookings_')) return;

    try {
      const userBookings = readStoreJson(key, []);
      const userEmail = key.replace('homer_bookings_', '');

      if (Array.isArray(userBookings)) {
        userBookings.forEach((booking, index) => {
          allBookings.push({
            ...booking,
            userEmail,
            userBookingIndex: index
          });
        });
      }
    } catch (error) {
      console.warn('Could not read booking data:', error);
    }
  });

  return allBookings;
};

export const getBookings = (email = null) => {
  return email ? getUserBookings(email) : getAllBookings();
};

export const getAllUserBookings = getAllBookings;

export const markLocalBookingPaymentFailed = (bookingCode) => {
  const code = String(bookingCode || '').trim();
  if (!code) return;

  listStoreKeys().forEach((key) => {
    if (!key || !key.startsWith('homer_bookings_')) return;

    const bookings = readStoreJson(key, []);
    if (!Array.isArray(bookings)) return;

    const updated = bookings.map((booking) => (
      String(booking?.code || '').trim() === code
        ? { ...booking, status: 'thanh_toan_that_bai' }
        : booking
    ));
    if (JSON.stringify(updated) !== JSON.stringify(bookings)) {
      writeStoreJson(key, updated);
    }
  });
};

// Kept for older flows that explicitly remove a local booking snapshot.
export const removeLocalBookingByCode = (bookingCode) => {
  const code = String(bookingCode || '').trim();
  if (!code) return;

  listStoreKeys().forEach((key) => {
    if (!key || !key.startsWith('homer_bookings_')) return;
    const bookings = readStoreJson(key, []);
    if (!Array.isArray(bookings)) return;
    const filtered = bookings.filter((booking) => String(booking?.code || '').trim() !== code);
    if (filtered.length !== bookings.length) writeStoreJson(key, filtered);
  });
};

export const updateAllUserBookings = (updater) => {
  listStoreKeys().forEach((key) => {
    if (!key || !key.startsWith('homer_bookings_')) return;

    const email = key.replace('homer_bookings_', '');
    const bookings = getUserBookings(email);
    const nextBookings = updater(bookings, email);

    if (Array.isArray(nextBookings)) {
      saveUserBookings(email, nextBookings);
    }
  });
};

export const createBooking = async (bookingData, email) => {
  const bookingEmail = email || bookingData?.customerEmail;
  if (!bookingEmail) throw new Error('Email đặt phòng là bắt buộc.');

  const response = await apiPost('/bookings', { email: bookingEmail, booking: bookingData });
  const savedBooking = response.data || bookingData;
  const bookings = getUserBookings(bookingEmail);
  writeUserBookings(bookingEmail, [savedBooking, ...bookings].filter(Boolean));
  return savedBooking;
};

export const loadBookingsFromApi = async (email) => {
  if (!email) return [];
  const response = await apiGet(`/bookings?email=${encodeURIComponent(email)}`);
  const bookings = Array.isArray(response.data) ? response.data : [];
  writeUserBookings(email, bookings);
  return bookings;
};

export const loadAllBookingsFromApi = async () => {
  const response = await apiGet('/bookings');
  const bookings = Array.isArray(response.data) ? response.data : [];
  writeGroupedBookings(bookings);
  return withUserBookingIndexes(bookings);
};
