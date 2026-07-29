import { readStoreJson, writeStoreJson } from './apiStore.js';

export const ensureInitialized = () => true;

export const readJson = (key, fallback = null) => {
  return readStoreJson(key, fallback);
};

export const writeJson = (key, value) => {
  return writeStoreJson(key, value);
};
