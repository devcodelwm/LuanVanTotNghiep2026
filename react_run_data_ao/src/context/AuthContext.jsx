import React, { createContext, useContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const logged = localStorage.getItem('isLoggedIn') === 'true' || sessionStorage.getItem('isLoggedIn') === 'true';
    if (logged) {
      const email = localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail');
      const name = localStorage.getItem('userName') || sessionStorage.getItem('userName');
      const currentRole = localStorage.getItem('userRole') || sessionStorage.getItem('userRole') || 'user';
      return { email, name, role: currentRole };
    }
    return null;
  });

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('isLoggedIn') === 'true' || sessionStorage.getItem('isLoggedIn') === 'true';
  });

  const [role, setRole] = useState(() => {
    return localStorage.getItem('userRole') || sessionStorage.getItem('userRole') || 'user';
  });

  const login = (userData, rememberMe) => {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('userEmail', userData.email);
    storage.setItem('userName', userData.name);
    storage.setItem('userRole', userData.role || 'user');
    storage.setItem('isLoggedIn', 'true');

    setCurrentUser({ email: userData.email, name: userData.name, role: userData.role || 'user' });
    setRole(userData.role || 'user');
    setIsLoggedIn(true);
  };

  const logout = () => {
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    localStorage.removeItem('userRole');
    localStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem('userName');
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('isLoggedIn');

    setCurrentUser(null);
    setRole('user');
    setIsLoggedIn(false);
  };

  const updateCurrentUser = (newUser) => {
    setCurrentUser(newUser);
    const isLocal = localStorage.getItem('isLoggedIn') === 'true';
    const storage = isLocal ? localStorage : sessionStorage;
    if (newUser?.name) {
      storage.setItem('userName', newUser.name);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, isLoggedIn, login, logout, role, updateCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
