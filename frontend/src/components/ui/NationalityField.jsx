import { useEffect, useRef, useState } from 'react';
import { NATIONALITIES, NATIONALITY_OTHER, NATIONALITY_VALUES } from '../../constants/nationalities';

const normalizeNationality = (value) => {
  if (value === 'vn') return 'Việt Nam';
  if (value === 'foreign' || value === 'Nước ngoài / Khác') return '';
  return String(value || '').trim();
};

const NationalityField = ({ value, onChange, label = 'Quốc tịch', required = false, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const fieldRef = useRef(null);
  const normalizedValue = normalizeNationality(value);
  const isOther = normalizedValue === '' || !NATIONALITY_VALUES.has(normalizedValue);
  const selectedNationality = NATIONALITIES.find((nationality) => nationality.value === normalizedValue);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!fieldRef.current?.contains(event.target)) setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelect = (nextValue) => {
    onChange?.(nextValue === NATIONALITY_OTHER ? '' : nextValue);
    setIsOpen(false);
  };

  return (
    <div ref={fieldRef} className={['relative flex flex-col gap-1.5', className].join(' ')}>
      <label className="text-xs font-bold text-on-surface-variant">{label}{required ? ' *' : ''}</label>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-left text-sm focus:border-primary focus:ring-primary"
      >
        <span>{selectedNationality?.label || (isOther && normalizedValue ? normalizedValue : '-- Chọn quốc tịch --')}</span>
        <span className="ml-2 text-xs" aria-hidden="true">⌄</span>
      </button>
      {isOpen && (
        <div role="listbox" className="absolute left-0 top-full z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-outline-variant/50 bg-surface-container-lowest py-1 shadow-lg">
          <button type="button" role="option" aria-selected={!normalizedValue && !isOther} onClick={() => handleSelect('')} className="block w-full px-3 py-2 text-left text-sm hover:bg-primary/10">-- Chọn quốc tịch --</button>
          {NATIONALITIES.map((nationality) => (
            <button key={nationality.value} type="button" role="option" aria-selected={normalizedValue === nationality.value} onClick={() => handleSelect(nationality.value)} className="block w-full px-3 py-2 text-left text-sm hover:bg-primary/10">
              {nationality.label}
            </button>
          ))}
          <button type="button" role="option" aria-selected={isOther} onClick={() => handleSelect(NATIONALITY_OTHER)} className="block w-full px-3 py-2 text-left text-sm hover:bg-primary/10">Khác</button>
        </div>
      )}
      {isOther && (
        <input
          type="text"
          required={required}
          maxLength={80}
          value={normalizedValue}
          onChange={(event) => onChange?.(event.target.value.slice(0, 80))}
          placeholder="Nhập tên quốc gia"
          className="rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm focus:border-primary focus:ring-primary"
        />
      )}
    </div>
  );
};

export default NationalityField;
