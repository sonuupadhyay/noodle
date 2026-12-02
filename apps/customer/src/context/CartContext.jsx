import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { calculateOrderPriceSummary } from '../utils/pricing';

const CartContext = createContext(null);

const CART_STORAGE_KEY = 'pjm_customer_cart';

export function CartProvider({ children }) {
  // Load initial cart from localStorage
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.items)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse saved cart from localStorage', e);
    }
    return {
      items: [],
      vendor: null,
      deliveryStation: '',
      trainNumber: '',
      coach: '',
      seat: '',
      appliedCoupon: null
    };
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null); // { message, type: 'success' | 'error' | 'info' }
  const [conflictModal, setConflictModal] = useState(null); // { newFood, newQty, existingKitchen, newKitchen }

  const token = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('pjm_cart_updated', { detail: cart }));
      }
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  // Synchronize cart with backend when token is available
  const syncCartWithBackend = useCallback(async () => {
    const curToken = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (!curToken) return;

    try {
      const res = await api.get('/customer/cart');
      if (res && res.success && res.data) {
        const backendCart = res.data;
        const backendItems = Array.isArray(backendCart.items) ? backendCart.items : [];

        // Check if local cart has items
        const localSaved = typeof window !== 'undefined' ? localStorage.getItem(CART_STORAGE_KEY) : null;
        let localCart = null;
        try {
          if (localSaved) localCart = JSON.parse(localSaved);
        } catch (e) {}

        const localItems = Array.isArray(localCart?.items) ? localCart.items : [];

        if (backendItems.length > 0) {
          // Normalize items format from backend
          const formattedItems = backendItems.map((i) => {
            const foodObj = i.foodItem || {};
            const mrp = foodObj.pricePaise || i.pricePaise || 0;
            const selling = i.pricePaise || foodObj.discountPricePaise || foodObj.pricePaise || mrp;
            const dChargePaise = foodObj.deliveryChargePaise !== undefined
              ? foodObj.deliveryChargePaise
              : (foodObj.deliveryCharge !== undefined ? Math.round(foodObj.deliveryCharge * 100) : (i.deliveryChargePaise || 0));

            return {
              _id: i._id,
              foodItemId: foodObj._id || i.foodItem,
              foodItem: foodObj,
              quantity: i.quantity || 1,
              pricePaise: selling,
              mrpPaise: mrp,
              deliveryCharge: dChargePaise / 100,
              deliveryChargePaise: dChargePaise,
              specialInstructions: i.specialInstructions || ''
            };
          });

          setCart((prev) => ({
            ...prev,
            items: formattedItems,
            vendor: backendCart.vendor || prev.vendor,
            deliveryStation: backendCart.deliveryStation || prev.deliveryStation,
            trainNumber: backendCart.trainNumber || prev.trainNumber,
            coach: backendCart.coach || prev.coach,
            seat: backendCart.seat || prev.seat,
            appliedCoupon: backendCart.appliedCoupon || prev.appliedCoupon
          }));
        } else if (localItems.length > 0) {
          // Local cart has items, but backend cart is empty: sync local items up to backend
          for (const item of localItems) {
            const fId = item.foodItemId || item.foodItem?._id || item._id;
            if (fId) {
              await api.post('/customer/cart/items', {
                foodItemId: fId,
                quantity: item.quantity || 1,
                deliveryStation: localCart?.deliveryStation || '',
                trainNumber: localCart?.trainNumber || '',
                coach: localCart?.coach || '',
                seat: localCart?.seat || '',
                specialInstructions: item.specialInstructions || ''
              }).catch(() => {});
            }
          }
        }
      }
    } catch (err) {
      console.warn('Backend cart sync note:', err.message);
    }
  }, []);

  useEffect(() => {
    syncCartWithBackend();

    const handleAuthChange = () => {
      syncCartWithBackend();
    };

    window.addEventListener('pjm_auth_changed', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      window.removeEventListener('pjm_auth_changed', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [syncCartWithBackend]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Add Item to Cart
  const addToCart = async (food, quantity = 1, options = {}) => {
    setLoading(true);
    try {
      const foodId = food._id || food.foodItemId;
      const foodVendorId = food.vendor?._id || food.vendor;
      const currentVendorId = cart.vendor?._id || cart.vendor;

      // Check single-vendor rule
      if (
        currentVendorId &&
        foodVendorId &&
        currentVendorId.toString() !== foodVendorId.toString() &&
        cart.items.length > 0
      ) {
        // Trigger conflict modal
        setConflictModal({
          newFood: food,
          newQty: quantity,
          existingKitchen: cart.vendor?.kitchenName || 'Current Kitchen',
          newKitchen: food.vendor?.kitchenName || 'New Kitchen'
        });
        setLoading(false);
        return false;
      }

      const mrp = food.pricePaise || (food.price ? Math.round(food.price * 100) : 0);
      const selling = food.discountPricePaise || food.pricePaise || mrp;
      const itemDeliveryPaise = food.deliveryChargePaise !== undefined
        ? food.deliveryChargePaise
        : (food.deliveryCharge !== undefined ? Math.round(food.deliveryCharge * 100) : 0);

      // Update local cart state immediately
      let updatedItems = [...cart.items];
      const existingIdx = updatedItems.findIndex(
        (i) => i.foodItemId?.toString() === foodId.toString() || i.foodItem?._id?.toString() === foodId.toString()
      );

      if (existingIdx > -1) {
        updatedItems[existingIdx] = {
          ...updatedItems[existingIdx],
          quantity: updatedItems[existingIdx].quantity + quantity,
          pricePaise: selling,
          mrpPaise: mrp,
          deliveryCharge: itemDeliveryPaise / 100,
          deliveryChargePaise: itemDeliveryPaise
        };
      } else {
        updatedItems.push({
          foodItemId: foodId,
          foodItem: food,
          quantity,
          pricePaise: selling,
          mrpPaise: mrp,
          deliveryCharge: itemDeliveryPaise / 100,
          deliveryChargePaise: itemDeliveryPaise,
          specialInstructions: options.specialInstructions || ''
        });
      }

      const updatedVendor = food.vendor || cart.vendor;
      const updatedDeliveryStation = options.stationCode || cart.deliveryStation || food.vendor?.deliveryStations?.[0] || '';

      const updatedCart = {
        ...cart,
        items: updatedItems,
        vendor: updatedVendor,
        deliveryStation: updatedDeliveryStation,
        trainNumber: options.trainNumber || cart.trainNumber,
        coach: options.coach || cart.coach,
        seat: options.seat || cart.seat
      };

      setCart(updatedCart);
      showToast(`Added ${quantity}x "${food.name}" to cart!`);

      if (!options.silent) {
        setIsDrawerOpen(true);
      }

      // Sync with backend if user has token
      const curToken = localStorage.getItem('pjm_customer_token');
      if (curToken) {
        try {
          const res = await api.post('/customer/cart/items', {
            foodItemId: foodId,
            quantity,
            deliveryStation: updatedDeliveryStation,
            trainNumber: updatedCart.trainNumber,
            coach: updatedCart.coach,
            seat: updatedCart.seat,
            specialInstructions: options.specialInstructions,
            replaceVendor: options.replaceVendor || false
          });
          if (res.success && res.data?._id) {
            // Keep backend generated IDs for items
            if (Array.isArray(res.data.items)) {
              setCart((prev) => ({
                ...prev,
                items: res.data.items.map((i) => {
                  const fObj = i.foodItem || food;
                  const delChargePaise = fObj.deliveryChargePaise !== undefined
                    ? fObj.deliveryChargePaise
                    : (fObj.deliveryCharge !== undefined ? Math.round(fObj.deliveryCharge * 100) : (i.deliveryChargePaise || 0));

                  return {
                    _id: i._id,
                    foodItemId: fObj._id || i.foodItem,
                    foodItem: fObj,
                    quantity: i.quantity,
                    pricePaise: i.pricePaise,
                    mrpPaise: fObj.pricePaise || i.pricePaise,
                    deliveryCharge: delChargePaise / 100,
                    deliveryChargePaise: delChargePaise,
                    specialInstructions: i.specialInstructions || ''
                  };
                }),
                vendor: res.data.vendor || prev.vendor
              }));
            }
          }
        } catch (apiErr) {
          console.warn('Backend cart sync note:', apiErr.message);
        }
      }

      return true;
    } catch (err) {
      showToast(err.message || 'Failed to add item to cart', 'error');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Replace Cart with New Kitchen's food when confirmed
  const confirmReplaceCart = async () => {
    if (!conflictModal) return;
    const { newFood, newQty } = conflictModal;
    setConflictModal(null);

    // Clear cart first
    setCart({
      items: [],
      vendor: null,
      deliveryStation: '',
      trainNumber: '',
      coach: '',
      seat: '',
      appliedCoupon: null
    });

    // Add new food with replaceVendor: true
    await addToCart(newFood, newQty, { replaceVendor: true });
  };

  const cancelReplaceCart = () => {
    setConflictModal(null);
  };

  // Update item quantity
  const updateQuantity = async (foodItemId, delta) => {
    let itemToRemoveId = null;

    setCart((prev) => {
      const updated = prev.items
        .map((item) => {
          const matched =
            item.foodItemId?.toString() === foodItemId.toString() ||
            item.foodItem?._id?.toString() === foodItemId.toString() ||
            item._id?.toString() === foodItemId.toString();

          if (!matched) return item;

          const newQty = item.quantity + delta;
          if (newQty <= 0) {
            itemToRemoveId = item._id || item.foodItemId;
            return null;
          }
          return { ...item, quantity: newQty };
        })
        .filter(Boolean);

      return {
        ...prev,
        items: updated,
        vendor: updated.length === 0 ? null : prev.vendor,
        appliedCoupon: updated.length === 0 ? null : prev.appliedCoupon
      };
    });

    // Backend sync
    const curToken = localStorage.getItem('pjm_customer_token');
    if (curToken) {
      try {
        const item = cart.items.find(
          (i) =>
            i.foodItemId?.toString() === foodItemId.toString() ||
            i.foodItem?._id?.toString() === foodItemId.toString() ||
            i._id?.toString() === foodItemId.toString()
        );

        if (item) {
          const newQty = item.quantity + delta;
          const backendId = item._id || item.foodItemId;
          if (newQty <= 0) {
            await api.delete(`/customer/cart/items/${backendId}`);
          } else {
            await api.put(`/customer/cart/items/${backendId}`, { quantity: newQty });
          }
        }
      } catch (err) {
        console.warn('Backend quantity update note:', err.message);
      }
    }
  };

  // Remove Item completely
  const removeFromCart = async (foodItemId) => {
    const item = cart.items.find(
      (i) =>
        i.foodItemId?.toString() === foodItemId.toString() ||
        i.foodItem?._id?.toString() === foodItemId.toString() ||
        i._id?.toString() === foodItemId.toString()
    );

    const itemName = item?.foodItem?.name || 'Item';

    setCart((prev) => {
      const updated = prev.items.filter(
        (i) =>
          i.foodItemId?.toString() !== foodItemId.toString() &&
          i.foodItem?._id?.toString() !== foodItemId.toString() &&
          i._id?.toString() !== foodItemId.toString()
      );
      return {
        ...prev,
        items: updated,
        vendor: updated.length === 0 ? null : prev.vendor,
        appliedCoupon: updated.length === 0 ? null : prev.appliedCoupon
      };
    });

    showToast(`Removed "${itemName}" from cart`, 'info');

    const curToken = localStorage.getItem('pjm_customer_token');
    if (curToken && item) {
      try {
        const backendId = item._id || item.foodItemId;
        await api.delete(`/customer/cart/items/${backendId}`);
      } catch (err) {
        console.warn('Backend remove note:', err.message);
      }
    }
  };

  // Clear Cart completely
  const clearCart = async () => {
    setCart({
      items: [],
      vendor: null,
      deliveryStation: '',
      trainNumber: '',
      coach: '',
      seat: '',
      appliedCoupon: null
    });
    localStorage.removeItem(CART_STORAGE_KEY);
    showToast('Your train cart has been cleared');

    const curToken = localStorage.getItem('pjm_customer_token');
    if (curToken) {
      try {
        await api.delete('/customer/cart');
      } catch (err) {
        console.warn('Backend clear cart note:', err.message);
      }
    }
  };

  // Apply Coupon
  const applyCoupon = async (couponCode) => {
    if (!couponCode || !couponCode.trim()) {
      showToast('Please enter a coupon code', 'error');
      return false;
    }

    const code = couponCode.trim().toUpperCase();

    // Check backend first if token present
    const curToken = localStorage.getItem('pjm_customer_token');
    if (curToken) {
      try {
        const res = await api.post('/customer/cart/coupon', { code });
        if (res.success && res.data) {
          const discountPaise = res.data.cart?.appliedCoupon?.discountPaise || 5000;
          setCart((prev) => ({
            ...prev,
            appliedCoupon: {
              code,
              discountPaise
            }
          }));
          showToast(`Coupon ${code} applied successfully!`);
          return true;
        }
      } catch (err) {
        showToast(err.message || 'Invalid or expired coupon code', 'error');
        return false;
      }
    }

    // Client-side fallback for guests
    const subtotal = cart.items.reduce((sum, i) => sum + i.pricePaise * i.quantity, 0);
    let discountPaise = 0;

    if (code === 'JAIN10') {
      discountPaise = Math.round(subtotal * 0.1);
      if (discountPaise > 10000) discountPaise = 10000;
    } else if (code === 'SATVIK50') {
      discountPaise = 5000;
    } else if (code === 'FIRSTTRAIN') {
      discountPaise = Math.round(subtotal * 0.15);
      if (discountPaise > 15000) discountPaise = 15000;
    } else if (code === 'PUREJAIN') {
      discountPaise = 7500;
    } else {
      showToast('Invalid coupon code. Try JAIN10 or SATVIK50', 'error');
      return false;
    }

    setCart((prev) => ({
      ...prev,
      appliedCoupon: {
        code,
        discountPaise: Math.min(discountPaise, subtotal)
      }
    }));
    showToast(`Coupon ${code} applied! Saved ₹${(discountPaise / 100).toFixed(0)}`);
    return true;
  };

  // Remove Coupon
  const removeCoupon = async () => {
    setCart((prev) => ({ ...prev, appliedCoupon: null }));
    showToast('Coupon removed');

    const curToken = localStorage.getItem('pjm_customer_token');
    if (curToken) {
      try {
        await api.delete('/customer/cart/coupon');
      } catch (e) {
        // ignore
      }
    }
  };

  // Delivery details setter
  const setDeliveryDetails = (details = {}) => {
    setCart((prev) => ({
      ...prev,
      ...details
    }));
  };

  // Real-time Server-Calculated Platform Fee & GST State
  const [liveFeePreview, setLiveFeePreview] = useState({
    platformFeePaise: 0,
    gstAmountPaise: 0,
    waivedReason: '',
    appliedSource: 'GLOBAL_CONFIG',
    appliedMode: 'FIXED',
    feePercent: 0,
    gstPercent: 0
  });

  // 5-Row Order Price Calculations via Centralized Pricing Engine + Live Server Fee
  const baseSummary = useMemo(() => {
    return calculateOrderPriceSummary(cart.items, cart.appliedCoupon);
  }, [cart.items, cart.appliedCoupon]);

  const fetchLivePlatformFee = useCallback(async () => {
    if (!cart.items || cart.items.length === 0) {
      setLiveFeePreview((prev) => ({ ...prev, platformFeePaise: 0, gstAmountPaise: 0, waivedReason: '' }));
      return;
    }
    try {
      const foodSubtotalPaise = Math.max(0, (baseSummary.subTotalPaise || 0) + (baseSummary.couponDiscountPaise || 0));
      const vendorId = cart.vendor?._id || cart.vendor || null;
      const res = await api.post('/orders/fee-preview', { foodSubtotalPaise, vendorId });
      const d = res?.data ?? res;
      if (d && typeof d.platformFeePaise === 'number') {
        setLiveFeePreview({
          platformFeePaise: d.platformFeePaise || 0,
          gstAmountPaise: d.gstAmountPaise || 0,
          waivedReason: d.waivedReason || '',
          appliedSource: d.appliedSource || 'GLOBAL_CONFIG',
          appliedMode: d.appliedMode || 'FIXED',
          feePercent: d.feePercent || 0,
          gstPercent: d.gstPercent || 0
        });
      }
    } catch (err) {
      console.warn('Platform fee preview fallback:', err?.message);
    }
  }, [cart.items?.length, cart.vendor, baseSummary.subTotalPaise, baseSummary.couponDiscountPaise]);

  useEffect(() => {
    fetchLivePlatformFee();
  }, [fetchLivePlatformFee]);

  useEffect(() => {
    const sock = getSocket();
    const onFeeChange = () => fetchLivePlatformFee();
    sock.on('platformFee:updated', onFeeChange);
    sock.on('platformFee:overrideUpdated', onFeeChange);
    return () => {
      sock.off('platformFee:updated', onFeeChange);
      sock.off('platformFee:overrideUpdated', onFeeChange);
    };
  }, [fetchLivePlatformFee]);

  const priceSummary = useMemo(() => {
    return calculateOrderPriceSummary(cart.items, cart.appliedCoupon, {
      platformFeePaise: liveFeePreview.platformFeePaise,
      feeGstPaise: liveFeePreview.gstAmountPaise,
      waivedReason: liveFeePreview.waivedReason
    });
  }, [cart.items, cart.appliedCoupon, liveFeePreview]);

  const itemCount = priceSummary.itemCount;
  const mrpTotalPaise = priceSummary.mrpPaise;
  const itemDiscountPaise = priceSummary.itemDiscountPaise;
  const couponDiscountPaise = priceSummary.couponDiscountPaise;
  const totalDiscountPaise = priceSummary.totalDiscountPaise;
  const subtotalPaise = priceSummary.subTotalPaise;
  const deliveryFeePaise = priceSummary.deliveryChargesPaise;
  const savingsPaise = priceSummary.totalDiscountPaise;
  const platformFeePaise = priceSummary.platformFeePaise || 0;
  const taxPaise = priceSummary.feeGstPaise || 0;
  const grandTotalPaise = priceSummary.grandTotalPayablePaise;

  return (
    <CartContext.Provider
      value={{
        cart,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        toggleDrawer: () => setIsDrawerOpen((prev) => !prev),
        priceSummary,
        itemCount,
        mrpTotalPaise,
        itemDiscountPaise,
        couponDiscountPaise,
        totalDiscountPaise,
        subtotalPaise,
        deliveryFeePaise,
        savingsPaise,
        platformFeePaise,
        taxPaise,
        grandTotalPaise,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        setDeliveryDetails,
        syncCartWithBackend,
        toast,
        showToast,
        conflictModal,
        confirmReplaceCart,
        cancelReplaceCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
