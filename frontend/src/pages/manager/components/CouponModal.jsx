import { useState } from 'react';
import CalendarMonth from '../../../components/calendar/CalendarMonth.jsx';
import { formatDateVi, parseVietnamDate, toIsoDateString } from '../../../utils/date.js';

const sanitizeNonNegativeDecimal = (value) => String(value)
  .replace(/,/g, '.')
  .replace(/[^0-9.]/g, '')
  .replace(/(\..*)\./g, '$1');

const CouponModalContent = ({ couponModal, setCouponModal, onSubmit }) => {
  const initialDate = parseVietnamDate(couponModal.data.ngay_bat_dau) || new Date();
  const [calendarBaseDate, setCalendarBaseDate] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [hoveredDate, setHoveredDate] = useState(null);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(
    () => !(couponModal.data.ngay_bat_dau && couponModal.data.ngay_ket_thuc)
  );

  const updateData = (partial) => {
    setCouponModal((prev) => ({ ...prev, data: { ...prev.data, ...partial } }));
  };

  const closeModal = () => setCouponModal({ show: false, mode: 'create', data: {} });

  const handleDateClick = (date) => {
    const startDate = parseVietnamDate(couponModal.data.ngay_bat_dau);
    const endDate = parseVietnamDate(couponModal.data.ngay_ket_thuc);

    if (!startDate || endDate) {
      updateData({ ngay_bat_dau: toIsoDateString(date), ngay_ket_thuc: '' });
    } else if (date < startDate) {
      updateData({ ngay_bat_dau: toIsoDateString(date), ngay_ket_thuc: '' });
    } else {
      updateData({ ngay_ket_thuc: toIsoDateString(date) });
      setIsCalendarExpanded(false);
    }
    setHoveredDate(null);
  };

  const getDayState = (date) => {
    const startDate = parseVietnamDate(couponModal.data.ngay_bat_dau);
    const endDate = parseVietnamDate(couponModal.data.ngay_ket_thuc);
    const time = date.getTime();
    const isStart = startDate && time === startDate.getTime();
    const isEnd = endDate && time === endDate.getTime();
    const isInRange = startDate && endDate && date > startDate && date < endDate;
    const isHovered = startDate && !endDate && hoveredDate && date > startDate && date <= hoveredDate;

    let className = 'cal-day-btn';
    if (isStart || isEnd) className += ' selected';
    else if (isInRange || isHovered) className += ' in-range';

    return { className, disabled: false, selectable: true };
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[520px] max-w-[95vw] max-h-[90vh] overflow-y-auto animate-scaleUp text-left flex flex-col gap-4">
        <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
          <h3 className="font-bold text-lg text-on-surface">{couponModal.mode === 'create' ? 'Tạo mã giảm giá mới' : 'Sửa mã giảm giá'}</h3>
          <button onClick={closeModal} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Mã giảm giá *</label>
            <input
              type="text"
              required
              disabled={couponModal.mode === 'edit'}
              value={couponModal.data.code}
              onChange={(event) => updateData({ code: event.target.value })}
              placeholder="Ví dụ: HOMER20"
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 uppercase focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-on-surface-variant uppercase">Loại giảm giá *</label>
              <select
                value={couponModal.data.type || couponModal.data.loai_giam_gia || 'phan_tram'}
                onChange={(event) => {
                  const type = event.target.value;
                  const discount = type === 'phan_tram'
                    ? String(Math.min(100, Math.max(1, Number(couponModal.data.discount) || 1)))
                    : couponModal.data.discount;
                  updateData({ type, loai_giam_gia: type, discount });
                }}
                className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:border-primary"
              >
                <option value="phan_tram">Phần trăm (%)</option>
                <option value="tien_mat">Số tiền cố định (đ)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-on-surface-variant uppercase">
                {couponModal.data.type === 'tien_mat' ? 'Số tiền giảm (đ) *' : 'Chiết khấu (%) *'}
              </label>
            <input
              type="number"
              required
              min="1"
              step="any"
              max={couponModal.data.type === 'tien_mat' ? undefined : 100}
              value={couponModal.data.discount}
              onKeyDown={(event) => {
                if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
              }}
              onChange={(event) => {
                const value = sanitizeNonNegativeDecimal(event.target.value);
                if (couponModal.data.type === 'tien_mat') {
                  updateData({ discount: value });
                  return;
                }

                const numericValue = Number(value);
                updateData({ discount: value && numericValue > 100 ? '100' : value });
              }}
              onBlur={() => {
                if (Number(couponModal.data.discount) < 1) {
                  updateData({ discount: '1' });
                }
              }}
              placeholder={couponModal.data.type === 'tien_mat' ? 'Ví dụ: 200000' : 'Ví dụ: 20'}
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:border-primary"
            />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Giá trị đơn hàng tối thiểu (đ)</label>
            <input
              type="number"
              min="0"
              step="any"
              value={couponModal.data.minPrice}
              onKeyDown={(event) => {
                if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
              }}
              onChange={(event) => updateData({ minPrice: sanitizeNonNegativeDecimal(event.target.value) })}
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Giảm giá tối đa (đ)</label>
            <input
              type="number"
              min="1"
              step="any"
              disabled={couponModal.data.type !== 'phan_tram'}
              value={couponModal.data.maxDiscount || ''}
              onKeyDown={(event) => {
                if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault();
              }}
              onChange={(event) => updateData({ maxDiscount: sanitizeNonNegativeDecimal(event.target.value) })}
              onBlur={() => {
                if (couponModal.data.type === 'phan_tram' && couponModal.data.maxDiscount !== '' && Number(couponModal.data.maxDiscount) < 1) {
                  updateData({ maxDiscount: '1' });
                }
              }}
              className={`rounded-xl border border-outline-variant text-sm py-2.5 px-3 focus:border-primary ${couponModal.data.type === 'tien_mat' ? 'bg-surface-container text-on-surface-variant/50 cursor-not-allowed' : 'bg-transparent'}`}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Thời gian áp dụng</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsCalendarExpanded(true)}
                className="rounded-xl bg-surface-container px-3 py-2.5 text-left transition-colors hover:bg-surface-container-high"
              >
                <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">Ngày bắt đầu</p>
                <p className="mt-0.5 text-sm font-semibold text-on-surface">
                  {formatDateVi(couponModal.data.ngay_bat_dau, 'Chưa chọn')}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setIsCalendarExpanded(true)}
                className="rounded-xl bg-surface-container px-3 py-2.5 text-left transition-colors hover:bg-surface-container-high"
              >
                <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">Ngày kết thúc</p>
                <p className="mt-0.5 text-sm font-semibold text-on-surface">
                  {formatDateVi(couponModal.data.ngay_ket_thuc, 'Chưa chọn')}
                </p>
              </button>
            </div>

            {isCalendarExpanded ? (
              <>
                <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-sm">
                  <CalendarMonth
                    baseDate={calendarBaseDate}
                    showNavigation
                    onPreviousMonth={() => setCalendarBaseDate((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
                    onNextMonth={() => setCalendarBaseDate((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
                    getDayState={getDayState}
                    onDayClick={handleDateClick}
                    onDayMouseEnter={(date) => {
                      if (couponModal.data.ngay_bat_dau && !couponModal.data.ngay_ket_thuc) setHoveredDate(date);
                    }}
                    onDayMouseLeave={() => setHoveredDate(null)}
                    gridClassName="grid grid-cols-7 gap-y-1 justify-items-center text-center"
                  />
                  {(couponModal.data.ngay_bat_dau || couponModal.data.ngay_ket_thuc) && (
                    <button
                      type="button"
                      onClick={() => {
                        updateData({ ngay_bat_dau: '', ngay_ket_thuc: '' });
                        setHoveredDate(null);
                      }}
                      className="mt-3 w-full text-center text-xs font-semibold text-primary hover:underline"
                    >
                      Xóa ngày đã chọn
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-on-surface-variant">Chọn ngày bắt đầu, sau đó chọn ngày kết thúc.</p>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsCalendarExpanded(true)}
                className="self-start text-xs font-semibold text-primary hover:underline"
              >
                Thay đổi thời gian áp dụng
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase">Giới hạn số lần sử dụng</label>
            <input
              type="number"
              min="1"
              step="1"
              value={couponModal.data.gioi_han_su_dung || ''}
              onKeyDown={(event) => {
                if (['-', '+', 'e', 'E', '.', ','].includes(event.key)) event.preventDefault();
              }}
              onChange={(event) => {
                const value = event.target.value.replace(/\D/g, '');
                updateData({ gioi_han_su_dung: value ? String(Math.max(1, Number.parseInt(value, 10))) : '' });
              }}
              onBlur={() => {
                if (couponModal.data.gioi_han_su_dung && Number(couponModal.data.gioi_han_su_dung) < 1) {
                  updateData({ gioi_han_su_dung: '1' });
                }
              }}
              placeholder="Không giới hạn"
              className="rounded-xl border border-outline-variant bg-transparent text-sm py-2.5 px-3 focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/30 select-none">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 border border-outline-variant rounded-xl text-xs font-semibold hover:bg-surface-container"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-primary text-on-primary rounded-xl text-xs font-extrabold shadow-md"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CouponModal = (props) => {
  if (!props.couponModal.show) return null;
  return <CouponModalContent {...props} />;
};

export default CouponModal;
