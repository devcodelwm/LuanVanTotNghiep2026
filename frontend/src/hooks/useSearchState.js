import { useCallback, useState } from 'react';
import { DEFAULT_LIMITS, STORAGE_KEYS } from '../constants';
import { readJson, writeJson } from '../utils';

const pad2 = (value) => String(value).padStart(2, '0');

export const defaultSearchState = {
  checkIn: null,
  checkOut: null,
  adults: 1,
  children: 0,
  infants: 0,
  category: '',
  minPrice: 0,
  maxPrice: DEFAULT_LIMITS.DEFAULT_MAX_PRICE,
  minRating: 'all',
  amenities: []
};

const normalizeSearchDate = (value) => {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

export const normalizeSearchState = (searchState = {}) => ({
  ...defaultSearchState,
  ...searchState,
  checkIn: normalizeSearchDate(searchState.checkIn),
  checkOut: normalizeSearchDate(searchState.checkOut)
});

export const getStoredSearchState = () => ({
  ...normalizeSearchState(readJson(null, STORAGE_KEYS.SEARCH_STATE, {}))
});

export const saveStoredSearchState = (searchState) => {
  const normalized = normalizeSearchState(searchState || {});
  writeJson(null, STORAGE_KEYS.SEARCH_STATE, normalized);
  return normalized;
};

export const useSearchState = () => {
  const [searchState, setSearchState] = useState(getStoredSearchState);

  const persistSearchState = useCallback((nextState) => {
    const resolved = typeof nextState === 'function' ? nextState(searchState) : nextState;
    const merged = saveStoredSearchState({ ...searchState, ...resolved });
    setSearchState(merged);
    return merged;
  }, [searchState]);

  const resetSearchState = useCallback(() => {
    const nextState = saveStoredSearchState(defaultSearchState);
    setSearchState(nextState);
    return nextState;
  }, []);

  return {
    searchState,
    setSearchState: persistSearchState,
    resetSearchState
  };
};
