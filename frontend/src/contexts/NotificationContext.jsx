import React, { useState, useCallback, useRef } from 'react';
import Toast from '../components/Toast';
import { NotificationContext } from './notification-context';

export const NotificationProvider = ({ children }) => {
  const [toast, setToast] = useState({ show: false, msg: '', type: 'success' });
  const timeoutRef = useRef(null);

  const showToast = useCallback((msg, type = 'success') => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    setToast({ show: true, msg, type });

    timeoutRef.current = setTimeout(() => {
      setToast({ show: false, msg: '', type: 'success' });
    }, type === 'error' ? 6500 : 3000);
  }, []);

  return (
    <NotificationContext.Provider value={{ showToast }}>
      {children}
      {toast.show && <Toast msg={toast.msg} type={toast.type} />}
    </NotificationContext.Provider>
  );
};
