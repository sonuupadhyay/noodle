import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight, Train, Store } from 'lucide-react';

export default function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCart = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customer/cart');
      if (res.success) {
        setCart(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleUpdateQuantity = async (itemId, currentQty, delta) => {
    const newQty = currentQty + delta;
    try {
      const res = await api.put(`/customer/cart/items/${itemId}`, { quantity: newQty });
      if (res.success) {
        setCart(res.data);
      }
    } catch (err) {
      alert(err.message || 'Update failed');
    }
  };

  const calculateSubtotal = () => {
    if (!cart?.items) return 0;
    return cart.items.reduce((sum, item) => sum + (item.pricePaise * item.quantity), 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const subtotalPaise = calculateSubtotal();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex justify-between items-center border-b border-slate-200 pb-5">
        <div>
          <span className="px-3 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 rounded-full text-[11px] font-bold uppercase tracking-wider inline-block mb-2">
            Train Order Summary
          </span>
          <h1 className="text-2xl sm:text-3xl font-black font-display text-slate-900 tracking-tight">Your Train Food Cart</h1>
          <p className="text-xs text-slate-500 font-medium mt-1">Fresh pure Jain Satvik food prepared for your coach berth</p>
        </div>
        <Link to="/explore" className="text-xs font-bold text-brand-600 hover:text-brand-700 transition">
          + Add More Items
        </Link>
      </div>

      {!cart?.items || cart.items.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-card">
          <ShoppingBag size={42} className="mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">Your cart is currently empty</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Explore delicious Jain thalis, poha and satvik snacks for your journey.</p>
          <Link
            to="/explore"
            className="mt-5 inline-flex items-center space-x-1.5 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-full shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all"
          >
            <span>Explore Food Menu</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Items List */}
          <div className="md:col-span-2 space-y-4">
            {/* Kitchen & Station Banner */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Store size={16} className="text-brand-600 shrink-0" />
                <span className="font-bold text-slate-800">Kitchen: {cart.vendor?.kitchenName || 'Verified Jain Kitchen'}</span>
              </div>
              <span className="font-mono font-bold text-brand-700 bg-brand-50 border border-brand-200/60 px-2.5 py-1 rounded-full text-[10px]">
                Delivery: {cart.deliveryStation || 'Station Delivery'}
              </span>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-card">
              {cart.items.map((item) => (
                <div key={item._id} className="p-5 flex items-center justify-between gap-4 text-xs">
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900 text-sm">{item.foodItem?.name || 'Jain Dish'}</h4>
                    <p className="text-slate-500 text-[11px] font-mono mt-0.5">₹{(item.pricePaise / 100).toFixed(2)} per plate</p>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center border border-slate-200 rounded-full bg-slate-50 p-1 space-x-2">
                    <button
                      onClick={() => handleUpdateQuantity(item._id, item.quantity, -1)}
                      className="p-1 text-slate-600 hover:text-brand-600 rounded-full transition"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="font-mono font-bold text-xs w-4 text-center text-slate-900">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item._id, item.quantity, 1)}
                      className="p-1 text-slate-600 hover:text-brand-600 rounded-full transition"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <div className="font-mono font-bold text-sm text-slate-900 min-w-[70px] text-right">
                    ₹{((item.pricePaise * item.quantity) / 100).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Fare Summary & Checkout Button */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-card space-y-5 text-xs h-fit">
            <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">Order Price Summary</h3>

            <div className="space-y-2.5 text-slate-600 font-medium">
              <div className="flex justify-between font-mono">
                <span className="font-sans">Food Items Subtotal:</span>
                <span>₹{(subtotalPaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="font-sans">Station Delivery Charge:</span>
                <span>₹50.00</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="font-sans">Platform & Packaging Fee:</span>
                <span>₹10.00</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="font-sans">Taxes (GST 5%):</span>
                <span>₹{((subtotalPaise * 0.05) / 100).toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between font-bold text-sm text-slate-900">
                <span className="font-sans">Estimated Total:</span>
                <span className="font-mono text-brand-600 text-base">₹{((subtotalPaise + 6000 + (subtotalPaise * 0.05)) / 100).toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-full font-bold text-xs shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center space-x-2"
            >
              <span>Proceed to Seat Delivery Details</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
