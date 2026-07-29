const memory = new Map();

export const readStoreJson = (key, fallback = null) => {
  try {
    const raw = memory.get(key);
    return raw === undefined ? fallback : JSON.parse(raw);
  } catch (error) {
    console.warn(`Could not read API store key "${key}":`, error);
    return fallback;
  }
};

export const writeStoreJson = (key, value) => {
  memory.set(key, JSON.stringify(value));
  return value;
};

export const getStoreItem = (key) => memory.get(key) ?? null;
export const setStoreItem = (key, value) => memory.set(key, String(value));
export const removeStoreItem = (key) => memory.delete(key);

export const listStoreKeys = () => Array.from(memory.keys());

export const clearStoreByPrefix = (prefix) => {
  listStoreKeys().forEach((key) => {
    if (key.startsWith(prefix)) {
      memory.delete(key);
    }
  });
};

export const memoryStorage = {
  get length() {
    return memory.size;
  },
  getItem(key) {
    return getStoreItem(key);
  },
  setItem(key, value) {
    setStoreItem(key, value);
  },
  removeItem(key) {
    removeStoreItem(key);
  },
  key(index) {
    return listStoreKeys()[index] ?? null;
  },
  clear() {
    memory.clear();
  }
};

let redirectAfterLogin = '';

export const setRedirectAfterLogin = (value) => {
  redirectAfterLogin = value || '';
};

export const consumeRedirectAfterLogin = () => {
  const value = redirectAfterLogin;
  redirectAfterLogin = '';
  return value;
};
