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
        <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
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
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded uppercase">
            {order.orderStatus.replace(/_/g, ' ')}
          </span>
          <h1 className="text-xl font-bold font-display text-gray-900 mt-2">
            Order #{order.orderNumber}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Train: <span className="font-bold text-railBlue">{order.trainNumber} - {order.trainName}</span>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold text-gray-500">Coach & Seat Location</p>
          <p className="text-base font-bold text-maroon">Coach {order.coach} • Berth {order.seat}</p>
          <p className="text-[11px] text-gray-500">Delivery Station: {order.deliveryStationCode}</p>
        </div>
      </div>

      {/* 4-Digit Delivery OTP Card (Crucial for passenger) */}
      <div className="bg-gradient-to-r from-cream via-white to-cream p-6 rounded-3xl border-2 border-saffron shadow-sm text-center space-y-2">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-saffron/30 text-maroon rounded-full text-xs font-bold">
          <ShieldCheck size={14} />
          <span>PASSENGER DELIVERY OTP</span>
        </div>
        <p className="text-xs text-gray-600">
          Share this 4-digit code with our station delivery partner when they reach your train coach:
        </p>
        <div className="text-3xl font-mono font-black tracking-widest text-maroon py-1">
          {order.deliveryOTP?.devDisplayOtp || '••••'}
        </div>
        <p className="text-[11px] text-gray-400">
          Status: {order.orderStatus === 'DELIVERED' ? '✅ Verified & Delivered' : 'Waiting for platform arrival'}
        </p>
      </div>

      {/* Order Timeline Stepper */}
      <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Live Delivery Progress</h3>

        <div className="space-y-4 text-xs">
          {steps.map((st, index) => {
            const isCompleted = index <= currentStepIdx;
            const isCurrent = index === currentStepIdx;
            return (
              <div key={st.key} className="flex items-start space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                  isCompleted ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {isCompleted ? '✓' : index + 1}
                </div>
                <div>
                  <p className={`font-bold ${isCurrent ? 'text-maroon text-sm' : isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                    {st.label}
                  </p>
                  {isCurrent && (
                    <p className="text-[11px] text-green-700 font-medium">In Progress right now...</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Food Items in Package */}
      <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm text-xs space-y-3">
        <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Pure Jain Meals in Package</h3>
        <div className="divide-y divide-gray-100">
          {order.items?.map((item, idx) => (
            <div key={idx} className="py-2 flex justify-between">
              <div>
                <p className="font-bold text-gray-800">{item.name} × {item.quantity}</p>
                <p className="text-[10px] text-gray-500">Pure Satvik • Verified Kitchen</p>
              </div>
              <span className="font-bold text-gray-900">₹{(item.subtotalPaise / 100).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="border-t pt-2 flex justify-between font-bold text-sm text-maroon">
          <span>Total Paid:</span>
          <span>₹{((order.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

