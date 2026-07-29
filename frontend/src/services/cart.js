import HomerAPI from './homerApi.js';
import { STORAGE_KEYS, storageKeyFor } from '../constants';
import { readJson, writeJson } from '../utils';
import { apiDelete, apiGet, apiPut } from './apiClient.js';

const rememberApiFailure = (error) => console.warn('Homer API cart sync failed:', error);
const cartQuery = (email) => `?email=${encodeURIComponent(HomerAPI.getCartEmail(email) || '')}`;

const syncCartToApi = (email, cart) => {
  if (!email || email === STORAGE_KEYS.GUEST_CART_OWNER) return;
  const cartEmail = HomerAPI.getCartEmail(email);
  if (!cartEmail) return;
  apiPut('/cart', { email: cartEmail, cart: Array.isArray(cart) ? cart : [] }).catch(rememberApiFailure);
};

export const getCartEmail = (...args) => HomerAPI.getCartEmail(...args);
export const getCart = (...args) => HomerAPI.getCart(...args);
export const saveCart = (email, cart) => {
  const cartEmail = HomerAPI.getCartEmail(email);
  if (!cartEmail) return [];
  const nextCart = writeJson(null, storageKeyFor.cart(cartEmail), Array.isArray(cart) ? cart : []);
  syncCartToApi(cartEmail, nextCart);
  return nextCart;
};
export const getCheckoutCartIds = () => {
  const ids = readJson(null, STORAGE_KEYS.CHECKOUT_CART_IDS, []);
  return Array.isArray(ids) ? ids : [];
};
export const saveCheckoutCartIds = (ids) => {
  return writeJson(null, STORAGE_KEYS.CHECKOUT_CART_IDS, Array.isArray(ids) ? ids : []);
};
export const clearCheckoutCartIds = () => {
  writeJson(null, STORAGE_KEYS.CHECKOUT_CART_IDS, []);
};
export const addToCart = (item, email = null, bypassDateCheck = false) => {
  const nextCart = HomerAPI.addToCart(item, email, bypassDateCheck);
  syncCartToApi(email, nextCart);
  return nextCart;
};

export const removeFromCart = (cartItemId, email = null) => {
  const nextCart = HomerAPI.removeFromCart(cartItemId, email);
  syncCartToApi(email, nextCart);
  return nextCart;
};

export const clearCart = (email = null) => {
  const cartEmail = HomerAPI.getCartEmail(email);
  const nextCart = HomerAPI.clearCart(email);
  if (cartEmail && cartEmail !== STORAGE_KEYS.GUEST_CART_OWNER) {
    apiDelete(`/cart${cartQuery(cartEmail)}`).catch(rememberApiFailure);
  }
  return nextCart;
};

export const loadCartFromApi = async (email) => {
  const cartEmail = HomerAPI.getCartEmail(email);
  if (!cartEmail) return [];
  const response = await apiGet(`/cart${cartQuery(cartEmail)}`);
  const cart = Array.isArray(response.data) ? response.data : [];
  writeJson(null, storageKeyFor.cart(cartEmail), cart);
  return cart;
};
