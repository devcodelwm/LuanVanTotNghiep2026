const Loading = ({ label = '\u0110ang t\u1ea3i...', className = '' }) => {
  return (
    <div className={['flex items-center justify-center gap-3 text-sm font-semibold text-on-surface-variant', className].join(' ')}>
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <span>{label}</span>
    </div>
  );
};

export default Loading;
