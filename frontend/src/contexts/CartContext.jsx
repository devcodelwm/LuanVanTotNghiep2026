import React, { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { CartContext } from './cart-context';
import { cartService } from '../services';
import { STORAGE_KEYS } from '../constants/storage';

export const CartProvider = ({ children }) => {
  const { isLoggedIn, userEmail } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let isActive = true;
    setIsHydrated(false);

    const cartOwner = isLoggedIn && userEmail ? userEmail : undefined;

    if (cartOwner) {
      const guestCart = cartService.getCart(STORAGE_KEYS.GUEST_CART_OWNER);
      setCartItems(cartService.getCart(cartOwner));
      cartService.loadCartFromApi(userEmail)
        .then((apiCart) => {
          if (!isActive) return;

          const mergedCart = [...apiCart];
          guestCart.forEach((guestItem) => {
            const alreadyAdded = mergedCart.some((item) => (
              String(item.canId) === String(guestItem.canId)
              && String(item.checkIn) === String(guestItem.checkIn)
              && String(item.checkOut) === String(guestItem.checkOut)
            ));
            if (!alreadyAdded) mergedCart.push(guestItem);
          });

          setCartItems(cartService.saveCart(cartOwner, mergedCart));
          if (guestCart.length > 0) cartService.clearCart(STORAGE_KEYS.GUEST_CART_OWNER);
        })
        .catch(() => {})
        .finally(() => {
          if (isActive) setIsHydrated(true);
        });
    } else {
      setCartItems(cartService.getCart(STORAGE_KEYS.GUEST_CART_OWNER));
      setIsHydrated(true);
    }

    return () => {
      isActive = false;
    };
  }, [isLoggedIn, userEmail]);

  useEffect(() => {
    if (!isHydrated) return;
    cartService.saveCart(isLoggedIn && userEmail ? userEmail : STORAGE_KEYS.GUEST_CART_OWNER, cartItems);
  }, [cartItems, isHydrated, isLoggedIn, userEmail]);

  const updateCart = (nextCart) => {
    const resolvedCart = typeof nextCart === 'function' ? nextCart(cartItems) : nextCart;
    const normalizedCart = Array.isArray(resolvedCart) ? resolvedCart : [];
    setCartItems(normalizedCart);
    return normalizedCart;
  };

  const addToCart = (item, bypassDateCheck = false) => {
    const cartOwner = isLoggedIn && userEmail ? userEmail : STORAGE_KEYS.GUEST_CART_OWNER;
    const updatedCart = cartService.addToCart(item, cartOwner, bypassDateCheck);
    setCartItems(updatedCart);
    return updatedCart;
  };

  const removeFromCart = (cartItemId) => {
    const cartOwner = isLoggedIn && userEmail ? userEmail : STORAGE_KEYS.GUEST_CART_OWNER;
    const updatedCart = cartService.removeFromCart(cartItemId, cartOwner);
    setCartItems(updatedCart);
    return updatedCart;
  };

  const clearCart = () => {
    const cartOwner = isLoggedIn && userEmail ? userEmail : STORAGE_KEYS.GUEST_CART_OWNER;
    const updatedCart = cartService.clearCart(cartOwner);
    setCartItems(updatedCart);
    return updatedCart;
  };

  const refreshCart = () => {
    const updatedCart = cartService.getCart(isLoggedIn && userEmail ? userEmail : STORAGE_KEYS.GUEST_CART_OWNER);
    setCartItems(updatedCart);
    return updatedCart;
  };

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateCart,
    clearCart,
    refreshCart
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};
