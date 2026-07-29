import { STORAGE_KEYS } from '../constants/storage.js';
import { apiDelete, apiGet, apiPost } from './apiClient.js';
import { readStoreJson, writeStoreJson } from './apiStore.js';

// --- Helpers ---
const getMaintenancesKey = () => STORAGE_KEYS.MAINTENANCES;

const readMaintenances = () => {
  return readStoreJson(getMaintenancesKey(), []);
};

const writeMaintenances = (list) => {
  return writeStoreJson(getMaintenancesKey(), Array.isArray(list) ? list : []);
};

const upsertMaintenance = (list, item) => {
  const nextList = Array.isArray(list) ? [...list] : [];
  const idx = nextList.findIndex(row => String(row?.id) === String(item?.id));
  if (idx >= 0) {
    nextList[idx] = { ...nextList[idx], ...item };
  } else {
    nextList.push(item);
  }
  return nextList;
};

// --- Core CRUD ---
export const getMaintenances = () => {
  return readMaintenances();
};

export const saveMaintenance = async (data) => {
  const payload = { ...data };
  if (payload.id === null || payload.id === undefined || payload.id === '') {
    delete payload.id;
  }

  const response = await apiPost('/bao-tri-can', payload);
  const savedItem = response.data || payload;
  const list = upsertMaintenance(readMaintenances(), savedItem);
  return writeMaintenances(list);
};

export const loadMaintenancesFromApi = async () => {
  const response = await apiGet('/metadata');
  const metadata = response.data || {};
  const list = Array.isArray(metadata.bao_tri_can) ? metadata.bao_tri_can : [];
  return writeMaintenances(list);
};

export const deleteMaintenance = (id) => {
  let list = readMaintenances();
  list = list.filter(item => String(item.id) !== String(id));
  writeMaintenances(list);
  apiDelete(`/bao-tri-can/${id}`).catch(error => {
    console.warn('Could not delete bao_tri_can from API:', error);
  });
  return list;
};
