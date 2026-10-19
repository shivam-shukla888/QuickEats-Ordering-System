import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getCartApi, addCartItemApi, updateCartItemApi, removeCartItemApi, clearCartApi } from '../api/cartApi';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('quickeats_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [cartRestaurant, setCartRestaurant] = useState(() => {
    try {
      const saved = localStorage.getItem('quickeats_cart_restaurant');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [deliveryTip, setDeliveryTip] = useState(0);
  const [deliveryInstructions, setDeliveryInstructions] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');

  const [deliveryLocation, setDeliveryLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('quickeats_location');
      return saved ? JSON.parse(saved) : {
        address: 'Connaught Place, New Delhi',
        landmark: 'Near Metro Gate #2',
        tag: 'Home',
        lat: 28.6289,
        lng: 77.2185
      };
    } catch (e) {
      return {
        address: 'Connaught Place, New Delhi',
        landmark: 'Near Metro Gate #2',
        tag: 'Home',
        lat: 28.6289,
        lng: 77.2185
      };
    }
  });

  // Sync to local storage for persistence across reloads
  useEffect(() => {
    try {
      localStorage.setItem('quickeats_cart', JSON.stringify(cartItems));
      localStorage.setItem('quickeats_cart_restaurant', JSON.stringify(cartRestaurant));
    } catch (e) {}
  }, [cartItems, cartRestaurant]);

  useEffect(() => {
    try {
      localStorage.setItem('quickeats_location', JSON.stringify(deliveryLocation));
    } catch (e) {}
  }, [deliveryLocation]);

  // Recalculate coupon discount whenever cart items change
  useEffect(() => {
    if (appliedCoupon) {
      applyCouponCode(appliedCoupon.code);
    }
  }, [cartItems]);

  // Pull server-side cart when user logs in
  const syncServerCart = useCallback(async () => {
    const token = localStorage.getItem('quickeats_token');
    if (!token) return;

    try {
      const serverCart = await getCartApi();
      if (serverCart && serverCart.items && serverCart.items.length > 0) {
        const mappedItems = serverCart.items.map(item => ({
          menuId: item.menuItemId,
          id: item.menuItemId,
          cartItemId: item.id,
          itemName: item.name,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          specialInstructions: item.specialInstructions
        }));
        setCartItems(mappedItems);
        if (serverCart.restaurantId && !cartRestaurant) {
          setCartRestaurant({ id: serverCart.restaurantId, name: 'Selected Restaurant' });
        }
      }
    } catch (err) {
      // Backend may be cold starting or unauthenticated; fallback quietly
    }
  }, [cartRestaurant]);

  useEffect(() => {
    syncServerCart();
  }, []);

  const addToCart = async (menuItem, restaurant) => {
    const targetMenuId = menuItem.menuId || menuItem.id;

    if (cartRestaurant && cartRestaurant.id !== restaurant.id) {
      if (!window.confirm(`Your cart contains items from "${cartRestaurant.name}". Clear cart to add items from "${restaurant.name}"?`)) {
        return;
      }
      setCartItems([{
        ...menuItem,
        menuId: targetMenuId,
        id: targetMenuId,
        quantity: 1
      }]);
      setCartRestaurant(restaurant);

      // Async sync with backend
      const token = localStorage.getItem('quickeats_token');
      if (token) {
        try {
          await clearCartApi();
          await addCartItemApi(targetMenuId, 1, restaurant.id);
        } catch (e) {}
      }
      return;
    }

    if (!cartRestaurant) {
      setCartRestaurant(restaurant);
    }

    setCartItems((prevItems) => {
      const existing = prevItems.find((i) => (i.menuId || i.id) === targetMenuId);
      if (existing) {
        return prevItems.map((i) =>
          (i.menuId || i.id) === targetMenuId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, {
        ...menuItem,
        menuId: targetMenuId,
        id: targetMenuId,
        quantity: 1
      }];
    });

    // Backend sync
    const token = localStorage.getItem('quickeats_token');
    if (token) {
      try {
        await addCartItemApi(targetMenuId, 1, restaurant.id);
      } catch (e) {}
    }
  };

  const updateQuantity = async (menuId, delta) => {
    let updatedTarget = null;

    setCartItems((prevItems) => {
      const updated = prevItems
        .map((item) => {
          if ((item.menuId || item.id) === menuId) {
            const newQty = item.quantity + delta;
            updatedTarget = { ...item, newQty };
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean);

      if (updated.length === 0) {
        setCartRestaurant(null);
      }
      return updated;
    });

    // Backend sync
    const token = localStorage.getItem('quickeats_token');
    if (token && updatedTarget) {
      try {
        if (updatedTarget.cartItemId) {
          if (updatedTarget.newQty <= 0) {
            await removeCartItemApi(updatedTarget.cartItemId);
          } else {
            await updateCartItemApi(updatedTarget.cartItemId, updatedTarget.newQty);
          }
        }
      } catch (e) {}
    }
  };

  const clearCart = async () => {
    setCartItems([]);
    setCartRestaurant(null);
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setDeliveryTip(0);
    setDeliveryInstructions([]);
    try {
      localStorage.removeItem('quickeats_cart');
      localStorage.removeItem('quickeats_cart_restaurant');
    } catch (e) {}

    const token = localStorage.getItem('quickeats_token');
    if (token) {
      try {
        await clearCartApi();
      } catch (e) {}
    }
  };

  // Coupon Logic
  const applyCouponCode = (code) => {
    const cleanCode = code.trim().toUpperCase();
    const itemTotal = getItemTotal();

    if (cleanCode === 'WELCOME50') {
      const discount = Math.min(itemTotal * 0.5, 150.0); // 50% OFF up to ₹150
      setAppliedCoupon({ code: 'WELCOME50', description: '50% OFF up to ₹150' });
      setCouponDiscount(discount);
      return { success: true, message: 'WELCOME50 applied! 50% discount added.' };
    } else if (cleanCode === 'QUICKEATS') {
      const discount = Math.min(itemTotal, 100.0); // Flat ₹100 OFF
      setAppliedCoupon({ code: 'QUICKEATS', description: 'Flat ₹100 OFF' });
      setCouponDiscount(discount);
      return { success: true, message: 'QUICKEATS applied! ₹100 discount added.' };
    } else if (cleanCode === 'FREEDEL') {
      setAppliedCoupon({ code: 'FREEDEL', description: 'Free Delivery' });
      setCouponDiscount(0);
      return { success: true, message: 'FREEDEL applied! Free Delivery unlocked.' };
    }

    return { success: false, message: 'Invalid coupon code. Try WELCOME50 or QUICKEATS!' };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
  };

  const toggleDeliveryInstruction = (instructionId) => {
    setDeliveryInstructions(prev =>
      prev.includes(instructionId)
        ? prev.filter(id => id !== instructionId)
        : [...prev, instructionId]
    );
  };

  const getItemTotal = () => {
    return cartItems.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
  };

  // Transparent Financial Breakdown
  const calculateBill = () => {
    const itemTotal = getItemTotal();
    const isFreeDel = itemTotal > 200 || appliedCoupon?.code === 'FREEDEL';
    const baseDeliveryFee = itemTotal > 0 ? (isFreeDel ? 0.0 : 30.0) : 0.0;
    const packagingCharge = itemTotal > 0 ? 15.0 : 0.0;
    const gstTax = itemTotal > 0 ? Math.round(itemTotal * 0.05 * 100) / 100 : 0.0; // 5% GST
    const discount = couponDiscount;
    const tip = deliveryTip;
    const grandTotal = Math.max(0, Math.round((itemTotal + baseDeliveryFee + packagingCharge + gstTax + tip - discount) * 100) / 100);

    return {
      itemTotal,
      deliveryFee: baseDeliveryFee,
      isFreeDelivery: isFreeDel,
      packagingCharge,
      gstTax,
      discount,
      tip,
      grandTotal
    };
  };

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
        paymentMethod,
        setPaymentMethod,
        deliveryLocation,
        setDeliveryLocation,
        syncServerCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
