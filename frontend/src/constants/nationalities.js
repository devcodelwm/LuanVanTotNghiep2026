export const NATIONALITY_OTHER = '__other__';

export const NATIONALITIES = [
  ['Việt Nam', '🇻🇳 Việt Nam'],
  ['Hoa Kỳ', '🇺🇸 Hoa Kỳ'],
  ['Nhật Bản', '🇯🇵 Nhật Bản'],
  ['Hàn Quốc', '🇰🇷 Hàn Quốc'],
  ['Trung Quốc', '🇨🇳 Trung Quốc'],
  ['Đài Loan', '🇹🇼 Đài Loan'],
  ['Thái Lan', '🇹🇭 Thái Lan'],
  ['Singapore', '🇸🇬 Singapore'],
  ['Malaysia', '🇲🇾 Malaysia'],
  ['Indonesia', '🇮🇩 Indonesia'],
  ['Úc', '🇦🇺 Úc'],
  ['Anh', '🇬🇧 Anh'],
  ['Pháp', '🇫🇷 Pháp'],
  ['Đức', '🇩🇪 Đức'],
  ['Canada', '🇨🇦 Canada']
].map(([value, label]) => ({ value, label }));

export const NATIONALITY_VALUES = new Set(NATIONALITIES.map((item) => item.value));
