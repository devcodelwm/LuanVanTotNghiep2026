import { memoryStorage } from '../services/apiStore.js';

export const readJson = (_storage, key, fallback = null) => {
  try {
    const raw = memoryStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`Could not read JSON storage key "${key}":`, error);
    return fallback;
  }
};

export const writeJson = (_storage, key, value) => {
  memoryStorage.setItem(key, JSON.stringify(value));
  return value;
};

export const removeKeys = (_storage, keys) => {
  keys.forEach((key) => memoryStorage.removeItem(key));
};
