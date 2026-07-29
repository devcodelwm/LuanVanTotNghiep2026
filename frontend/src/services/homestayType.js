import { readJson, writeJson } from '../utils/storage.js';
import { STORAGE_KEYS } from '../constants/storage.js';
import { apiDelete, apiGet, apiPost } from './apiClient.js';

const getLoaiHomestayKey = () => STORAGE_KEYS.HOMESTAY_TYPES;
const getCanHomestayKey = () => STORAGE_KEYS.HOMESTAY_CANS;
const getRoomsLegacyKey = () => STORAGE_KEYS.ROOMS_LEGACY;

const readLoaiList = () => {
  const list = readJson(null, getLoaiHomestayKey(), []);
  return Array.isArray(list) ? list : [];
};

const writeLoaiList = (list) => {
  writeJson(null, getLoaiHomestayKey(), Array.isArray(list) ? list : []);
};

const readCanList = () => {
  const list = readJson(null, getCanHomestayKey(), []);
  return Array.isArray(list) ? list : [];
};

const writeCanList = (list) => {
  writeJson(null, getCanHomestayKey(), Array.isArray(list) ? list : []);
};

const listFrom = (value) => Array.isArray(value) ? value.filter(Boolean) : [];
const normalizeImageUrl = (value) => {
  const url = typeof value === 'string' ? value.trim() : '';
  return /^(data:|blob:)/i.test(url) ? '' : url;
};
const imageListFrom = (value) => listFrom(value).map(normalizeImageUrl).filter(Boolean);

const nextIdFor = (list) => {
  const numericIds = list.map(item => Number(item?.id)).filter(Number.isFinite);
  return numericIds.length ? Math.max(...numericIds) + 1 : 1;
};

const normalizeSurchargeType = (value) => {
  if (value === 'phan_tram' || value === '%') return 'phan_tram';
  return 'tien_mat';
};

export const getLoaiHomestays = () => readLoaiList();

const upsertLoai = (list, item) => {
  const nextList = Array.isArray(list) ? [...list] : [];
  const index = nextList.findIndex(row => String(row?.id) === String(item?.id));
  if (index >= 0) {
    nextList[index] = normalizeLoaiHomestay({ ...nextList[index], ...item }, readCanList());
  } else {
    nextList.push(normalizeLoaiHomestay(item, readCanList()));
  }
  return nextList;
};

export const saveLoaiHomestay = async (data) => {
  const payload = { ...data };
  if (payload.id === null || payload.id === undefined || payload.id === '') {
    delete payload.id;
  }

  const response = await apiPost('/loai-homestay', payload);
  const savedItem = response.data || payload;
  const list = upsertLoai(readLoaiList(), savedItem);
  writeLoaiList(list);
  syncHomerRooms();
  return list;
};

export const saveLoaiHomestayLocal = (data) => {
  const list = readLoaiList();
  let savedItem = null;
  const index = list.findIndex(item => String(item.id) === String(data.id));

  if (index >= 0) {
    list[index] = normalizeLoaiHomestay({ ...list[index], ...data }, readCanList());
    savedItem = list[index];
  } else {
    const nextData = { ...data };
    if (!nextData.id) {
      nextData.id = nextIdFor(list);
    }
    savedItem = normalizeLoaiHomestay(nextData, readCanList());
    list.push(savedItem);
  }

  writeLoaiList(list);
  syncHomerRooms();
  return list;
};

export const loadLoaiHomestaysFromApi = async () => {
  const response = await apiGet('/loai-homestay');
  const list = Array.isArray(response.data)
    ? response.data.map(item => normalizeLoaiHomestay(item, readCanList()))
    : [];
  writeLoaiList(list);
  syncHomerRooms();
  return list;
};

export const deleteLoaiHomestay = async (id) => {
  await apiDelete(`/loai-homestay/${id}`);
  const list = readLoaiList().filter(item => String(item.id) !== String(id));
  writeLoaiList(list);

  syncHomerRooms();
  return list;
};

export const normalizeLoaiHomestay = (item, canList = []) => {
  const id = item.id;
  const images = [
    ...imageListFrom(item.images),
    ...imageListFrom(item.extraImages),
    item.image,
    item.hinh_anh
  ].map(normalizeImageUrl).filter(Boolean);
  const uniqueImages = [...new Set(images)];
  const numberOfUnits = canList.filter(can => String(can.loai_homestay_id) === String(id)).length;

  return {
    ...item,
    name: item.name ?? item.ten_loai ?? '',
    description: item.description ?? item.mo_ta ?? '',
    maxGuests: Number(item.maxGuests ?? item.suc_chua ?? 0),
    price: Number(item.price ?? item.gia_goc ?? 0),
    ten_loai: item.ten_loai ?? item.name ?? '',
    mo_ta: item.mo_ta ?? item.description ?? '',
    image: uniqueImages[0] || '',
    images: uniqueImages,
    extraImages: uniqueImages.slice(1),
    amenities: listFrom(item.amenities),
    area: Number(item.area ?? item.dien_tich ?? 0),
    bedrooms: Number(item.bedrooms ?? item.so_phong_ngu ?? 1),
    bathrooms: Number(item.bathrooms ?? item.so_phong_tam ?? 1),
    suc_chua: Number(item.suc_chua ?? item.maxGuests ?? 0),
    so_luong_can: Number(item.so_luong_can ?? numberOfUnits ?? 0),
    gia_goc: Number(item.gia_goc ?? item.price ?? 0),
    gia_tri_phu_thu_cuoi_tuan: Number(item.gia_tri_phu_thu_cuoi_tuan || 0),
    gia_tri_phu_thu_ngay_le: Number(item.gia_tri_phu_thu_ngay_le || 0),
    trang_thai: item.trang_thai || 'hoat_dong'
  };
};

