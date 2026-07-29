import { storageKeyFor } from '../constants';
import { readJson, writeJson } from '../utils';
import { apiGet, apiPut } from './apiClient.js';

const rememberApiFailure = (error) => console.warn('Homer API favorites sync failed:', error);

export const getFavorites = (email) => {
  if (!email) return {};
  return readJson(null, storageKeyFor.favorites(email), {});
};

export const saveFavorites = (email, favorites) => {
  if (!email) return {};
  const nextFavorites = writeJson(null, storageKeyFor.favorites(email), favorites || {});
  apiPut('/favorites', { email, favorites: nextFavorites }).catch(rememberApiFailure);
  return nextFavorites;
};

export const clearFavorites = (email) => {
  if (!email) return;
  writeJson(null, storageKeyFor.favorites(email), {});
};

export const toggleFavorite = (email, itemId) => {
  if (!email || !itemId) return {};
  const current = getFavorites(email);
  const next = {
    ...current,
    [String(itemId)]: !current[String(itemId)]
  };
  return saveFavorites(email, next);
};

export const loadFavoritesFromApi = async (email) => {
  if (!email) return {};
  const response = await apiGet(`/favorites?email=${encodeURIComponent(email)}`);
  const favorites = response.data && typeof response.data === 'object' ? response.data : {};
  writeJson(null, storageKeyFor.favorites(email), favorites);
  return favorites;
};
