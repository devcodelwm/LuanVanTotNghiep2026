const ReviewList = ({ reviews = [], className = '' }) => {
  return (
    <div className={['space-y-4', className].filter(Boolean).join(' ')}>
      {reviews.map((review) => (
        <div key={review.id || review.bookingCode} className="flex gap-4 p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary font-bold shrink-0 overflow-hidden">
            {review.avatarUrl ? (
              <img src={review.avatarUrl} alt={review.name || 'Khách hàng'} className="w-full h-full object-cover" />
            ) : (
              review.avatar || (review.name ? String(review.name).trim().charAt(0).toUpperCase() : 'K')
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-sm text-on-surface">{review.name || 'Khách hàng'}</span>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <span
                    key={index}
                    className="material-symbols-outlined text-xs text-amber-500"
                    style={{ fontVariationSettings: `'FILL' ${index < Number(review.stars || 0) ? 1 : 0}` }}
                  >
                    star
                  </span>
                ))}
              </div>
            </div>
            {review.comment ? (
              <p className="text-xs text-on-surface-variant font-medium mt-1.5">{review.comment}</p>
            ) : null}
            {Array.isArray(review.images) && review.images.length > 0 ? (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {review.images.map((image, index) => (
                  <div key={index} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-variant">
                    <img src={image} alt={`Ảnh đánh giá ${index + 1}`} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            ) : null}
            {review.date ? (
              <span className="text-[10px] text-on-surface-variant/50 block mt-2">
                {new Date(review.date).toLocaleDateString('vi-VN')}
              </span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ReviewList;
