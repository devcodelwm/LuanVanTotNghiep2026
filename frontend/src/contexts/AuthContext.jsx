import React, { useEffect, useState } from 'react';
import { favoritesService, userService } from '../services';
import { AuthContext } from './auth-context';

const normalizeRole = (role) => {
  const value = String(role || 'user').trim().toLowerCase();
  if (value === 'admin') return 'admin';
  if (value === 'manager' || value === 'quanly') return 'manager';
  return 'user';
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const syncUserFromStorage = () => {
    userService.currentUserWithApi()
      .then((apiUser) => {
        setUser(apiUser ? {
          email: apiUser.email,
          name: apiUser.name,
          role: normalizeRole(apiUser.role)
        } : null);
      })
      .catch(() => setUser(null));
  };

  useEffect(() => {
    let isActive = true;

    userService.currentUserWithApi()
      .then((apiUser) => {
        if (isActive && apiUser) {
          const role = normalizeRole(apiUser.role);
          setUser({
            email: apiUser.email,
            name: apiUser.name,
            role
          });
          favoritesService.loadFavoritesFromApi(apiUser.email).catch(() => {});
        } else if (isActive) {
          setUser(null);
        }
      })
      .catch(() => {
        if (isActive) setUser(null);
      })
      .finally(() => {
        if (isActive) setIsAuthReady(true);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const login = (email, name, role = 'user', _rememberMe = true) => {
    const normalizedRole = normalizeRole(role);
    setUser({ email, name, role: normalizedRole });
    favoritesService.loadFavoritesFromApi(email).catch(() => {});
  };

  const logout = () => {
    userService.logoutWithApi().catch(() => {});
    favoritesService.clearFavorites('guest@homer.com');

    setUser(null);
  };

  const updateName = (newName) => {
    setUser((current) => current ? { ...current, name: newName } : current);
  };

  const checkRole = (roles) => {
    if (!user) return false;
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    return allowedRoles.includes(normalizeRole(user.role));
  };

  const value = {
    user,
    isLoggedIn: Boolean(user?.email),
    userEmail: user?.email || '',
    userName: user?.name || '',
    userRole: user?.role || 'user',
    login,
    logout,
    updateName,
    checkRole,
    syncUserFromStorage
  };

  return (
    <AuthContext.Provider value={value}>
      {isAuthReady ? children : null}
    </AuthContext.Provider>
  );
};
