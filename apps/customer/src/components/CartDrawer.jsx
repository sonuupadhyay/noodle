import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  Store,
  Tag,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Train,
  Star
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import CartRecommendations from './CartRecommendations';
import FullScreenReviewModal from './FullScreenReviewModal';

export default function CartDrawer() {
  const navigate = useNavigate();
  const [reviewModalItem, setReviewModalItem] = useState(null);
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 flex flex-col animate-in fade-in duration-200">
      {/* Full-Screen Top Header Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          {/* Back to food menu / Continue shopping */}
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition hover:-translate-x-0.5 active:scale-95 shadow-2xs"
          >
            <ArrowLeft size={14} className="text-[#1d4ed8]" />
            <span>Continue Shopping</span>
          </button>

          {/* Center Brand Title */}
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#1d4ed8]/10 text-[#1d4ed8] flex items-center justify-center">
              <ShoppingBag size={16} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="font-black text-slate-900 text-sm tracking-tight">Your Train Food Cart</h2>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                  100% Satvik Ahimsa
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {itemCount} {itemCount === 1 ? 'dish' : 'dishes'} • Seat delivery on Indian Railways
              </p>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center space-x-2">
            {cart.items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-full px-3 py-1.5 transition"
              >
                Clear Cart
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              title="Close Full Screen Cart"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Full-Screen Content */}
      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {cart.items.length === 0 ? (
          <div className="bg-white p-12 sm:p-16 text-center rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] space-y-4 max-w-lg mx-auto my-12">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
              <ShoppingBag size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Your cart is currently empty</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              You haven't added any train meals yet. Explore authentic Jain thalis, poha, parathas, and sweets prepared without onion, garlic, or root vegetables.
            </p>
            <button
              type="button"
              onClick={closeDrawer}
              className="inline-flex items-center space-x-2 px-6 py-3 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-xs rounded-full shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <span>Explore Food Menu</span>
              <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column (2/3 width) - Items List */}
            <div className="lg:col-span-2 space-y-5">
              {/* Kitchen & Station Info Banner */}
              {cart.vendor && (
                <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <Store size={16} />
                    </div>
                    <div>
                      <span className="font-bold text-emerald-950 block text-sm">
                        {cart.vendor.kitchenName || 'Verified Jain Kitchen'}
                      </span>
                      <span className="text-[11px] text-emerald-700 flex items-center space-x-1">
                        <ShieldCheck size={12} />
                        <span>100% Satvik Ahimsa Verified • Strict Segregated Cooking</span>
                      </span>
                    </div>
                  </div>

                  {cart.deliveryStation && (
                    <span className="font-mono font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300/60 px-3 py-1 rounded-full text-xs flex items-center gap-1">
                      <Train size={12} />
                      <span>Station: {cart.deliveryStation}</span>
                    </span>
                  )}
                </div>
              )}

              {/* Food Items Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] divide-y divide-slate-100 overflow-hidden">
                {cart.items.map((item) => {
                  const food = item.foodItem || {};
                  const img = food.imageUrl || '/logo.jpg';
                  const hasDiscount = item.mrpPaise > item.pricePaise;

                  return (
                    <div
                      key={item._id || item.foodItemId}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:bg-slate-50/50"
                    >
                      <div className="flex items-center space-x-4 flex-1 min-w-0">
                        <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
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
                          <h4 className="font-bold text-slate-900 text-sm truncate" title={food.name}>
                            {food.name || 'Jain Meal'}
                          </h4>
                          <div className="flex items-baseline space-x-2 font-mono">
                            <span className="font-bold text-slate-900 text-xs">
                              ₹{(item.pricePaise / 100).toFixed(2)}
                            </span>
                            {hasDiscount && (
                              <span className="text-[11px] text-slate-400 line-through">
                                ₹{(item.mrpPaise / 100).toFixed(2)}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 font-sans">per plate</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="text-[11px] text-slate-600 font-medium">
                              Delivery: ₹{item.deliveryCharge !== undefined ? Number(item.deliveryCharge).toFixed(2) : ((item.deliveryChargePaise || 0) / 100).toFixed(2)} / dish
                            </span>
                            <button
                              type="button"
                              onClick={() => setReviewModalItem(item.foodItem || { _id: item.foodItemId, name: item.name })}
                              className="inline-flex items-center space-x-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200 transition"
                              title="Rate this dish and view verified customer reviews"
                            >
                              <Star size={10} className="fill-amber-400 text-amber-500" />
                              <span>Rate & Reviews</span>
                            </button>
                          </div>
                          {item.specialInstructions && (
                            <p className="text-[11px] text-slate-500 italic">
                              Note: "{item.specialInstructions}"
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Stepper & Total */}
                      <div className="flex items-center justify-between sm:justify-end sm:space-x-5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 p-1 space-x-2 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.foodItemId || item._id, -1)}
                            className="p-1 text-slate-600 hover:text-slate-900 transition rounded-lg hover:bg-white"
                            title="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="font-mono font-bold text-xs w-5 text-center text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.foodItemId || item._id, 1)}
                            className="p-1 text-slate-600 hover:text-slate-900 transition rounded-lg hover:bg-white"
                            title="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <div className="font-mono font-bold text-sm text-slate-900 min-w-[80px] text-right">
                          ₹{((item.pricePaise * item.quantity) / 100).toFixed(2)}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.foodItemId || item._id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Remove dish"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ahimsa Assurance Note */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-start space-x-3 text-xs text-slate-600">
                <ShieldCheck size={18} className="text-[#1d4ed8] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Tamper-Evident Packaging & Delivery Assurance
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Your meals are sealed with an intact Ahimsa seal at the certified kitchen. Only you receive the 4-digit verification OTP to share with the delivery runner at your train coach berth.
                  </p>
                </div>
              </div>

              {/* Dynamic Food Recommendations Section */}
              <CartRecommendations onOpenReviews={(food) => setReviewModalItem(food)} />
            </div>

            {/* Right Column (1/3 width) - Pricing & Checkout */}
            <div className="space-y-5">
              {/* Coupon Card */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <Tag size={14} className="text-[#1d4ed8]" />
                    <span>Promo & Coupon Discount</span>
                  </span>
                  {cart.appliedCoupon && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Applied ✓
                    </span>
                  )}
                </div>

                {cart.appliedCoupon ? (
                  <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-emerald-950 block">{cart.appliedCoupon.code}</span>
                      <span className="text-[11px] text-emerald-700 font-medium">
                        Saved ₹{(couponDiscountPaise / 100).toFixed(2)} on food total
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
                  <div className="space-y-2">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon (e.g. JAIN10)"
                        className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:border-[#1d4ed8] focus:bg-white"
                      />
                      <button
                        type="button"
                        disabled={applyingCoupon || !couponInput.trim()}
                        onClick={() => handleApplyCoupon()}
                        className="px-4 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
                      >
                        Apply
                      </button>
                    </div>

                    {/* Suggestion Pills */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {['JAIN10', 'SATVIK50', 'FIRSTTRAIN'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => handleApplyCoupon(code)}
                          className="px-2.5 py-1 text-[10px] font-mono font-bold bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 transition"
                        >
                          +{code}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Order Price Summary Card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] space-y-4 text-xs">
                <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">
                  Order Price Summary
                </h3>

                <div className="space-y-2.5 text-slate-600 font-medium">
                  <div className="flex justify-between">
                    <span>Food Items Subtotal ({itemCount} {itemCount === 1 ? 'dish' : 'dishes'}):</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹{(subtotalPaise / 100).toFixed(2)}
                    </span>
                  </div>

                  {savingsPaise > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold text-[11px]">
                      <span>Total MRP Savings:</span>
                      <span className="font-mono">- ₹{(savingsPaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  {couponDiscountPaise > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold text-[11px]">
                      <span>Coupon Discount ({cart.appliedCoupon?.code}):</span>
                      <span className="font-mono">- ₹{(couponDiscountPaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Delivery Charges:</span>
                    <span className="font-mono">₹{(deliveryFeePaise / 100).toFixed(2)}</span>
                  </div>

                  {platformFeePaise > 0 && (
                    <div className="flex justify-between">
                      <span>Platform & Packaging Fee:</span>
                      <span className="font-mono">₹{(platformFeePaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  {taxPaise > 0 && (
                    <div className="flex justify-between">
                      <span>Applicable Taxes (GST 5%):</span>
                      <span className="font-mono">₹{(taxPaise / 100).toFixed(2)}</span>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline font-bold">
                    <span className="text-slate-900 text-sm">Grand Total Payable:</span>
                    <span className="font-mono text-lg text-[#1d4ed8]">
                      ₹{(grandTotalPaise / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoToCheckout}
                  className="w-full py-3.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-full font-bold text-xs shadow-md hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center space-x-2"
                >
                  <span>Proceed to Train Seat Checkout</span>
                  <ArrowRight size={15} />
                </button>

                <button
                  type="button"
                  onClick={closeDrawer}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full font-bold text-xs transition"
                >
                  Continue Shopping
                </button>
              </div>

              {/* Trust Badges */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 text-[11px] text-slate-500 space-y-2">
                <div className="flex items-center space-x-2 text-emerald-700 font-semibold">
                  <CheckCircle2 size={14} />
                  <span>100% Satvik Pure Veg • Zero Root Veg</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-600">
                  <CheckCircle2 size={14} className="text-[#1d4ed8]" />
                  <span>Delivered to Coach & Berth at Train Halt</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Full-Screen Product Reviews & Rating Modal (100vw, 100vh) */}
      {reviewModalItem && (
        <FullScreenReviewModal
          foodItem={reviewModalItem}
          onClose={() => setReviewModalItem(null)}
        />
      )}
    </div>
  );
}
