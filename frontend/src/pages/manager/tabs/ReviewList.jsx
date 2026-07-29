const ReviewList = ({
  reviews,
  filteredReviews,
  reviewQuery,
  reviewStarFilter,
  reviewImageFilter,
  onQueryChange,
  onStarFilterChange,
  onImageFilterChange,
  onDeleteReview
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-wrap gap-3 items-center shadow-sm select-none">
        <div className="relative flex-grow max-w-sm">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          <input
            type="text"
            value={reviewQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Tìm khách hàng, mã đơn, nội dung..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0"
          />
        </div>

        <select
          value={reviewStarFilter}
          onChange={(event) => onStarFilterChange(event.target.value)}
          className="text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3 min-w-[120px]"
        >
          <option value="all">Mọi xếp hạng</option>
          <option value="5">5 sao</option>
          <option value="4">4 sao</option>
          <option value="3">3 sao</option>
          <option value="2">2 sao</option>
          <option value="1">1 sao</option>
        </select>

        <select
          value={reviewImageFilter}
          onChange={(event) => onImageFilterChange(event.target.value)}
          className="text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3 min-w-[120px]"
        >
          <option value="all">Mọi hình ảnh</option>
          <option value="yes">Có kèm ảnh</option>
          <option value="no">Không có ảnh</option>
        </select>

        <span className="ml-auto text-[10px] text-on-surface-variant font-bold">
          Hiển thị {filteredReviews.length} / {reviews.length} đánh giá
        </span>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                <th className="p-4">Khách hàng</th>
                <th className="p-4">Xếp hạng</th>
                <th className="p-4">Nội dung nhận xét</th>
                <th className="p-4">Hình ảnh</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map((review) => {
                const globalIndex = reviews.findIndex((item) => String(item.id) === String(review.id));
                const images = review.images || (review.image ? [review.image] : []);

                return (
                  <tr key={review.id || review.bookingCode} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                    <td className="p-4 font-bold text-on-surface">
                      <div>{review.name}</div>
                      <div className="text-[10px] text-on-surface-variant/70 mt-0.5 font-medium">Đơn: {review.bookingCode || 'Không có mã đơn'}</div>
                    </td>
                    <td className="p-4 font-extrabold text-primary">★ {review.stars}/5</td>
                    <td className="p-4 max-w-xs truncate">
                      {review.comment || 'Không có nhận xét'}
                    </td>
                    <td className="p-4 select-none">
                      {images.length === 0 ? (
                        <span className="text-on-surface-variant/30 italic">Không có</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {images.map((image, index) => (
                            <div key={index} className="w-10 h-10 rounded overflow-hidden bg-surface border border-outline-variant/30 shrink-0">
                              <img
                                src={image}
                                alt={`Ảnh đánh giá ${index + 1}`}
                                className="w-full h-full object-cover cursor-zoom-in"
                                onClick={() => window.open(image)}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-right select-none">
                      <button
                        type="button"
                        onClick={() => onDeleteReview(globalIndex)}
                        className="p-2 border border-red-100 text-red-700 hover:bg-red-50 rounded-xl transition-all bg-surface-container-lowest shadow-sm"
                        title="Xóa đánh giá"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReviewList;
