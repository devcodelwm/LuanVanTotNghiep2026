const widthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  full: 'max-w-[calc(100vw-2rem)]'
};

const Modal = ({ open, title, onClose, children, footer, size = 'md' }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-scrim/40 p-4">
      <div className={['max-h-[90vh] w-full overflow-hidden rounded-lg bg-surface-container-lowest shadow-2xl', widthClasses[size] || widthClasses.md].join(' ')}>
        {(title || onClose) && (
          <div className="flex items-center justify-between border-b border-outline-variant/40 px-5 py-4">
            {title ? <h2 className="text-base font-extrabold text-on-surface">{title}</h2> : <span />}
            {onClose ? (
              <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-container">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            ) : null}
          </div>
        )}
        <div className="max-h-[calc(90vh-8rem)] overflow-y-auto p-5">{children}</div>
        {footer ? <div className="border-t border-outline-variant/40 px-5 py-4">{footer}</div> : null}
      </div>
    </div>
  );
};

export default Modal;
