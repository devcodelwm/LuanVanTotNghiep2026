import React, { createContext, useContext, useState, useEffect } from 'react';

const BookingContext = createContext(null);

const defaultSearchState = {
  checkIn: null,      // ISO string hoặc null
  checkOut: null,     // ISO string hoặc null
  adults: 0,
  children: 0,
  infants: 0,
  category: 'all',
  minPrice: 0,
  maxPrice: 6000000,
  minRating: 'all',
  amenities: [],
  showOnlyFavorites: false
};

export const BookingProvider = ({ children }) => {
  const [searchState, setSearchState] = useState(() => {
    try {
      const saved = localStorage.getItem('homer_search_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Đảm bảo minRating reset về 'all' để tránh bị kẹt như code cũ
        parsed.minRating = 'all';
        return { ...defaultSearchState, ...parsed };
      }
    } catch (e) {
      console.error("Error loading search state:", e);
    }
    return defaultSearchState;
  });

  const updateSearchState = (updates) => {
    setSearchState(prev => {
      const newState = { ...prev, ...updates };
      localStorage.setItem('homer_search_state', JSON.stringify(newState));
      return newState;
    });
  };

  const resetSearchState = () => {
    setSearchState(defaultSearchState);
    localStorage.setItem('homer_search_state', JSON.stringify(defaultSearchState));
  };

  // Đồng bộ với localStorage khi có thay đổi ngoài ý muốn (từ tab khác chẳng hạn)
  useEffect(() => {
    const handleStorageUpdate = () => {
      try {
        const saved = localStorage.getItem('homer_search_state');
        if (saved) {
          setSearchState(JSON.parse(saved));
        }
      } catch (e) {}
    };
    window.addEventListener('storage-update', handleStorageUpdate);
    return () => window.removeEventListener('storage-update', handleStorageUpdate);
  }, []);

  return (
    <BookingContext.Provider value={{ searchState, updateSearchState, resetSearchState }}>
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
};
