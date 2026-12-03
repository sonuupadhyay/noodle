import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Store, KeyRound, ArrowRight, PackageCheck } from 'lucide-react';
import api from '../services/api';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    api.get(`/orders/${id}`)
      .then((res) => {
        if (res?.success && res.data) setOrder(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#FFFAFA]">
        <div className="animate-pulse text-sm font-bold text-[#8F2638]">Loading order confirmation...</div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFFAFA] min-h-screen py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white p-8 rounded-3xl border border-[#F1D9DC] shadow-sm text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 size={34} />
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-[#24151A]">
            Order Placed Successfully!
          </h1>
          <p className="text-sm text-[#66565A]">
            Thank you for ordering Pure Jain & Satvik meals with <strong>Noodle</strong>.
          </p>
          {order && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FCE8E8] text-[#8F2638] font-mono font-bold text-xs">
              <PackageCheck size={14} />
              <span>Order #{order.orderNumber}</span>
            </div>
          )}
        </div>

        {order && (
          <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#FFF3F3] space-y-1">
                <p className="font-bold text-[#8F2638] flex items-center gap-1.5">
                  <Store size={14} /> Restaurant
                </p>
                <p className="font-bold text-sm text-[#24151A]">{order.vendor?.kitchenName || 'Jain Kitchen'}</p>
                <p className="text-[#66565A]">Estimated delivery: ~{order.estimatedDeliveryMinutes || 35} mins</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FFF3F3] space-y-1">
                <p className="font-bold text-[#8F2638] flex items-center gap-1.5">
                  <MapPin size={14} /> Delivery Address
                </p>
                <p className="font-bold text-sm text-[#24151A]">{order.deliveryAddress?.recipientName}</p>
                <p className="text-[#66565A]">
                  {order.deliveryAddress?.street}, {order.deliveryAddress?.locality}, {order.deliveryAddress?.city} - {order.deliveryAddress?.pincode}
                </p>
              </div>
            </div>

            {order.deliveryOTP?.devDisplayOtp && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <KeyRound size={16} />
                  <span>Doorstep Delivery Verification OTP</span>
                </div>
                <span className="font-mono font-black text-lg tracking-widest text-emerald-800">
                  {order.deliveryOTP.devDisplayOtp}
                </span>
              </div>
            )}

            <div className="border-t border-[#F1D9DC] pt-4 space-y-2 text-xs">
              {(order.items || []).map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="font-semibold text-[#24151A]">{item.quantity}x {item.name}</span>
                  <span className="font-bold">₹{((item.totalPricePaise || 0) / 100).toFixed(0)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-[#F1D9DC] font-black text-base text-[#8F2638]">
                <span>Total ({order.paymentMethod})</span>
                <span>₹{((order.pricing?.totalPayablePaise || 0) / 100).toFixed(0)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={`/orders/${order._id}/track`}
                className="flex-1 py-3 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs text-center flex items-center justify-center gap-2"
              >
                <span>Track Live Order Status</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/dashboard"
                className="px-5 py-3 rounded-xl bg-[#FCE8E8] text-[#8F2638] font-bold text-xs"
              >
                My Orders
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
