import { useCallback, useEffect, useState } from 'react';
import { favoritesService } from '../services';

export const useFavorites = (email) => {
  const [favorites, setFavorites] = useState({});

  useEffect(() => {
    if (!email) {
      setFavorites({});
      return;
    }
    setFavorites(favoritesService.getFavorites(email));
    favoritesService.loadFavoritesFromApi(email)
      .then(setFavorites)
      .catch(() => {});
  }, [email]);

  const toggleFavorite = useCallback((itemId) => {
    if (!email || !itemId) return {};
    const next = favoritesService.toggleFavorite(email, itemId);
    setFavorites(next);
    return next;
  }, [email]);

  return {
    favorites,
    toggleFavorite
  };
};
