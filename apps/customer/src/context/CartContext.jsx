import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { calculateOrderPriceSummary } from '../utils/pricing';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'pjm_customer_cart';

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.items)) return parsed;
      }
    } catch (e) {}
    return {
      items: [],
      vendor: null,
      deliveryAddressId: null,
      deliveryAddress: null,
      appliedCoupon: null
    };
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [conflictModal, setConflictModal] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('pjm_cart_updated', { detail: cart }));
      }
    } catch (e) {}
  }, [cart]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3200);
  }, []);

  const syncCartWithBackend = useCallback(async () => {
    const curToken = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (!curToken) return;
    try {
      const res = await api.get('/customer/cart');
      if (res?.success && res.data) {
        const backendCart = res.data;
        const backendItems = Array.isArray(backendCart.items) ? backendCart.items : [];
        if (backendItems.length > 0) {
          const formattedItems = backendItems.map((i) => {
            const foodObj = i.foodItem || {};
            const mrp = foodObj.pricePaise || i.pricePaise || 0;
            const selling = i.pricePaise || foodObj.discountPricePaise || foodObj.pricePaise || mrp;
            return {
              _id: i._id,
              foodItemId: foodObj._id || i.foodItem,
              foodItem: foodObj,
              name: i.name || foodObj.name,
              image: i.image || foodObj.images?.[0] || '',
              quantity: i.quantity || 1,
              pricePaise: selling,
              mrpPaise: mrp,
              customizations: i.customizations || [],
              specialInstructions: i.specialInstructions || ''
            };
          });
          setCart((prev) => ({
            ...prev,
            items: formattedItems,
            vendor: backendCart.vendor || prev.vendor,
            deliveryAddressId: backendCart.deliveryAddressId?._id || backendCart.deliveryAddressId || prev.deliveryAddressId,
            deliveryAddress: backendCart.deliveryAddress || prev.deliveryAddress,
            appliedCoupon: backendCart.appliedCoupon || prev.appliedCoupon
          }));
        }
      }
    } catch (err) {}
  }, []);

  useEffect(() => {
    syncCartWithBackend();
    const handleStorage = (e) => {
      if (e.key === 'pjm_customer_token' && e.newValue) syncCartWithBackend();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [syncCartWithBackend]);

  const performAddToCart = async (food, quantity = 1, options = {}) => {
    const foodId = food._id || food.foodItemId;
    const vendorObj = typeof food.vendor === 'object' ? food.vendor : options.vendor || { _id: food.vendor, kitchenName: options.kitchenName || 'Partner Kitchen' };
    const unitMrp = food.pricePaise || 0;
    const baseSelling = food.discountPricePaise || food.pricePaise || unitMrp;
    const customizations = Array.isArray(options.customizations) ? options.customizations : [];
    const customExtra = customizations.reduce((s, c) => s + Number(c.extraPricePaise || 0), 0);
    const unitSelling = baseSelling + customExtra;

    setLoading(true);
    setCart((prev) => {
      const baseItems = options.replaceVendor ? [] : [...prev.items];
      const custKey = JSON.stringify(customizations);
      const idx = baseItems.findIndex(
        (i) => (i.foodItemId || i.foodItem?._id) === foodId && JSON.stringify(i.customizations || []) === custKey
      );
      if (idx > -1) {
        baseItems[idx] = {
          ...baseItems[idx],
          quantity: baseItems[idx].quantity + quantity,
          pricePaise: unitSelling
        };
      } else {
        baseItems.push({
          foodItemId: foodId,
          foodItem: food,
          name: food.name,
          image: food.images?.[0] || food.imageUrl || '',
          quantity,
          pricePaise: unitSelling,
          mrpPaise: Math.max(unitMrp + customExtra, unitSelling),
          customizations,
          specialInstructions: options.specialInstructions || ''
        });
      }
      return {
        ...prev,
        vendor: vendorObj,
        items: baseItems,
        appliedCoupon: options.replaceVendor ? null : prev.appliedCoupon
      };
    });

    const curToken = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (curToken) {
      try {
        const res = await api.post('/customer/cart/add', {
          foodItemId: foodId,
          quantity,
          customizations,
          specialInstructions: options.specialInstructions || '',
          replaceVendor: Boolean(options.replaceVendor)
        });
        if (res?.success && res.data?.items) {
          await syncCartWithBackend();
        }
      } catch (err) {}
    }

    setLoading(false);
    showToast(`${food.name || 'Item'} added to cart`);
    if (options.openDrawer !== false) setIsDrawerOpen(true);
  };

  const addToCart = async (food, quantity = 1, options = {}) => {
    const newVendorId = typeof food.vendor === 'object' ? (food.vendor._id || food.vendor.id) : food.vendor;
    const curVendorId = typeof cart.vendor === 'object' ? (cart.vendor?._id || cart.vendor?.id) : cart.vendor;

    if (cart.items.length > 0 && curVendorId && newVendorId && String(curVendorId) !== String(newVendorId) && !options.replaceVendor) {
      setConflictModal({
        newFood: food,
        newQty: quantity,
        options,
        existingKitchen: cart.vendor?.kitchenName || 'Current Restaurant',
        newKitchen: food.vendor?.kitchenName || options.kitchenName || 'New Restaurant'
      });
      return false;
    }

    await performAddToCart(food, quantity, options);
    return true;
  };

  const confirmReplaceCart = async () => {
    if (!conflictModal) return;
    const { newFood, newQty, options } = conflictModal;
    setConflictModal(null);
    await performAddToCart(newFood, newQty, { ...options, replaceVendor: true });
  };

  const cancelReplaceCart = () => setConflictModal(null);

  const updateQuantity = async (itemIdOrFoodId, nextQty) => {
    const qty = Number(nextQty);
    const prevTarget = cart.items.find((i) => i._id === itemIdOrFoodId || i.foodItemId === itemIdOrFoodId || i.foodItem?._id === itemIdOrFoodId);

    setCart((prev) => {
      const updated = qty <= 0
        ? prev.items.filter((i) => i._id !== itemIdOrFoodId && i.foodItemId !== itemIdOrFoodId && i.foodItem?._id !== itemIdOrFoodId)
        : prev.items.map((i) => (i._id === itemIdOrFoodId || i.foodItemId === itemIdOrFoodId || i.foodItem?._id === itemIdOrFoodId ? { ...i, quantity: qty } : i));
      return {
        ...prev,
        items: updated,
        vendor: updated.length === 0 ? null : prev.vendor,
        appliedCoupon: updated.length === 0 ? null : prev.appliedCoupon
      };
    });

    const curToken = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (curToken && prevTarget?._id) {
      try {
        await api.put(`/customer/cart/item/${prevTarget._id}`, { quantity: qty });
      } catch (err) {}
    }
  };

  const removeFromCart = async (itemIdOrFoodId) => {
    await updateQuantity(itemIdOrFoodId, 0);
  };

  const clearCart = async () => {
    setCart({ items: [], vendor: null, deliveryAddressId: null, deliveryAddress: null, appliedCoupon: null });
    const curToken = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (curToken) {
      try {
        await api.delete('/customer/cart');
      } catch (err) {}
    }
  };

  const applyCoupon = async (code) => {
    if (!code) return false;
    try {
      const res = await api.post('/customer/cart/apply-coupon', { code: code.trim().toUpperCase() });
      if (res?.success) {
        const couponData = res.data?.cart?.appliedCoupon || { code: code.trim().toUpperCase(), discountPaise: 5000 };
        setCart((prev) => ({ ...prev, appliedCoupon: couponData }));
        showToast(res.message || 'Coupon applied!');
        return true;
      }
    } catch (err) {
      showToast(err?.message || 'Unable to apply coupon', 'error');
    }
    return false;
  };

  const removeCoupon = async () => {
    setCart((prev) => ({ ...prev, appliedCoupon: null }));
    const curToken = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (curToken) {
      try {
        await api.post('/customer/cart/remove-coupon');
      } catch (err) {}
    }
  };

  const setDeliveryDetails = useCallback((details) => {
    setCart((prev) => ({
      ...prev,
      deliveryAddressId: details.deliveryAddressId ?? prev.deliveryAddressId,
      deliveryAddress: details.deliveryAddress ?? prev.deliveryAddress
    }));
  }, []);

  const [liveFeePreview, setLiveFeePreview] = useState({
    platformFeePaise: 0,
    gstAmountPaise: 0,
    deliveryFeePaise: null,
    waivedReason: ''
  });

  const baseSummary = useMemo(() => calculateOrderPriceSummary(cart.items, cart.appliedCoupon), [cart.items, cart.appliedCoupon]);

  const fetchLivePlatformFee = useCallback(async () => {
    if (!cart.items || cart.items.length === 0) {
      setLiveFeePreview({ platformFeePaise: 0, gstAmountPaise: 0, deliveryFeePaise: null, waivedReason: '' });
      return;
    }
    try {
      const vendorId = typeof cart.vendor === 'object' ? (cart.vendor?._id || cart.vendor?.id) : cart.vendor;
      const res = await api.post('/orders/preview-platform-fee', {
        foodSubtotalPaise: baseSummary.subTotalPaise,
        vendorId,
        city: cart.deliveryAddress?.city || undefined,
        pincode: cart.deliveryAddress?.pincode || undefined,
        discountPaise: baseSummary.couponDiscountPaise || 0
      });
      const d = res?.data ?? res;
      if (d && typeof d.platformFeePaise === 'number') {
        setLiveFeePreview({
          platformFeePaise: d.platformFeePaise || 0,
          gstAmountPaise: d.taxPaise || d.feeGstPaise || 0,
          deliveryFeePaise: d.deliveryFeePaise ?? null,
          waivedReason: d.waivedReason || ''
        });
      }
    } catch (err) {}
  }, [cart.items?.length, cart.vendor, cart.deliveryAddress, baseSummary.subTotalPaise, baseSummary.couponDiscountPaise]);

  useEffect(() => {
    fetchLivePlatformFee();
  }, [fetchLivePlatformFee]);

  useEffect(() => {
    const sock = getSocket();
    const onFeeChange = () => fetchLivePlatformFee();
    sock.on('connect', onFeeChange);
    sock.on('platformFee:updated', onFeeChange);
    sock.on('platformFee:overrideUpdated', onFeeChange);
    return () => {
      sock.off('connect', onFeeChange);
      sock.off('platformFee:updated', onFeeChange);
      sock.off('platformFee:overrideUpdated', onFeeChange);
    };
  }, [fetchLivePlatformFee]);

  const vendorDeliveryPaise = useMemo(() => {
    if (liveFeePreview.deliveryFeePaise !== null && liveFeePreview.deliveryFeePaise !== undefined) {
      return liveFeePreview.deliveryFeePaise;
    }
    const v = cart.vendor;
    if (v && typeof v === 'object') {
      if (v.freeDeliveryAbovePaise && baseSummary.subTotalPaise >= v.freeDeliveryAbovePaise) return 0;
      if (typeof v.deliveryFeePaise === 'number') return v.deliveryFeePaise;
    }
    return baseSummary.deliveryChargesPaise;
  }, [liveFeePreview.deliveryFeePaise, cart.vendor, baseSummary.subTotalPaise, baseSummary.deliveryChargesPaise]);

  const priceSummary = useMemo(() => {
    return calculateOrderPriceSummary(cart.items, cart.appliedCoupon, {
      platformFeePaise: liveFeePreview.platformFeePaise,
      feeGstPaise: liveFeePreview.gstAmountPaise,
      deliveryChargesPaise: vendorDeliveryPaise,
      waivedReason: liveFeePreview.waivedReason
    });
  }, [cart.items, cart.appliedCoupon, liveFeePreview, vendorDeliveryPaise]);

  return (
    <CartContext.Provider
      value={{
        cart,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        toggleDrawer: () => setIsDrawerOpen((prev) => !prev),
        priceSummary,
        itemCount: priceSummary.itemCount,
        mrpTotalPaise: priceSummary.mrpPaise,
        itemDiscountPaise: priceSummary.itemDiscountPaise,
        couponDiscountPaise: priceSummary.couponDiscountPaise,
        totalDiscountPaise: priceSummary.totalDiscountPaise,
        subtotalPaise: priceSummary.subTotalPaise,
        deliveryFeePaise: priceSummary.deliveryChargesPaise,
        savingsPaise: priceSummary.totalDiscountPaise,
        platformFeePaise: priceSummary.platformFeePaise || 0,
        taxPaise: priceSummary.feeGstPaise || 0,
        grandTotalPaise: priceSummary.grandTotalPayablePaise,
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
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
