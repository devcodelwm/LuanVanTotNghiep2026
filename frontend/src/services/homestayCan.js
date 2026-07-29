import { STORAGE_KEYS } from '../constants/storage.js';
import { apiDelete, apiGet, apiPostForm } from './apiClient.js';
import { readStoreJson, writeStoreJson } from './apiStore.js';

// --- Helpers ---
const getCanKey = () => STORAGE_KEYS.HOMESTAY_CANS;

const readCanList = () => {
  return readStoreJson(getCanKey(), []);
};

const writeCanList = (list) => {
  return writeStoreJson(getCanKey(), Array.isArray(list) ? list : []);
};

const normalizeImage = (image) => {
  const value = typeof image === 'string'
    ? image
    : image?.duong_dan || image?.url || image?.path || '';
  return /^(data:|blob:)/i.test(value) ? '' : value;
};

const normalizeCan = (item) => {
  const images = Array.isArray(item.images) ? item.images.map(normalizeImage).filter(Boolean) : [];
  const extraImages = Array.isArray(item.extraImages)
    ? item.extraImages.map(normalizeImage).filter(Boolean)
    : images.slice(1);

  return {
    ...item,
    id: item.canId ?? item.id,
    canId: item.canId ?? item.id,
    loai_homestay_id: item.loai_homestay_id ?? item.loai_id,
    image: normalizeImage(item.image) || images[0] || '',
    images,
    extraImages,
    trang_thai: item.trang_thai || 'hoat_dong'
  };
};

// --- Core CRUD ---
export const getAllCans = () => {
  return readCanList();
};

export const loadAllCansFromApi = async () => {
  const response = await apiGet('/homestay?include_inactive=1');
  const list = Array.isArray(response.data) ? response.data.map(normalizeCan) : [];
  return writeCanList(list);
};

export const saveCan = async (data) => {
  const payload = { ...data };
  const imageFiles = Array.isArray(payload.imageFiles) ? payload.imageFiles : [];
  const existingImages = Array.isArray(payload.images)
    ? payload.images.filter((image) => (
      typeof image === 'string' &&
      !image.startsWith('blob:') &&
      !image.startsWith('data:image/')
    ))
    : [];
  delete payload.imageFiles;
  delete payload.images;

  if (payload.id === null || payload.id === undefined || payload.id === '') {
    delete payload.id;
  }

  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, String(value));
    }
  });
  formData.append('sync_images', '1');
  existingImages.forEach((image) => formData.append('existing_images[]', image));
  imageFiles.forEach((item) => {
    const file = typeof File !== 'undefined' && item?.file instanceof File ? item.file : item;
    if (typeof File !== 'undefined' && file instanceof File) {
      formData.append('image_files[]', file, file.name);
    }
  });

  const response = await apiPostForm('/can-homestay', formData);
  const savedItem = normalizeCan(response.data || payload);
  const list = getAllCans();
  const idx = list.findIndex(item => String(item.id) === String(savedItem.id));
  const nextList = [...list];

  if (idx >= 0) {
    nextList[idx] = { ...nextList[idx], ...savedItem };
  } else {
    nextList.push(savedItem);
  }

  return writeCanList(nextList);
};

export const deleteCan = async (id) => {
  let list = getAllCans();
  await apiDelete(`/can-homestay/${id}`);
  list = list.filter(item => String(item.id) !== String(id));
  return writeCanList(list);
};

export const getCansByType = (typeId) => {
  return getAllCans().filter(c => String(c.loai_homestay_id) === String(typeId));
};

export const getCanById = (canId) => {
  return getAllCans().find(item => String(item.id) === String(canId)) || null;
};

export const getPhysicalRooms = getAllCans;
export const savePhysicalRoom = saveCan;
export const deletePhysicalRoom = deleteCan;
