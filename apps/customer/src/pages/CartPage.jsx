import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight, Store, Tag, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import OrderPriceSummary from '../components/OrderPriceSummary';
import CartRecommendations from '../components/CartRecommendations';

export default function CartPage() {
  const navigate = useNavigate();
  const { cart, itemCount, updateQuantity, removeFromCart, clearCart, applyCoupon, removeCoupon, couponDiscountPaise } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (code) => {
    const c = (code || couponInput).trim();
    if (!c) return;
    setApplying(true);
    await applyCoupon(c);
    setApplying(false);
    setCouponInput('');
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="min-h-[70vh] bg-[#FFFAFA] flex items-center justify-center p-6">
        <div className="bg-white p-12 rounded-3xl border border-[#F1D9DC] shadow-sm text-center max-w-md space-y-4">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center">
            <ShoppingBag size={30} />
          </div>
          <h1 className="font-display font-black text-2xl text-[#24151A]">Your Cart is Empty</h1>
          <p className="text-xs text-[#66565A]">Explore verified Pure Jain & Satvik restaurants nearby and add your favourite dishes.</p>
          <Link
            to="/restaurants"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm transition"
          >
            <span>Explore Restaurants</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFFAFA] min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#24151A]">Your Food Cart ({itemCount})</h1>
            <p className="text-xs text-[#66565A]">Freshly cooked Satvik food delivered to your doorstep</p>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="px-4 py-2 rounded-xl border border-[#F1D9DC] bg-white hover:bg-[#FCE8E8] text-xs font-bold text-[#8F2638]"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {cart.vendor && (
              <div className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center">
                    <Store size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#24151A]">{cart.vendor.kitchenName}</p>
                    <p className="text-xs text-[#66565A] flex items-center gap-1">
                      <ShieldCheck size={12} className="text-[#C94C5A]" />
                      <span>100% Pure Jain & Segregated Cookware</span>
                    </p>
                  </div>
                </div>
                <Link to={`/restaurants/${cart.vendor._id || cart.vendor}`} className="text-xs font-bold text-[#8F2638] hover:underline">
                  Add More Items
                </Link>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-[#F1D9DC] divide-y divide-[#F1D9DC] overflow-hidden">
              {cart.items.map((item) => {
                const foodId = item.foodItemId || item.foodItem?._id;
                const key = item._id || foodId;
                const price = item.pricePaise || item.foodItem?.discountPricePaise || item.foodItem?.pricePaise || 0;
                return (
                  <div key={key} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={item.image || item.foodItem?.images?.[0] || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=300&q=80'}
                        alt={item.name || item.foodItem?.name}
                        className="w-16 h-16 rounded-2xl object-cover border border-[#F1D9DC] shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#24151A] truncate">{item.name || item.foodItem?.name}</h3>
                        <p className="text-xs font-semibold text-[#8F2638]">₹{(price / 100).toFixed(0)} each</p>
                        {item.customizations?.length > 0 && (
                          <p className="text-[11px] text-[#66565A] truncate">
                            {item.customizations.map((c) => c.optionName).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="flex items-center rounded-xl border border-[#EBD0D4] bg-[#FFFAFA]">
                        <button type="button" onClick={() => updateQuantity(key, item.quantity - 1)} className="p-2 text-[#8F2638]">
                          <Minus size={14} />
                        </button>
                        <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                        <button type="button" onClick={() => updateQuantity(key, item.quantity + 1)} className="p-2 text-[#8F2638]">
                          <Plus size={14} />
                        </button>
                      </div>
                      <span className="font-bold text-sm text-[#24151A] w-16 text-right">
                        ₹{((price * item.quantity) / 100).toFixed(0)}
                      </span>
                      <button type="button" onClick={() => removeFromCart(key)} className="p-2 text-[#94858A] hover:text-[#C94C5A]">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <CartRecommendations />
          </div>

          <div className="space-y-5">
            <div className="bg-white p-5 rounded-3xl border border-[#F1D9DC] space-y-3">
              <p className="text-xs font-bold text-[#24151A] flex items-center gap-1.5">
                <Tag size={14} className="text-[#C94C5A]" />
                <span>Promo & Coupon</span>
              </p>
              {cart.appliedCoupon ? (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-mono font-bold text-emerald-900">{cart.appliedCoupon.code}</p>
                    <p className="text-emerald-700">Saved ₹{(couponDiscountPaise / 100).toFixed(0)}</p>
                  </div>
                  <button type="button" onClick={removeCoupon} className="font-bold text-[#C94C5A]">Remove</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter code (e.g. JAIN10)"
                      className="flex-1 px-3 py-2 rounded-xl border border-[#EBD0D4] text-xs font-mono uppercase"
                    />
                    <button
                      type="button"
                      disabled={applying}
                      onClick={() => handleApplyCoupon()}
                      className="px-4 py-2 rounded-xl bg-[#C94C5A] text-white text-xs font-bold"
                    >
                      Apply
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['JAIN10', 'SATVIK50', 'NOODLEFIRST'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleApplyCoupon(c)}
                        className="px-2.5 py-1 rounded-lg bg-[#FFF3F3] border border-[#F1D9DC] text-[10px] font-mono font-bold text-[#8F2638]"
                      >
                        +{c}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <OrderPriceSummary items={cart.items} appliedCoupon={cart.appliedCoupon} title="BILL DETAILS">
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={16} />
              </button>
            </OrderPriceSummary>

            <div className="p-4 rounded-2xl bg-white border border-[#F1D9DC] text-xs text-[#66565A] space-y-1.5">
              <p className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <CheckCircle2 size={14} /> 100% Satvik Pure Veg • Sealed Packaging
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
