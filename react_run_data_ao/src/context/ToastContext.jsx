import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({ message: '', type: 'success', visible: false });
  const [timeoutId, setTimeoutId] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    setToast({ message, type, visible: true });

    const id = setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 3000);

    setTimeoutId(id);
  }, [timeoutId]);

  const hideToast = useCallback(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    setToast(prev => ({ ...prev, visible: false }));
  }, [timeoutId]);

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      {/* Toast UI */}
      <div 
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2 bg-[#0b1c30] text-white px-5 py-3 rounded-full shadow-2xl text-xs font-semibold transition-all duration-300 pointer-events-none ${
          toast.visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <span className={`material-symbols-outlined text-sm ${toast.type === 'error' ? 'text-error' : 'text-green-400'}`}>
          {toast.type === 'error' ? 'error' : 'check_circle'}
        </span>
        <span>{toast.message}</span>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
