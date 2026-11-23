import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import {
  Train,
  CheckCircle2,
  Clock,
  Store,
  Bike,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Phone
} from 'lucide-react';

export default function OrderTrackingPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchOrder = async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      if (res.success) {
        setOrder(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 10000); // 10s live poll
    return () => clearInterval(interval);
  }, [id]);

  if (loading || !order) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const steps = [
    { key: 'PAYMENT_CONFIRMED', label: 'Payment Confirmed' },
    { key: 'VENDOR_ACCEPTED', label: 'Kitchen Accepted' },
    { key: 'PREPARING', label: 'Cooking Fresh' },
    { key: 'PACKED', label: 'Food Packed' },
    { key: 'PICKED_UP', label: 'Picked Up by Partner' },
    { key: 'ARRIVED_AT_STATION', label: 'Reached Station' },
    { key: 'DELIVERED', label: 'Delivered at Seat' }
  ];

  const getStepIndex = (status) => {
    const idx = steps.findIndex(s => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const currentStepIdx = getStepIndex(order.orderStatus);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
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
      <div className="bg-gradient-to-br from-brand-50/50 via-white to-cyan-50/40 p-7 rounded-3xl border-2 border-brand-200/80 shadow-card text-center space-y-2.5">
        <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 bg-brand-100 text-brand-800 rounded-full text-xs font-mono font-bold tracking-wider">
          <ShieldCheck size={14} />
          <span>PASSENGER DELIVERY OTP</span>
        </div>
        <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
          Share this 4-digit code with our station delivery partner when they reach your train coach:
        </p>
        <div className="text-3xl sm:text-4xl font-mono font-black tracking-widest text-brand-600 py-1">
          {order.deliveryOTP?.devDisplayOtp || '••••'}
        </div>
        <p className="text-[11px] text-slate-400 font-medium">
          Status: {order.orderStatus === 'DELIVERED' ? '✅ Verified & Delivered' : 'Waiting for platform arrival'}
        </p>
      </div>

      {/* Order Timeline Stepper */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-card space-y-5">
        <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">Live Delivery Progress</h3>

        <div className="space-y-4 text-xs">
          {steps.map((st, index) => {
            const isCompleted = index <= currentStepIdx;
            const isCurrent = index === currentStepIdx;
            return (
              <div key={st.key} className="flex items-start space-x-3.5">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold font-mono text-xs shrink-0 transition ${
                  isCompleted ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-400 border border-slate-200'
                }`}>
                  {isCompleted ? '✓' : index + 1}
                </div>
                <div>
                  <p className={`font-bold ${isCurrent ? 'text-brand-600 text-sm' : isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                    {st.label}
                  </p>
                  {isCurrent && (
                    <p className="text-[11px] text-emerald-600 font-medium mt-0.5">In Progress right now...</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Food Items in Package */}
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
        <div className="border-t border-slate-100 pt-3 flex justify-between font-bold text-sm text-slate-900">
          <span className="font-sans">Total Paid:</span>
          <span className="font-mono text-brand-600 text-base">₹{((order.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
