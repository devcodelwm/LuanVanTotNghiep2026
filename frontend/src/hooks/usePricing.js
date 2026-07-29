import { useMemo } from 'react';
import { pricingService } from '../services';

export const usePricing = ({ loaiId, checkIn, checkOut, quantity = 1 }) => {
  return useMemo(() => {
    if (!loaiId || !checkIn || !checkOut) return null;
    return pricingService.calculateBookingPrice(loaiId, checkIn, checkOut, quantity);
  }, [loaiId, checkIn, checkOut, quantity]);
};
