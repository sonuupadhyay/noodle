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
        <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const subtotalPaise = calculateSubtotal();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex justify-between items-center border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-maroon">Your Train Food Cart</h1>
          <p className="text-xs text-gray-500">Fresh pure Jain Satvik food prepared for your coach berth</p>
        </div>
        <Link to="/explore" className="text-xs font-bold text-maroon hover:underline">
          + Add More Items
        </Link>
      </div>

      {!cart?.items || cart.items.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-200">
          <ShoppingBag size={40} className="mx-auto text-gray-300 mb-2" />
          <h3 className="text-sm font-bold text-gray-700">Your cart is currently empty</h3>
          <p className="text-xs text-gray-500 mt-1">Explore delicious Jain thalis, poha and satvik snacks for your journey.</p>
          <Link
            to="/explore"
            className="mt-4 inline-block px-5 py-2.5 bg-maroon text-white font-bold text-xs rounded-xl shadow"
          >
            Explore Food Menu
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Items List */}
          <div className="md:col-span-2 space-y-4">
            {/* Kitchen & Station Banner */}
            <div className="p-3 bg-cream rounded-xl border border-saffron/30 text-xs flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Store size={16} className="text-maroon shrink-0" />
                <span className="font-bold text-gray-800">Kitchen: {cart.vendor?.kitchenName || 'Verified Jain Kitchen'}</span>
              </div>
              <span className="font-semibold text-maroon">Delivery: {cart.deliveryStation || 'Station Delivery'}</span>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden shadow-sm">
              {cart.items.map((item) => (
                <div key={item._id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 text-sm">{item.foodItem?.name || 'Jain Dish'}</h4>
                    <p className="text-gray-500 text-[11px]">₹{(item.pricePaise / 100).toFixed(2)} per plate</p>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center border border-gray-200 rounded-xl bg-gray-50 p-1 space-x-2">
                    <button
                      onClick={() => handleUpdateQuantity(item._id, item.quantity, -1)}
                      className="p-1 text-gray-600 hover:text-maroon rounded"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="font-bold text-xs w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item._id, item.quantity, 1)}
                      className="p-1 text-gray-600 hover:text-maroon rounded"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <div className="font-bold text-sm text-gray-900 min-w-[70px] text-right">
                    ₹{((item.pricePaise * item.quantity) / 100).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Fare Summary & Checkout Button */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4 text-xs h-fit">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Order Price Summary</h3>

            <div className="space-y-2 text-gray-600">
              <div className="flex justify-between">
                <span>Food Items Subtotal:</span>
                <span>₹{(subtotalPaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Station Delivery Charge:</span>
                <span>₹50.00</span>
              </div>
              <div className="flex justify-between">
                <span>Platform & Packaging Fee:</span>
                <span>₹10.00</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes (GST 5%):</span>
                <span>₹{((subtotalPaise * 0.05) / 100).toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold text-sm text-maroon">
                <span>Estimated Total:</span>
                <span>₹{((subtotalPaise + 6000 + (subtotalPaise * 0.05)) / 100).toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-xs shadow flex items-center justify-center space-x-2 transition"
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

