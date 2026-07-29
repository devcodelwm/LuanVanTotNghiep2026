const CartIcon = ({ count = 0, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Mở lên lịch"
    title="Lên lịch"
    className="relative w-11 h-11 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors"
  >
    <span className="material-symbols-outlined text-[31px] leading-none">event_note</span>
    {count > 0 ? (
      <span className="absolute top-1 right-0 bg-primary text-on-primary text-[11px] font-bold min-w-5 h-5 px-1 rounded-full flex items-center justify-center border-2 border-surface">
        {count}
      </span>
    ) : null}
  </button>
);

export default CartIcon;
