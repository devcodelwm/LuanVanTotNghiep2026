export const STORAGE_KEYS = {
  IS_LOGGED_IN: 'isLoggedIn',
  USER_EMAIL: 'userEmail',
  USER_NAME: 'userName',
  USER_ROLE: 'userRole',
  USERS: 'homer_users',
  HOMESTAY_TYPES: 'homer_loai_homestay',
  HOMESTAY_CANS: 'homer_can_homestay',
  ROOMS_LEGACY: 'homer_rooms',
  MAINTENANCES: 'homer_bao_tri',
  HOLIDAYS: 'homer_ngay_le',
  AMENITIES: 'homer_tien_ich',
  MONTHLY_PRICE_ADJUSTMENTS: 'homer_gia_theo_thang',
  COUPONS: 'homer_coupons',
  REVIEWS: 'homer_reviews',
  SEARCH_STATE: 'homer_search_state',
  CHECKOUT_CART_IDS: 'homer_checkout_cart_ids',
  GUEST_CART_OWNER: '__guest__',
  REDIRECT_AFTER_LOGIN: 'homer_redirect_after_login',
  OPEN_FAVORITES: 'homer_open_favorites'
};

export const storageKeyFor = {
  bookings: (email) => `homer_bookings_${email}`,
  profile: (email) => `homer_profile_${email}`,
  avatar: (email) => `homer_avatar_${email}`,
  favorites: (email) => `homer_favorites_${email}`,
  cart: (email) => `homer_cart_${email}`
};
