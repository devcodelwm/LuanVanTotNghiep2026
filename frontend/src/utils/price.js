export const formatCurrencyVi = (value) => `${Number(value || 0).toLocaleString('vi-VN')}đ`;

export const calculateDeposit = (total, percent) => {
  return Math.round(Number(total || 0) * (Number(percent || 0) / 100));
};

export const clampPercent = (value, min = 0, max = 100) => {
  return Math.min(max, Math.max(min, Number(value || 0)));
};

