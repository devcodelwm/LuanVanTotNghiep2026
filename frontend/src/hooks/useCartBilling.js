import { useCallback, useMemo } from 'react';
import { pricingService } from '../services';
import { diffNights, formatDateVi } from '../utils/date';

export const useCartBilling = (cartItems = [], selectedCartItemIds = []) => {
  const getCartItemPricing = useCallback((item) => {
    const priceDetails = pricingService.calculateBookingPrice(item.loai_id, item.checkIn, item.checkOut, 1);

    if (priceDetails) {
      return {
        nights: priceDetails.nights,
        baseTotal: priceDetails.baseTotal,
        weekendSurcharge: priceDetails.weekendSurchargeTotal,
        holidaySurcharge: priceDetails.holidaySurchargeTotal,
        surchargeTotal: priceDetails.weekendSurchargeTotal + priceDetails.holidaySurchargeTotal,
        grandTotal: priceDetails.grandTotal
      };
    }

    const nights = diffNights(item.checkIn, item.checkOut);
    const baseTotal = item.price * nights;

    return {
      nights,
      baseTotal,
      weekendSurcharge: 0,
      holidaySurcharge: 0,
      surchargeTotal: 0,
      grandTotal: baseTotal
    };
  }, []);

  const billingInfo = useMemo(() => {
    let baseTotal = 0;
    let weekendSurcharge = 0;
    let holidaySurcharge = 0;
    let subtotalBeforeVat = 0;
    let vatAmount = 0;
    let grandTotal = 0;
    let sameDates = true;
    let firstDates = null;
    let hasItems = false;

    selectedCartItemIds.forEach((id) => {
      const item = cartItems.find((cartItem) => cartItem.id === id);
      if (item) {
        hasItems = true;
        const itemPricing = getCartItemPricing(item);
        baseTotal += itemPricing.baseTotal;
        weekendSurcharge += itemPricing.weekendSurcharge;
        holidaySurcharge += itemPricing.holidaySurcharge;
        subtotalBeforeVat += itemPricing.grandTotal;

        const dateKey = `${item.checkIn}|${item.checkOut}`;
        if (!firstDates) {
          firstDates = dateKey;
        } else if (firstDates !== dateKey) {
          sameDates = false;
        }
      }
    });

    vatAmount = Math.round(subtotalBeforeVat * 0.08);
    grandTotal = subtotalBeforeVat + vatAmount;

    return {
      hasItems,
      baseTotal,
      weekendSurcharge,
      holidaySurcharge,
      subtotalBeforeVat,
      vatRate: 0.08,
      vatAmount,
      grandTotal,
      sameDates,
      canCheckout: hasItems && sameDates
    };
  }, [cartItems, selectedCartItemIds, getCartItemPricing]);

  const selectedCartDateSummary = useMemo(() => {
    const selectedItems = cartItems.filter((item) => selectedCartItemIds.includes(item.id));
    if (selectedItems.length === 0) return '';

    const firstItem = selectedItems[0];
    const firstDateKey = `${firstItem.checkIn}|${firstItem.checkOut}`;
    const hasSameDateRange = selectedItems.every((item) => `${item.checkIn}|${item.checkOut}` === firstDateKey);

    if (!hasSameDateRange) return '';

    const nights = getCartItemPricing(firstItem).nights;
    return `${formatDateVi(firstItem.checkIn).substring(0, 5)} \u2192 ${formatDateVi(firstItem.checkOut).substring(0, 5)} (${nights} \u0111\u00eam)`;
  }, [cartItems, selectedCartItemIds, getCartItemPricing]);

  return {
    getCartItemPricing,
    billingInfo,
    selectedCartDateSummary
  };
};
