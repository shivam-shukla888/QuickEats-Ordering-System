import React, { createContext, useContext, useState, useEffect } from 'react';

import axiosInstance from '../api/axiosInstance';
import { calculateOrder, offers } from '../utils/pricing';

function readStored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function restoreCart() {
  const restaurant = readStored('quickeats_cart_restaurant', null);
  const items = readStored('quickeats_cart', []);
  if (!restaurant?.id || !Array.isArray(items) || !items.length || !items.every(item => item?.menuId)) return {};
  try {
    calculateOrder(items);
    return { items, restaurant };
  } catch {
    return {};
  }
}

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [saved] = useState(restoreCart);
  const [cartItems, setCartItems] = useState(saved.items ?? []);
  const [cartRestaurant, setCartRestaurant] = useState(saved.restaurant ?? null);

  const [isCartOpen, setIsCartOpen] = useState(false);

  // During rolling deployments the older API only charges the item subtotal.
  const [pricing, setPricing] = useState('loading');
  useEffect(() => {
    if (!isCartOpen) return;
    let current = true;
    setPricing('loading');
    axiosInstance.get('/api/health').then(({ data }) => {
      if (!current) return;
      if (data.status !== 'UP') throw new Error('Service not ready');
      setPricing(data.checkout === 'paise-v1' ? 'full' : 'subtotal');
    }).catch(() => {
      if (current) setPricing('offline');
    });
    return () => { current = false; };
  }, [isCartOpen]);

  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const [deliveryTip, setDeliveryTip] = useState(0);
  const [deliveryInstructions, setDeliveryInstructions] = useState([]);


  const [deliveryLocation, setDeliveryLocation] = useState(() => {
    return readStored('quickeats_location', {
      address: 'Connaught Place, New Delhi',
      landmark: 'Near Metro Gate #2',
      tag: 'Home'
    });
  });

  useEffect(() => {
    localStorage.setItem('quickeats_cart', JSON.stringify(cartItems));
    localStorage.setItem('quickeats_cart_restaurant', JSON.stringify(cartRestaurant));
  }, [cartItems, cartRestaurant]);

  useEffect(() => {
    localStorage.setItem('quickeats_location', JSON.stringify(deliveryLocation));
  }, [deliveryLocation]);

  const addToCart = (menuItem, restaurant) => {
    if (cartRestaurant && cartRestaurant.id !== restaurant.id) {
      if (!window.confirm(`Your cart contains items from "${cartRestaurant.name}". Reset cart to add items from "${restaurant.name}"?`)) {
        return;
      }
      clearCart();
      setCartItems([{ ...menuItem, quantity: 1 }]);
      setCartRestaurant(restaurant);
      return;
    }

    if (!cartRestaurant) {
      setCartRestaurant(restaurant);
    }

    setCartItems((prevItems) => {
      const existing = prevItems.find((i) => i.menuId === menuItem.menuId);
      if (existing) {
        return prevItems.map((i) =>
          i.menuId === menuItem.menuId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, { ...menuItem, quantity: 1 }];
    });
  };

  const updateQuantity = (menuId, delta) => {
    const updated = cartItems
      .map(item => item.menuId === menuId ? { ...item, quantity: item.quantity + delta } : item)
      .filter(item => item.quantity > 0);
    if (updated.length) setCartItems(updated);
    else clearCart();
  };

  const clearCart = () => {
    setCartItems([]);
    setCartRestaurant(null);
    setAppliedCoupon(null);

    setDeliveryTip(0);
    setDeliveryInstructions([]);
    localStorage.removeItem('quickeats_cart');
    localStorage.removeItem('quickeats_cart_restaurant');
  };

  const applyCouponCode = input => {
    const code = input.trim().toUpperCase();
    if (!offers.has(code)) return { success: false, message: 'Try WELCOME50, QUICKEATS or FREEDEL.' };
    setAppliedCoupon({ code, description: offers.get(code) });
    return { success: true, message: code + ' applied' };
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const toggleDeliveryInstruction = (instructionId) => {
    setDeliveryInstructions(prev =>
      prev.includes(instructionId)
        ? prev.filter(id => id !== instructionId)
        : [...prev, instructionId]
    );
  };

  const calculateBill = () => {
    const bill = calculateOrder(cartItems, appliedCoupon?.code, deliveryTip);
    if (pricing === 'full') return bill;
    return { ...calculateOrder([]), itemTotal: bill.itemTotal, grandTotal: bill.itemTotal };
  };
  const getItemTotal = () => calculateBill().itemTotal;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartRestaurant,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        clearCart,
        getItemTotal,
        calculateBill,
        appliedCoupon,
        applyCouponCode,
        removeCoupon,
        deliveryTip,
        setDeliveryTip,
        deliveryInstructions,
        toggleDeliveryInstruction,
        pricing,
        deliveryLocation,
        setDeliveryLocation
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
