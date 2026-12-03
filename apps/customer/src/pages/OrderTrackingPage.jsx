import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { subscribeToOrder } from '../services/socket';
import { calculateOrderPriceSummary } from '../utils/pricing';
import {
  Train,
  CheckCircle2,
  Clock,
  Store,
  Bike,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Phone,
  Radio,
  Sparkles,
  MapPin,
  ArrowRight
} from 'lucide-react';

export default function OrderTrackingPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [lastUpdateNotice, setLastUpdateNotice] = useState('');
  const [secondsAgo, setSecondsAgo] = useState(0);

  const fetchOrder = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get(`/orders/${id}`);
      if (res.success && res.data) {
        setOrder(res.data);
        setSecondsAgo(0);
      }
    } catch (err) {
      console.error('[OrderTracking] Error loading order:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Initial fetch and real-time Socket.IO subscription
  useEffect(() => {
    fetchOrder(false);

    // Subscribe to live WebSocket events from Vendor and Delivery Partner
    const unsubscribe = subscribeToOrder(id, (data) => {
      console.log('⚡ [OrderTracking] Real-time event received:', data);
      setIsLiveConnected(true);
      setSecondsAgo(0);

      const newStatus = data.orderStatus || data.order?.orderStatus;
      if (newStatus) {
        setLastUpdateNotice(`Updated: ${newStatus.replace(/_/g, ' ')}`);
        setTimeout(() => setLastUpdateNotice(''), 5000);
      }

      if (data.order) {
        setOrder((prev) => ({
          ...(prev || {}),
          ...data.order,
          orderStatus: newStatus || prev?.orderStatus
        }));
      } else if (newStatus) {
        setOrder((prev) => (prev ? { ...prev, orderStatus: newStatus } : prev));
      }

      // Re-fetch in background to synchronize fully populated partner/vendor relations
      fetchOrder(true);
    });

    setIsLiveConnected(true);

    // Backup polling every 8s in case socket drops
    const pollInterval = setInterval(() => {
      fetchOrder(true);
    }, 8000);

    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(pollInterval);
    };
  }, [id]);

  // Second ticker for live freshness indicator
  useEffect(() => {
    const ticker = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  if (loading || !order) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <RefreshCw size={36} className="text-[#C94C5A] animate-spin" />
        <p className="text-sm font-bold text-[#24151A]">Connecting to Real-Time Dispatch Stream...</p>
        <p className="text-xs text-slate-400">Loading live train order, kitchen status & runner tracking</p>
      </div>
    );
  }

  const steps = [
    { key: 'PAYMENT_CONFIRMED', label: 'Payment Confirmed', desc: 'Order received & dispatched to kitchen' },
    { key: 'VENDOR_ACCEPTED', label: 'Kitchen Accepted', desc: 'Jain chef accepted order' },
    { key: 'PREPARING', label: 'Cooking Fresh', desc: 'Pure Satvik cooking in dedicated Jain kitchen' },
    { key: 'PACKED', label: 'Food Packed', desc: 'Tamper-sealed with Ahimsa tape' },
    { key: 'PICKED_UP', label: 'Picked Up by Partner', desc: 'Runner in transit to platform' },
    { key: 'ARRIVED_AT_STATION', label: 'Reached Station Platform', desc: 'Runner waiting at coach platform' },
    { key: 'DELIVERED', label: 'Delivered at Seat', desc: 'Verified with passenger OTP' }
  ];

  const getStepIndex = (status) => {
    switch (status) {
      case 'ORDER_PLACED':
      case 'PAYMENT_PENDING':
      case 'PAYMENT_CONFIRMED':
        return 0;
      case 'VENDOR_ACCEPTED':
        return 1;
      case 'PREPARING':
        return 2;
      case 'PACKED':
      case 'READY_FOR_PICKUP':
        return 3;
      case 'PICKED_UP':
      case 'IN_TRANSIT':
        return 4;
      case 'ARRIVED_AT_STATION':
        return 5;
      case 'DELIVERED':
        return 6;
      default:
        return 0;
    }
  };

  const currentStepIdx = getStepIndex(order.orderStatus);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6 animate-in fade-in duration-200">
      {/* Live Stream Status Pill Banner */}
      <div className="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl px-4 py-2.5 shadow-2xs">
        <div className="flex items-center space-x-2 text-xs">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
          </span>
          <span className="font-bold text-slate-800 tracking-tight">LIVE REAL-TIME ORDER TRACKING</span>
          <span className="text-[11px] text-slate-400 font-medium">
            • {secondsAgo <= 1 ? 'Just now' : `${secondsAgo}s ago`}
          </span>
        </div>

        {lastUpdateNotice && (
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full animate-bounce">
            ⚡ {lastUpdateNotice}
          </span>
        )}

        <button
          onClick={() => fetchOrder(false)}
          className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
          title="Refresh Order"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Top Header Card */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold rounded-full border border-emerald-200/60 uppercase">
            {order.orderStatus.replace(/_/g, ' ')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black font-display text-slate-900 mt-2.5 tracking-tight">
            Order #{order.orderNumber}
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Train: <span className="font-mono font-bold text-brand-600">{order.trainNumber} - {order.trainName}</span>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold text-slate-400">Coach & Seat Location</p>
          <p className="text-base font-mono font-black text-slate-900 mt-0.5">Coach {order.coach} • Berth {order.seat}</p>
          <p className="text-[11px] font-mono text-slate-500 mt-0.5">Delivery Station: <span className="font-bold text-slate-700">{order.deliveryStationCode}</span></p>
        </div>
      </div>

      {/* 4-Digit Delivery OTP Card (Crucial for passenger) */}
      <div className="bg-gradient-to-br from-[#FCE8E8]/70 via-white to-[#FFF3F3] p-7 rounded-3xl border-2 border-[#E8A0A8] shadow-card text-center space-y-2.5">
        <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 bg-[#FCE8E8] text-[#8F2638] rounded-full text-xs font-mono font-bold tracking-wider">
          <ShieldCheck size={14} />
          <span>PASSENGER DELIVERY OTP</span>
        </div>
        <p className="text-xs text-[#66565A] font-medium max-w-md mx-auto">
          Share this 4-digit code with our station delivery partner when they reach your train coach:
        </p>
        <div className="text-3xl sm:text-4xl font-mono font-black tracking-widest text-[#8F2638] py-1">
          {order.deliveryOTP?.devDisplayOtp || '••••'}
        </div>
        <p className="text-[11px] text-slate-400 font-medium">
          Status: {order.orderStatus === 'DELIVERED' ? '✅ Verified & Delivered' : 'Waiting for platform arrival'}
        </p>
      </div>

      {/* Live Order Timeline Stepper */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-card space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider">Live Delivery Progress</h3>
          <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Real-Time Socket Stream Connected
          </span>
        </div>

        <div className="space-y-4 text-xs">
          {steps.map((st, index) => {
            const isCompleted = index <= currentStepIdx;
            const isCurrent = index === currentStepIdx;
            return (
              <div key={st.key} className="flex items-start space-x-3.5 transition-all duration-300">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-bold font-mono text-xs shrink-0 transition-all duration-300 ${
                    isCompleted
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-400 border border-slate-200'
                  } ${isCurrent ? 'ring-4 ring-emerald-100 scale-105' : ''}`}
                >
                  {isCompleted ? '✓' : index + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <p className={`font-bold ${isCurrent ? 'text-brand-600 text-sm' : isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                      {st.label}
                    </p>
                    {isCurrent && (
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                      </span>
                    )}
                  </div>
                  {isCurrent && (
                    <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                      In Progress right now... • {st.desc}
                    </p>
                  )}
                  {!isCurrent && isCompleted && (
                    <p className="text-[10px] text-slate-400 mt-0.5">{st.desc}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-Time Indian Railways Live Train Running Status */}
      <div className="bg-gradient-to-r from-[#FFF3F3] via-white to-[#FCEBEC]/60 p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-[#C94C5A] text-white flex items-center justify-center shadow-xs">
              <Train size={16} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-[#8F2638] uppercase tracking-wider block font-mono">
                LIVE TRAIN GPS & RUNNING STATUS
              </span>
              <h4 className="font-bold text-xs sm:text-sm text-[#24151A]">
                Train {order.trainNumber} - {order.trainName}
              </h4>
            </div>
          </div>

          <Link
            to={`/railway?tab=tracking&trainNumber=${order.trainNumber}`}
            className="text-xs font-bold text-[#8F2638] hover:underline flex items-center space-x-1"
          >
            <span>Live Timetable</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
          <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs">
            <span className="text-slate-400 block font-semibold text-[10px]">Delivery Station</span>
            <span className="font-bold text-slate-800 text-sm font-mono">{order.deliveryStationCode}</span>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs">
            <span className="text-slate-400 block font-semibold text-[10px]">Reported Delay</span>
            <span className={`font-bold text-sm font-mono ${
              (order.currentDelayMinutes || 0) > 15 ? 'text-amber-600' : 'text-emerald-600'
            }`}>
              {order.currentDelayMinutes ? `${order.currentDelayMinutes} mins delay` : 'On Time'}
            </span>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs col-span-2 sm:col-span-1">
            <span className="text-slate-400 block font-semibold text-[10px]">Expected Platform Arrival</span>
            <span className="font-bold text-slate-800 text-sm font-mono">
              {order.expectedArrival || 'Scheduled Halt'}
            </span>
          </div>
        </div>
      </div>

      {/* Kitchen & Delivery Partner Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {order.vendor && (
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-2 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1">
              <Store size={12} />
              <span>Assigned Certified Kitchen</span>
            </span>
            <p className="font-bold text-slate-900 text-sm">{order.vendor.kitchenName || 'Verified Jain Kitchen'}</p>
            <p className="text-[11px] text-slate-500">{order.vendor.address?.city || 'Station Hub'}</p>
            <span className="inline-block px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200">
              100% Satvik Ahimsa Verified
            </span>
          </div>
        )}

        {order.deliveryPartner && (
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-2 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1">
              <Bike size={12} />
              <span>Station Delivery Partner</span>
            </span>
            <p className="font-bold text-slate-900 text-sm">{order.deliveryPartner.fullName || 'Platform Runner'}</p>
            <p className="text-[11px] text-slate-500 font-mono">Vehicle: {order.deliveryPartner.vehicle?.type || 'Two Wheeler'} • {order.deliveryPartner.vehicle?.model || 'Runner'}</p>
            <span className="inline-block px-2 py-0.5 bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold rounded-full border border-[#F1D9DC]">
              Platform Delivery Runner Assigned
            </span>
          </div>
        )}
      </div>

      {/* Food Items & Order Price Summary in Package */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-card text-xs space-y-4">
        <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">Pure Jain Meals in Package</h3>
        <div className="divide-y divide-slate-100">
          {order.items?.map((item, idx) => (
            <div key={idx} className="py-2.5 flex justify-between items-center">
              <div>
                <p className="font-bold text-slate-800">{item.name} × {item.quantity}</p>
                <p className="text-[10px] text-slate-400">Pure Satvik • Verified Kitchen</p>
              </div>
              <span className="font-mono font-bold text-slate-900">₹{(item.subtotalPaise / 100).toFixed(2)}</span>
            </div>
          ))}
        </div>

        {/* 5-Row Order Price Summary */}
        {(() => {
          const trackSummary = calculateOrderPriceSummary(order.items || [], order.coupon, {
            overrideDeliveryFeePaise: order.pricing?.deliveryFeePaise,
            platformFeePaise: order.pricing?.platformFeePaise || 0,
            feeGstPaise: order.pricing?.feeGstPaise ?? order.pricing?.taxPaise ?? 0,
            waivedReason: order.pricing?.platformFeeSnapshot?.waivedReason || ''
          });
          return (
            <div className="border-t border-slate-100 pt-3 space-y-2.5 text-slate-600 font-medium">
              <div className="flex justify-between items-center">
                <span className="text-slate-700">MRP</span>
                <span className="font-mono font-bold text-slate-900">{trackSummary.formatted.mrp}</span>
              </div>
              <div className="flex justify-between items-center text-emerald-600 font-semibold">
                <span>Discount</span>
                <span className="font-mono font-bold">{trackSummary.totalDiscountPaise > 0 ? trackSummary.formatted.discount : '₹0.00'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-700">Sub Total</span>
                <span className="font-mono font-bold text-slate-900">{trackSummary.formatted.subTotal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-700">Delivery Charges</span>
                <span className="font-mono font-bold text-slate-900">{trackSummary.formatted.deliveryCharges}</span>
              </div>
              {(trackSummary.platformFeePaise > 0 || trackSummary.waivedReason) && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-700">Platform Fee</span>
                  <span className="font-mono font-bold text-slate-900">{trackSummary.formatted.platformFee}</span>
                </div>
              )}
              {trackSummary.feeGstPaise > 0 && (
                <div className="flex justify-between items-center text-slate-500 text-[11px]">
                  <span>GST on Platform Fee</span>
                  <span className="font-mono font-semibold">{trackSummary.formatted.feeGst}</span>
                </div>
              )}
              <div className="border-t border-[#F1D9DC] pt-3 flex justify-between font-bold text-sm text-[#24151A]">
                <span className="font-sans">Grand Total Paid:</span>
                <span className="font-mono text-base text-[#8F2638]">{trackSummary.formatted.grandTotal}</span>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

