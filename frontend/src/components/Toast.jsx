import React from 'react';

const Toast = ({ msg, type = 'success' }) => {
  return (
    <div className="fixed bottom-8 left-1/2 z-[200] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 pointer-events-auto animate-fadeUp text-xs font-semibold">
      <div className="flex items-start gap-3 rounded-2xl bg-[#0b1c30] px-5 py-3.5 text-white shadow-2xl">
        <span className={`material-symbols-outlined notranslate mt-0.5 shrink-0 text-sm ${type === 'success' ? 'text-green-400' : 'text-red-300'}`} translate="no">
          {type === 'success' ? 'check_circle' : 'error'}
        </span>
        <span className="min-w-0 whitespace-normal break-words leading-relaxed">{msg}</span>
      </div>
    </div>
  );
};

export default Toast;
