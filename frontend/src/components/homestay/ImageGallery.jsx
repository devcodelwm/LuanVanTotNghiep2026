import { useState } from 'react';

const normalizeImages = (images, fallback) => {
  const list = Array.isArray(images) ? images.filter(Boolean) : [];
  if (list.length > 0) return list;
  return fallback ? [fallback] : [];
};

const ImageGallery = ({ images = [], fallbackImage, title = 'Homestay', className = '' }) => {
  const galleryImages = normalizeImages(images, fallbackImage);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (galleryImages.length === 0) {
    return (
      <div className={['mb-10 flex h-[448px] items-center justify-center rounded-3xl bg-surface-container text-sm font-bold text-on-surface-variant', className].join(' ')}>
        Chưa có ảnh
      </div>
    );
  }

  return (
    <>
      <div
        className={['gallery-grid relative mb-10 overflow-hidden rounded-3xl', className].join(' ')}
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gridTemplateRows: '220px 220px',
          gap: '8px',
          height: '448px'
        }}
      >
        <div style={{ gridRow: '1/3', overflow: 'hidden', borderRadius: '24px 0 0 24px' }}>
          <img src={galleryImages[0]} alt={title} className="h-full w-full object-cover" />
        </div>
        <div style={{ overflow: 'hidden', borderRadius: '0 24px 0 0' }}>
          <img src={galleryImages[1] || fallbackImage || galleryImages[0]} alt="" className="h-full w-full object-cover" />
        </div>
        <div style={{ overflow: 'hidden', borderRadius: '0 0 24px 0', position: 'relative' }}>
          <img src={galleryImages[2] || fallbackImage || galleryImages[0]} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 rounded-br-[24px] bg-[#0b1c30]/10" />
        </div>

        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 rounded-xl border border-outline-variant/30 bg-white/95 px-3 py-2 text-xs font-bold text-on-surface shadow-lg backdrop-blur-sm transition-colors hover:bg-white"
        >
          <span className="material-symbols-outlined text-base">photo_library</span>
          Xem tất cả ảnh ({galleryImages.length})
        </button>
      </div>

      {isLightboxOpen ? (
        <div className="fixed inset-0 z-[200] flex flex-col items-center overflow-y-auto bg-[#0b1c30]/90 px-4 py-8">
          <div className="mb-6 flex w-full max-w-3xl items-center justify-between border-b border-white/10 pb-3 text-white">
            <div>
              <h3 className="text-lg font-bold">{title}</h3>
              <span className="text-xs text-white/50">• {galleryImages.length} ảnh</span>
            </div>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>

          <div className="w-full max-w-3xl space-y-6">
            {galleryImages.map((src, index) => (
              <div key={`${src}-${index}`} className="w-full text-left">
                <div className="mb-2 select-none text-xs font-medium text-white/40">{index + 1} / {galleryImages.length}</div>
                <img
                  src={src}
                  alt={`Ảnh ${index + 1}`}
                  className="w-full rounded-2xl object-cover shadow-2xl"
                  style={{ maxHeight: '75vh' }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
};

export default ImageGallery;
