const ImageSlider = ({
  images = [],
  activeIndex = 0,
  alt = 'Homestay',
  onPrevious,
  onNext,
  onSelect,
  className = ''
}) => {
  const safeImages = images.filter(Boolean);
  const currentImage = safeImages[activeIndex] || safeImages[0] || '';

  return (
    <div className={['relative overflow-hidden bg-surface-container', className].join(' ')}>
      {currentImage ? (
        <img src={currentImage} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl">image</span>
        </div>
      )}

      {safeImages.length > 1 ? (
        <>
          <button type="button" onClick={onPrevious} className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface-container-lowest/90 shadow">
            <span className="material-symbols-outlined text-base">chevron_left</span>
          </button>
          <button type="button" onClick={onNext} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface-container-lowest/90 shadow">
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </button>
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
            {safeImages.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => onSelect?.(index)}
                className={[
                  'h-1.5 rounded-full transition-all',
                  index === activeIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                ].join(' ')}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default ImageSlider;
