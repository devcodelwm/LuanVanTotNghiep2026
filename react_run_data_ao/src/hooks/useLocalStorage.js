import { useState, useEffect } from 'react';

export function useLocalStorage(key, initialValue) {
  // Lấy giá trị ban đầu từ LocalStorage hoặc gán giá trị mặc định
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  // Cập nhật LocalStorage và trigger state update
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
      
      // Dispatch custom event để đồng bộ dữ liệu giữa các component trên cùng tab hoặc tab khác
      window.dispatchEvent(new Event('storage-update'));
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    const handleStorageUpdate = () => {
      try {
        const item = window.localStorage.getItem(key);
        if (item) {
          setStoredValue(JSON.parse(item));
        }
      } catch (error) {
        console.error(error);
      }
    };

    window.addEventListener('storage-update', handleStorageUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    return () => {
      window.removeEventListener('storage-update', handleStorageUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, [key]);

  return [storedValue, setValue];
}