export const normalizeLocalHomestayData = () => {
  try {
    const cans = readCanList();
    const current = readLoaiList();
    const normalized = current.map(item => normalizeLoaiHomestay(item, cans));
    writeLoaiList(normalized);
    writeJson(null, getRoomsLegacyKey(), normalized.map(item => mapToOldRoom(item)));
  } catch (error) {
    console.error('Could not normalize homestay data from API cache:', error);
  }
};

export const isLegacyDefaultRoomList = () => false;

export const mapToOldRoom = (item) => ({
  id: item.id,
  name: item.ten_loai ?? item.name ?? '',
  price: Number(item.gia_goc ?? item.price ?? 0),
  description: item.mo_ta ?? item.description ?? '',
  maxGuests: Number(item.suc_chua ?? item.maxGuests ?? 0),
  image: normalizeImageUrl(item.image),
  images: imageListFrom(item.images),
  extraImages: imageListFrom(item.extraImages),
  amenities: listFrom(item.amenities),
  area: item.area ?? null,
  bedrooms: item.bedrooms ?? null,
  bathrooms: item.bathrooms ?? null,
  gia_tri_phu_thu_cuoi_tuan: Number(item.gia_tri_phu_thu_cuoi_tuan || 0),
  gia_tri_phu_thu_ngay_le: Number(item.gia_tri_phu_thu_ngay_le || 0),
  trang_thai: item.trang_thai
});

export const mapToNewLoai = (room) => ({
  ...room,
  ten_loai: room.ten_loai ?? room.name ?? '',
  gia_goc: Number(room.gia_goc ?? room.price ?? 0),
  mo_ta: room.mo_ta ?? room.description ?? '',
  suc_chua: Number(room.suc_chua ?? room.maxGuests ?? 0),
  image: normalizeImageUrl(room.image),
  images: imageListFrom(room.images),
  extraImages: imageListFrom(room.extraImages),
  amenities: listFrom(room.amenities),
  area: room.area ?? null,
  bedrooms: room.bedrooms ?? null,
  bathrooms: room.bathrooms ?? null,
  gia_tri_phu_thu_cuoi_tuan: Number(room.gia_tri_phu_thu_cuoi_tuan || 0),
  gia_tri_phu_thu_ngay_le: Number(room.gia_tri_phu_thu_ngay_le || 0),
  trang_thai: room.trang_thai || 'hoat_dong'
});

export const syncHomerRooms = () => {
  const oldRooms = getLoaiHomestays().map(item => mapToOldRoom(item));
  writeJson(null, getRoomsLegacyKey(), oldRooms);
};

export const refreshLoaiHomestayCounts = (cans = readCanList()) => {
  const types = getLoaiHomestays().map(item => ({
    ...normalizeLoaiHomestay(item, cans),
    so_luong_can: cans.filter(can => String(can.loai_homestay_id) === String(item.id)).length
  }));
  writeLoaiList(types);
  syncHomerRooms();
};

export const buildListingFromCan = (can, loai) => {
  if (!can || !loai) return null;

  const imageList = [
    ...imageListFrom(can.images),
    ...imageListFrom(can.extraImages),
    can.image,
    can.hinh_anh
  ].map(normalizeImageUrl).filter(Boolean);
  const uniqueImages = [...new Set(imageList)];
  const typeName = loai.ten_loai || loai.name || '';
  const unitCode = can.ten_can || '';

  return {
    ...loai,
    ...can,
    id: can.id,
    canId: can.id,
    ten_can: unitCode,
    loai_id: loai.id,
    loai_homestay_id: can.loai_homestay_id,
    name: [typeName, unitCode].filter(Boolean).join(' - '),
    image: uniqueImages[0] || '',
    images: uniqueImages,
    extraImages: uniqueImages.slice(1),
    price: Number(loai.price ?? loai.gia_goc ?? loai.gia_co_ban ?? can.price ?? 0),
    maxGuests: Number(loai.maxGuests ?? loai.suc_chua ?? can.maxGuests ?? 0),
    description: loai.description ?? loai.mo_ta ?? ''
  };
};

export const getListingByCanId = (canId) => {
  if (!canId) return null;
  const can = readCanList().find(item => String(item.id) === String(canId));
  if (!can) return null;
  const loai = readLoaiList().find(item => String(item.id) === String(can.loai_homestay_id));
  return buildListingFromCan(can, loai);
};
