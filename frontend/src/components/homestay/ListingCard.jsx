import { Link } from 'react-router-dom';

const ListingCard = ({
  item,
  imageIndex = 0,
  displayPrice,
  isFavorite = false,
  onToggleFavorite,
  onPreviousImage,
  onNextImage,
  onBookNow,
  onAddToCart
}) => {
  const itemId = item?.canId || item?.id;
  const images = item?.images?.length
    ? item.images.filter(Boolean)
    : item?.extraImages?.length
      ? item.extraImages.filter(Boolean)
      : [item?.image].filter(Boolean);
  const hasImages = images.length > 0;
  const hasMultipleImages = images.length > 1;
  const activeSlide = hasImages ? Math.min(imageIndex || 0, images.length - 1) : 0;
  const price = displayPrice ?? item?.price ?? 0;
  const rating = Number(item?.rating && item.rating !== 'undefined' ? item.rating : 0);
  const reviewCount = Number(item?.reviewCount ?? item?.review_count ?? 0);
  const capacity = Number(item?.suc_chua ?? item?.maxGuests ?? 0);

  return (
    <div className="group flex cursor-pointer flex-col animate-scaleUp">
      <div className="card-image-wrapper group/slider relative mb-3 aspect-square overflow-hidden rounded-2xl bg-surface-variant">
        <Link to={`/homestay/${itemId}`}>
          <div
            className="slider-track flex h-full w-full transition-transform duration-300 ease-out"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {hasImages ? (
              images.map((image, index) => (
                <img
                  key={`${image}-${index}`}
                  alt={`${item?.name || item?.ten_can || 'Homestay'} - ảnh ${index + 1}`}
                  className="h-full w-full flex-shrink-0 object-cover"
                  src={image}
                />
              ))
            ) : (
              <div className="flex h-full w-full flex-shrink-0 flex-col items-center justify-center gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-4xl">image_not_supported</span>
                <span className="text-xs font-bold">Chưa có ảnh</span>
              </div>
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={(event) => onToggleFavorite?.(item, event)}
          className="btn-fav absolute right-3 top-3 z-20 text-white drop-shadow-md transition-transform hover:scale-110"
        >
          <span
            className="material-symbols-outlined"
            style={{
              fontVariationSettings: `'FILL' ${isFavorite ? 1 : 0}`,
              color: isFavorite ? '#b90538' : 'white'
            }}
          >
            favorite
          </span>
        </button>

        {hasMultipleImages ? (
          <>
            <button
              type="button"
              onClick={(event) => onPreviousImage?.(item, images.length, event)}
              className="btn-prev-img absolute left-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-on-surface opacity-0 shadow-md transition-opacity duration-200 hover:bg-white focus:outline-none group-hover/slider:opacity-100"
            >
              <span className="material-symbols-outlined text-sm font-bold">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={(event) => onNextImage?.(item, images.length, event)}
              className="btn-next-img absolute right-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-on-surface opacity-0 shadow-md transition-opacity duration-200 hover:bg-white focus:outline-none group-hover/slider:opacity-100"
            >
              <span className="material-symbols-outlined text-sm font-bold">chevron_right</span>
            </button>
            <div className="slider-dots absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {images.map((_, index) => (
                <span
                  key={index}
                  className={`slider-dot h-1.5 w-1.5 rounded-full transition-all duration-200 ${
                    index === activeSlide ? 'scale-125 bg-white' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      <Link to={`/homestay/${itemId}`}>
        <div className="flex items-start justify-between">
          <h3 className="font-headline-sm truncate pr-2 text-headline-sm text-on-surface transition-colors hover:text-primary">
            {item?.ten_can || item?.name}
          </h3>
          {rating > 0 ? (
            <div className="flex shrink-0 items-center gap-1">
              <span className="material-symbols-outlined text-sm text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              <span className="font-label-sm text-label-sm">{rating.toFixed(1)}</span>
              {reviewCount > 0 ? (
                <span className="text-xs text-on-surface-variant">({reviewCount})</span>
              ) : null}
            </div>
          ) : null}
        </div>
      </Link>

      {capacity > 0 ? (
        <p className="mt-1 truncate text-sm text-on-surface-variant">
          Sức chứa: {capacity} khách
        </p>
      ) : null}

      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-bold text-on-surface">{Number(price || 0).toLocaleString('vi-VN')}đ</span>
        <span className="text-sm text-on-surface-variant">/ đêm</span>
      </div>

      <div className="mt-3 grid w-full grid-cols-2 gap-2">
        <button
          type="button"
          onClick={(event) => onBookNow?.(item, event)}
          className="rounded-xl bg-primary py-2 text-xs font-bold text-on-primary transition-colors hover:bg-primary-container"
        >
          Đặt ngay
        </button>
        <button
          type="button"
          onClick={(event) => onAddToCart?.(item, event)}
          className="btn-add-cart rounded-xl bg-surface-container-low py-2 text-xs font-bold text-primary transition-colors hover:bg-surface-container-high"
        >
          Thêm vào lịch
        </button>
      </div>
    </div>
  );
};

export default ListingCard;
