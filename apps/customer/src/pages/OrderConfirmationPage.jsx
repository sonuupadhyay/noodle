import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import confetti from 'canvas-confetti';
import { calculateOrderPriceSummary } from '../utils/pricing';
import {
  CheckCircle2,
  Train,
  MapPin,
  Clock,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  Store,
  CreditCard,
  Copy,
  Check,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Phone,
  User,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Trigger celebration confetti on mount
  useEffect(() => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.5 }
      });
    } catch (e) {
      // ignore
    }
  }, []);

  // Fetch fresh order details from backend if not passed or to re-sync
  useEffect(() => {
    const orderId = id || location.state?.order?._id;
    if (!orderId) {
      if (!location.state?.order) {
        setError('No order specified.');
        setLoading(false);
      }
      return;
    }

    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${orderId}`);
        if (res.success && res.data) {
          setOrder(res.data);
        } else if (!order) {
          setError('Order details could not be found.');
        }
      } catch (err) {
        console.warn('Order fetch note:', err.message);
        if (!order) {
          setError(err.message || 'Failed to load order confirmation.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id]);

  const handleCopyOrderNumber = () => {
    if (!order?.orderNumber) return;
    navigator.clipboard.writeText(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <RefreshCw size={36} className="mx-auto text-[#1d4ed8] animate-spin" />
        <h2 className="text-lg font-bold text-slate-800">Loading Order Confirmation...</h2>
        <p className="text-xs text-slate-500">Retrieving confirmed booking details and delivery OTP from the railway dispatch network.</p>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-3xl flex items-center justify-center mx-auto">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Unable to Display Order</h2>
        <p className="text-xs text-slate-500">{error}</p>
        <div className="pt-2 flex justify-center space-x-3">
          <Link
            to="/dashboard?tab=orders"
            className="px-5 py-2.5 bg-[#1d4ed8] text-white text-xs font-bold rounded-full shadow-md hover:bg-[#1e40af] transition"
          >
            View My Orders
          </Link>
          <Link
            to="/explore"
            className="px-5 py-2.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-full hover:bg-slate-200 transition"
          >
            Explore Menu
          </Link>
        </div>
      </div>
    );
  }

  const pricing = order?.pricing || {};
  const items = Array.isArray(order?.items) ? order.items : [];
  const confirmationSummary = calculateOrderPriceSummary(items, order?.coupon, {
    overrideDeliveryFeePaise: pricing.deliveryFeePaise,
    platformFeePaise: pricing.platformFeePaise || 0,
    feeGstPaise: pricing.feeGstPaise ?? pricing.taxPaise ?? 0,
    waivedReason: pricing.platformFeeSnapshot?.waivedReason || ''
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-in fade-in duration-300">
      {/* Top Success Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.08)] text-center space-y-5">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
          <CheckCircle2 size={46} strokeWidth={2.5} />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-full text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck size={13} />
            <span>Payment Confirmed • 100% Satvik Jain Order Placed</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-display text-slate-900 tracking-tight">
            Ahimsa Train Meal Order Booked!
          </h1>
          <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
            Your pure Jain Satvik food has been confirmed and assigned to the certified kitchen. It will be prepared fresh without onion, garlic, or root vegetables and delivered sealed directly to your berth.
          </p>
        </div>

        {/* Order ID & Status Ribbon */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
          <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-full">
            <span className="text-slate-500 font-medium">Order Number:</span>
            <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
            <button
              onClick={handleCopyOrderNumber}
              className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 transition"
              title="Copy Order Number"
            >
              {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
            </button>
          </div>

          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold text-[11px] rounded-full border border-emerald-200">
            Status: {order.orderStatus?.replace(/_/g, ' ') || 'CONFIRMED'}
          </span>

          <span className="px-3 py-1 bg-blue-50 text-blue-800 font-bold text-[11px] rounded-full border border-blue-200">
            Payment: {order.paymentStatus || 'PAID'}
          </span>
        </div>
      </div>

      {/* 4-Digit Passenger Delivery OTP Card */}
      <div className="bg-gradient-to-br from-amber-50 via-white to-orange-50/40 p-6 sm:p-7 rounded-3xl border-2 border-amber-300/80 shadow-md text-center space-y-2.5">
        <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-mono font-bold tracking-wider">
          <ShieldCheck size={14} className="text-amber-700" />
          <span>PASSENGER DELIVERY VERIFICATION OTP</span>
        </div>
        <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
          Share this 4-digit code with our station delivery runner when they reach your train coach to receive your tamper-sealed hot meal:
        </p>
        <div className="text-4xl sm:text-5xl font-mono font-black tracking-widest text-amber-700 py-1">
          {order.deliveryOTP?.devDisplayOtp || '••••'}
        </div>
        <p className="text-[11px] text-slate-400 font-medium">
          Do not share this OTP over phone calls. Only provide it in person upon coach berth delivery.
        </p>
      </div>

      {/* Train & Passenger Journey Details Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.06)] space-y-4">
        <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2 border-b border-slate-100 pb-3">
          <Train size={16} className="text-[#1d4ed8]" />
          <span>Seat & Railway Delivery Location</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-slate-400 block text-[11px]">Train Details</span>
            <span className="font-bold text-slate-900 block">{order.trainNumber}</span>
            <span className="text-[11px] text-slate-500 block truncate">{order.trainName || 'Express / Rajdhani'}</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-slate-400 block text-[11px]">Delivery Station</span>
            <span className="font-mono font-bold text-slate-900 block text-sm">{order.deliveryStationCode}</span>
            <span className="text-[11px] text-slate-500 block truncate">{order.deliveryStationName || order.deliveryStationCode}</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-slate-400 block text-[11px]">Coach & Seat/Berth</span>
            <span className="font-mono font-bold text-[#1d4ed8] block text-sm">
              Coach {order.coach} • Berth {order.seat}
            </span>
            <span className="text-[11px] text-slate-500 block">Delivered directly to seat</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-slate-400 block text-[11px]">Passenger Contact</span>
            <span className="font-bold text-slate-900 block truncate">{order.passengerName}</span>
            <span className="text-[11px] text-slate-500 block font-mono">{order.passengerPhone}</span>
          </div>
        </div>

        {order.deliveryInstructions && (
          <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-200/60 text-xs text-amber-900">
            <span className="font-bold">Delivery Instructions: </span>
            <span>{order.deliveryInstructions}</span>
          </div>
        )}
      </div>

      {/* Ordered Products Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.06)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
            <ShoppingBag size={16} className="text-[#1d4ed8]" />
            <span>Ordered Pure Jain Dishes ({items.length})</span>
          </h3>
          {order.vendor && (
            <span className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Kitchen: {order.vendor.kitchenName || 'Certified Jain Kitchen'}
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {items.map((item, idx) => {
            const food = item.foodItem || {};
            const img = food.imageUrl || '/logo.jpg';
            const itemPrice = item.pricePaise || food.discountPricePaise || food.pricePaise || 0;
            const itemSubtotal = item.subtotalPaise || (itemPrice * item.quantity);

            return (
              <div key={idx} className="p-4 sm:p-5 flex items-center justify-between gap-4 text-xs hover:bg-slate-50/50 transition">
                <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                  <img
                    src={img}
                    alt={item.name || food.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                    onError={(e) => { e.target.src = '/logo.jpg'; }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 text-sm truncate">{item.name || food.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Quantity: <span className="font-bold text-slate-800 font-mono">{item.quantity}x</span> • ₹{(itemPrice / 100).toFixed(2)} each
                    </p>
                    {item.specialInstructions && (
                      <p className="text-[10px] text-amber-700 mt-0.5 italic">
                        Note: {item.specialInstructions}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right font-mono font-bold text-slate-900 text-sm shrink-0">
                  ₹{(itemSubtotal / 100).toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bill & Payment Breakdown */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-[0_10px_35px_-10px_rgba(15,23,42,0.06)] space-y-3.5 text-xs">
        <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center justify-between">
          <span>Order Price Summary</span>
          <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Payment Verified ✓
          </span>
        </h3>

        {/* 5-Row Price Breakdown */}
        <div className="space-y-3 text-slate-600 font-medium">
          <div className="flex justify-between items-center">
            <span className="text-slate-700">MRP</span>
            <span className="font-mono font-bold text-slate-900">{confirmationSummary.formatted.mrp}</span>
          </div>

          <div className="flex justify-between items-center text-emerald-600 font-semibold">
            <span className="flex items-center space-x-1.5">
              <span>Discount</span>
              {confirmationSummary.couponCode && confirmationSummary.couponDiscountPaise > 0 && (
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 uppercase font-bold">
                  {confirmationSummary.couponCode}
                </span>
              )}
            </span>
            <span className="font-mono font-bold">
              {confirmationSummary.totalDiscountPaise > 0 ? confirmationSummary.formatted.discount : '₹0.00'}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-700">Sub Total</span>
            <span className="font-mono font-bold text-slate-900">{confirmationSummary.formatted.subTotal}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-700">Delivery Charges</span>
            <span className="font-mono font-bold text-slate-900">{confirmationSummary.formatted.deliveryCharges}</span>
          </div>

          {(confirmationSummary.platformFeePaise > 0 || confirmationSummary.waivedReason) && (
            <div className="flex justify-between items-center">
              <span className="text-slate-700 flex items-center gap-1.5">
                <span>Platform Fee</span>
                {confirmationSummary.waivedReason && (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 font-bold">
                    WAIVED
                  </span>
                )}
              </span>
              <span className="font-mono font-bold text-slate-900">
                {confirmationSummary.platformFeePaise > 0 ? confirmationSummary.formatted.platformFee : '₹0.00'}
              </span>
            </div>
          )}

          {confirmationSummary.feeGstPaise > 0 && (
            <div className="flex justify-between items-center text-slate-500 text-[11px]">
              <span>GST on Platform Fee</span>
              <span className="font-mono font-semibold text-slate-700">{confirmationSummary.formatted.feeGst}</span>
            </div>
          )}

          <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline font-bold text-sm">
            <span className="text-slate-900">Grand Total Paid:</span>
            <span className="font-mono text-xl text-[#1d4ed8]">
              {confirmationSummary.formatted.grandTotal}
            </span>
          </div>
        </div>
      </div>

      {/* Action Navigation Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <Link
          to={`/orders/${order._id}/track`}
          className="w-full sm:w-auto px-7 py-3.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-bold text-xs rounded-full shadow-md hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center space-x-2"
        >
          <span>Track Live Order & Runner</span>
          <ArrowRight size={14} />
        </Link>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <Link
            to="/dashboard?tab=orders"
            className="flex-1 sm:flex-initial px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-full transition text-center"
          >
            View My Orders
          </Link>

          <Link
            to="/explore"
            className="flex-1 sm:flex-initial px-5 py-3.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-full transition text-center"
          >
            Explore More Food
          </Link>
        </div>
      </div>
    </div>
  );
}
