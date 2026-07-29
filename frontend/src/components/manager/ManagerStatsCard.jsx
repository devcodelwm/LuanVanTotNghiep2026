const ManagerStatsCard = ({
  icon,
  label,
  value,
  helper,
  tone = 'primary',
  className = ''
}) => {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    green: 'bg-green-50 text-green-700',
    blue: 'bg-blue-50 text-blue-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    red: 'bg-red-50 text-red-700'
  };

  return (
    <div className={['rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-sm', className].join(' ')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase text-on-surface-variant">{label}</p>
          <p className="mt-2 text-2xl font-black text-on-surface">{value}</p>
          {helper ? <p className="mt-1 text-xs font-medium text-on-surface-variant">{helper}</p> : null}
        </div>
        {icon ? (
          <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${tones[tone] || tones.primary}`}>
            <span className="material-symbols-outlined">{icon}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default ManagerStatsCard;
