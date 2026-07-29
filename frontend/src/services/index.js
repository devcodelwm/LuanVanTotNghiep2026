// Re-export all modular services
export * as homestayTypeService from './homestayType.js';
export * as homestayCanService from './homestayCan.js';
export * as availabilityService from './availability.js';
export * as pricingService from './pricing.js';
export * as bookingService from './booking.js';
export * as userService from './user.js';
export * as couponService from './coupon.js';
export * as holidayService from './holiday.js';
export * as maintenanceService from './maintenance.js';
export * as reviewService from './review.js';
export * as cartService from './cart.js';
export * as favoritesService from './favorites.js';
export * as paymentService from './payment.js';
export * as baseService from './base.js';

// Legacy compatibility layer
export { default as HomerAPI } from './homerApi.js';
export * from './homerApi.js';
