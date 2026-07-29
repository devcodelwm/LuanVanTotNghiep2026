import Button from './Button';

const EmptyState = ({ icon = 'inbox', title, description, actionLabel, onAction, className = '' }) => {
  return (
    <div className={['flex flex-col items-center justify-center rounded-lg border border-dashed border-outline-variant/70 p-8 text-center', className].join(' ')}>
      <span className="material-symbols-outlined mb-3 text-5xl text-on-surface-variant/60">{icon}</span>
      {title ? <h3 className="text-base font-extrabold text-on-surface">{title}</h3> : null}
      {description ? <p className="mt-1 max-w-md text-sm text-on-surface-variant">{description}</p> : null}
      {actionLabel && onAction ? (
        <Button className="mt-5" onClick={onAction}>{actionLabel}</Button>
      ) : null}
    </div>
  );
};

export default EmptyState;
