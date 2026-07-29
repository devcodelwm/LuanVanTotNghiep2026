import { STORAGE_KEYS } from '../constants/storage.js';
import { apiDelete, apiPost } from './apiClient.js';
import { readStoreJson, writeStoreJson } from './apiStore.js';

// --- Helpers ---
const getHolidaysKey = () => STORAGE_KEYS.HOLIDAYS;

const readHolidays = () => {
  return readStoreJson(getHolidaysKey(), []);
};

const writeHolidays = (list) => {
  writeStoreJson(getHolidaysKey(), list);
};

// --- Core CRUD ---
export const getHolidays = () => {
  return readHolidays();
};

export const saveHoliday = (data) => {
  let list = readHolidays();
  let savedItem = null;
  const idx = list.findIndex(item => String(item.id) === String(data.id));
  if (idx > -1) {
    list[idx] = { ...list[idx], ...data };
    savedItem = list[idx];
  } else {
    if (!data.id) {
      data.id = list.length > 0 ? Math.max(...list.map(x => x.id)) + 1 : 1;
    }
    savedItem = data;
    list.push(savedItem);
  }
  writeHolidays(list);
  apiPost('/ngay-le', savedItem).catch(error => {
    console.warn('Could not save ngay_le to API:', error);
  });
  return list;
};

export const deleteHoliday = (id) => {
  let list = readHolidays();
  list = list.filter(item => String(item.id) !== String(id));
  writeHolidays(list);
  apiDelete(`/ngay-le/${id}`).catch(error => {
    console.warn('Could not delete ngay_le from API:', error);
  });
  return list;
};
