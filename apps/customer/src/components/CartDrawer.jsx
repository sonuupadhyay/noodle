import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Store,
  Tag,
  ShieldCheck,
  MapPin,
  Train,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    cart,
    isDrawerOpen,
    closeDrawer,
    itemCount,
    subtotalPaise,
    mrpTotalPaise,
    savingsPaise,
    couponDiscountPaise,
    deliveryFeePaise,
    platformFeePaise,
    taxPaise,
    grandTotalPaise,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  if (!isDrawerOpen) return null;

  const handleApplyCoupon = async (codeToApply) => {
    const code = codeToApply || couponInput;
    if (!code) return;
    setApplyingCoupon(true);
    await applyCoupon(code);
    setApplyingCoupon(false);
    setCouponInput('');
  };

  const handleGoToCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  const handleGoToCart = () => {
    closeDrawer();
    navigate('/cart');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between transform transition-transform duration-300 ease-in-out border-l border-slate-200">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#1d4ed8]/10 text-[#1d4ed8] flex items-center justify-center">
                <ShoppingBag size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Your Train Cart</h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'} for your journey
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {cart.items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[11px] font-semibold text-slate-400 hover:text-red-600 transition px-2 py-1"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={closeDrawer}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
                title="Close Drawer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {cart.items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <ShoppingBag size={28} />
                </div>
                <h4 className="font-bold text-slate-800 text-sm">Your cart is currently empty</h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Add pure Satvik meals, Jain thalis, and snacks delivered hot directly to your train coach berth.
                </p>
                <button
                  onClick={() => {
                    closeDrawer();
                    navigate('/explore');
                  }}
                  className="mt-3 px-5 py-2.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold rounded-full shadow-xs transition"
                >
                  Explore Food Menu
                </button>
              </div>
            ) : (
              <>
                {/* Kitchen Info Banner */}
                {cart.vendor && (
                  <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <Store size={15} className="text-emerald-700 shrink-0" />
                      <div>
                        <span className="font-bold text-emerald-950 block">
                          {cart.vendor.kitchenName || 'Verified Jain Kitchen'}
                        </span>
                        <span className="text-[10px] text-emerald-700 flex items-center space-x-1">
                          <ShieldCheck size={11} />
                          <span>100% Satvik Ahimsa Verified</span>
                        </span>
                      </div>
                    </div>
                    {cart.deliveryStation && (
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded text-[10px]">
                        {cart.deliveryStation}
                      </span>
                    )}
                  </div>
                )}

                {/* Items List */}
                <div className="space-y-3">
                  {cart.items.map((item) => {
                    const food = item.foodItem || {};
                    const img = food.imageUrl || '/logo.jpg';
                    const hasDiscount = item.mrpPaise > item.pricePaise;

                    return (
                      <div
                        key={item._id || item.foodItemId}
                        className="p-3.5 bg-slate-50/70 rounded-2xl border border-slate-200/70 flex items-center gap-3 transition hover:border-slate-300"
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                          <img
                            src={img}
                            alt={food.name || 'Jain Dish'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.src = '/logo.jpg';
                            }}
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex justify-between items-start gap-1">
                            <h4 className="font-bold text-slate-900 text-xs truncate" title={food.name}>
                              {food.name || 'Jain Meal'}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.foodItemId || item._id)}
                              className="text-slate-400 hover:text-red-600 transition p-0.5"
                              title="Remove item"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          <div className="flex items-baseline space-x-1.5 font-mono">
                            <span className="font-bold text-slate-900 text-xs">
                              ₹{(item.pricePaise / 100).toFixed(2)}
                            </span>
                            {hasDiscount && (
                              <span className="text-[10px] text-slate-400 line-through">
                                ₹{(item.mrpPaise / 100).toFixed(2)}
                              </span>
                            )}
                          </div>

                          {/* Stepper & Item Total */}
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center border border-slate-200 rounded-lg bg-white px-1 py-0.5 space-x-1.5 shadow-2xs">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.foodItemId || item._id, -1)}
                                className="p-0.5 text-slate-500 hover:text-slate-900 transition rounded"
                              >
                                <Minus size={11} />
                              </button>
                              <span className="font-mono font-bold text-xs w-4 text-center text-slate-900">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.foodItemId || item._id, 1)}
                                className="p-0.5 text-slate-500 hover:text-slate-900 transition rounded"
                              >
                                <Plus size={11} />
                              </button>
                            </div>

                            <span className="font-mono font-bold text-xs text-slate-900">
                              ₹{((item.pricePaise * item.quantity) / 100).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Coupon Section */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Tag size={13} className="text-[#1d4ed8]" />
                      <span>Have a Coupon Code?</span>
                    </span>
                    {cart.appliedCoupon && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        Applied ✓
                      </span>
                    )}
                  </div>

                  {cart.appliedCoupon ? (
                    <div className="flex items-center justify-between p-2 bg-emerald-50 rounded-xl border border-emerald-200 text-xs">
                      <div>
                        <span className="font-mono font-bold text-emerald-900">{cart.appliedCoupon.code}</span>
                        <span className="text-[10px] text-emerald-700 block">
                          Saved ₹{(couponDiscountPaise / 100).toFixed(2)} on this order
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-xs font-bold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter coupon (e.g. JAIN10)"
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:border-[#1d4ed8]"
                      />
                      <button
                        type="button"
                        disabled={applyingCoupon || !couponInput.trim()}
                        onClick={() => handleApplyCoupon()}
                        className="px-3.5 py-1.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
                      >
                        Apply
                      </button>
                    </div>
                  )}

                  {/* Suggestion Pills */}
                  {!cart.appliedCoupon && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {['JAIN10', 'SATVIK50', 'FIRSTTRAIN'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => handleApplyCoupon(code)}
                          className="px-2 py-0.5 text-[10px] font-mono font-bold bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 transition"
                        >
                          +{code}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bill Breakdown */}
                <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Food Items Subtotal</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹{(subtotalPaise / 100).toFixed(2)}
                    </span>
                  </div>

                  {savingsPaise > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold text-[11px]">
                      <span>Discount / MRP Savings</span>
                      <span className="font-mono">- ₹{(savingsPaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  {couponDiscountPaise > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold text-[11px]">
                      <span>Coupon Discount ({cart.appliedCoupon?.code})</span>
                      <span className="font-mono">- ₹{(couponDiscountPaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>Station Delivery Charge</span>
                    <span className="font-mono">₹{(deliveryFeePaise / 100).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>Platform & Packaging Fee</span>
                    <span className="font-mono">₹{(platformFeePaise / 100).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>GST (5%)</span>
                    <span className="font-mono">₹{(taxPaise / 100).toFixed(2)}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline font-bold">
                    <span className="text-slate-900 text-sm">Grand Total Payable</span>
                    <span className="font-mono text-base text-[#1d4ed8]">
                      ₹{(grandTotalPaise / 100).toFixed(2)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Sticky Bottom Actions */}
          {cart.items.length > 0 && (
            <div className="p-5 border-t border-slate-100 bg-white space-y-2.5">
              <button
                type="button"
                onClick={handleGoToCheckout}
                className="w-full py-3 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-xs rounded-2xl shadow-md hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center space-x-2"
              >
                <span>Proceed to Train Seat Checkout</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={handleGoToCart}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                View Full Cart Details
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
