const GuestCounter = ({ label, subLabel, value = 0, min = 0, onDecrease, onIncrease }) => {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-bold text-on-surface">{label}</div>
        {subLabel ? <div className="text-xs text-on-surface-variant">{subLabel}</div> : null}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onDecrease}
          disabled={value <= min}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant text-on-surface disabled:opacity-30"
        >
          <span className="material-symbols-outlined text-base">remove</span>
        </button>
        <span className="w-5 text-center text-sm font-bold text-on-surface">{value}</span>
        <button
          type="button"
          onClick={onIncrease}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant text-on-surface"
        >
          <span className="material-symbols-outlined text-base">add</span>
        </button>
      </div>
    </div>
  );
};

export default GuestCounter;
