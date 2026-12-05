import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, Clock, Store, MapPin, KeyRound, RefreshCw, Phone, RotateCcw, XCircle } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useCart } from '../context/CartContext';

const ORDER_STAGES = [
  { key: 'PLACED', label: 'Order Placed', match: ['PENDING', 'ORDER_PLACED', 'PAYMENT_PENDING'] },
  { key: 'CONFIRMED', label: 'Order Confirmed', match: ['PAYMENT_CONFIRMED', 'CONFIRMED'] },
  { key: 'ACCEPTED', label: 'Restaurant Accepted', match: ['VENDOR_ACCEPTED'] },
  { key: 'PREPARING', label: 'Food Preparation', match: ['PREPARING'] },
  { key: 'READY', label: 'Food Ready', match: ['PACKED', 'READY_FOR_PICKUP'] },
  { key: 'ASSIGNED', label: 'Partner Assigned', match: ['ASSIGNED_TO_DELIVERY_PARTNER'] },
  { key: 'PICKED_UP', label: 'Picked Up', match: ['PICKED_UP'] },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', match: ['IN_TRANSIT', 'OUT_FOR_DELIVERY'] },
  { key: 'DELIVERED', label: 'Delivered', match: ['DELIVERED'] }
];

export default function OrderTrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { syncCartWithBackend, openDrawer } = useCart();

  const [trackData, setTrackData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const fetchTracking = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}/track`);
      if (res?.success && res.data) setTrackData(res.data);
    } catch (err) {}
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchTracking();
    const sock = getSocket();
    const roomName = `order_${id}`;
    const joinOrderRoom = () => sock.emit('join_room', roomName);
    if (sock.connected) joinOrderRoom();
    sock.on('connect', joinOrderRoom);
    const refresh = (payload) => {
      if (!payload?.orderId || String(payload.orderId) === String(id)) {
        fetchTracking();
      }
    };
    sock.on('order_updated', refresh);
    sock.on('order_status_updated', refresh);
    sock.on('order-status-updated', refresh);
    sock.on('delivery_location_updated', refresh);
    return () => {
      sock.emit('leave_room', roomName);
      sock.off('connect', joinOrderRoom);
      sock.off('order_updated', refresh);
      sock.off('order_status_updated', refresh);
      sock.off('order-status-updated', refresh);
      sock.off('delivery_location_updated', refresh);
    };
  }, [id, fetchTracking]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await api.post(`/orders/${id}/cancel`, { reason: 'Cancelled by customer from tracking screen' });
      if (res?.success) fetchTracking();
    } catch (err) {}
    setCancelling(false);
  };

  const handleReorder = async () => {
    try {
      const res = await api.post(`/orders/${id}/reorder`);
      if (res?.success) {
        await syncCartWithBackend();
        openDrawer();
      }
    } catch (err) {}
  };

  if (loading && !trackData) {
    return (
      <div className="min-h-[65vh] bg-[#FFFAFA] flex items-center justify-center">
        <div className="animate-pulse font-bold text-sm text-[#8F2638]">Loading real-time order updates...</div>
      </div>
    );
  }

  const order = trackData?.order;
  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#24151A]">Order not found</h2>
        <Link to="/dashboard" className="inline-block px-5 py-2.5 rounded-xl bg-[#C94C5A] text-white text-xs font-bold">
          Back to Orders
        </Link>
      </div>
    );
  }

  const rawStageIdx = ORDER_STAGES.findIndex((st) => st.match.includes(order.orderStatus));
  const currentStageIdx =
    rawStageIdx !== -1
      ? rawStageIdx
      : order.deliveryPartner
      ? 5
      : 0;
  // Treat assigned partner milestone as completed once partner exists even if orderStatus remained READY_FOR_PICKUP before pickup
  const effectiveStageIdx =
    order.orderStatus === 'READY_FOR_PICKUP' && order.deliveryPartner ? 5 : currentStageIdx;
  const isCancelled = ['CANCELLED', 'REJECTED', 'VENDOR_REJECTED', 'REFUNDED', 'REFUND_INITIATED'].includes(order.orderStatus);
  const canCancel = ['PENDING', 'ORDER_PLACED', 'PAYMENT_CONFIRMED', 'CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING'].includes(order.orderStatus);

  return (
    <div className="bg-[#FFFAFA] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header Card */}
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-bold text-[#8F2638]">Order #{order.orderNumber}</p>
            <h1 className="font-display font-black text-2xl text-[#24151A] mt-0.5">
              {isCancelled ? `Order ${order.orderStatus}` : (ORDER_STAGES[currentStageIdx]?.label || order.orderStatus)}
            </h1>
            <p className="text-xs text-[#66565A] mt-1 flex items-center gap-1.5">
              <Clock size={13} className="text-[#C94C5A]" />
              <span>Estimated delivery window: ~{order.estimatedDeliveryMinutes || 35} mins</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchTracking}
              className="px-3.5 py-2 rounded-xl bg-[#FFF3F3] border border-[#F1D9DC] text-xs font-bold text-[#8F2638] flex items-center gap-1.5"
            >
              <RefreshCw size={13} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleReorder}
              className="px-4 py-2 rounded-xl bg-[#FCE8E8] text-xs font-bold text-[#8F2638] flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>Reorder</span>
            </button>
            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelOrder}
                className="px-4 py-2 rounded-xl bg-[#C94C5A] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <XCircle size={13} />
                <span>{cancelling ? 'Cancelling...' : 'Cancel Order'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 9-Stage Standard Food Delivery Progress Stepper */}
        {!isCancelled && (
          <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC]">
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-3">
              {ORDER_STAGES.map((stage, idx) => {
                const completed = effectiveStageIdx >= idx;
                return (
                  <div key={stage.key} className="flex sm:flex-col items-center gap-2 sm:text-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition shrink-0 ${
                        completed ? 'bg-[#C94C5A] text-white shadow-sm' : 'bg-[#FFF3F3] text-[#94858A] border border-[#F1D9DC]'
                      }`}
                    >
                      {completed ? <CheckCircle2 size={15} /> : idx + 1}
                    </div>
                    <p className={`text-[11px] font-bold leading-tight ${completed ? 'text-[#24151A]' : 'text-[#94858A]'}`}>{stage.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* OTP & Delivery Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-4">
            <h2 className="font-bold text-sm text-[#24151A] flex items-center gap-2">
              <Store size={16} className="text-[#C94C5A]" /> Restaurant & Delivery Details
            </h2>
            <div className="text-xs space-y-2 text-[#66565A]">
              <p><strong className="text-[#24151A]">Restaurant:</strong> {order.vendor?.kitchenName}</p>
              <p className="flex items-start gap-1.5">
                <MapPin size={14} className="text-[#C94C5A] shrink-0 mt-0.5" />
                <span>
                  {order.deliveryAddress?.street}, {order.deliveryAddress?.locality}, {order.deliveryAddress?.city} - {order.deliveryAddress?.pincode}
                </span>
              </p>
              {order.deliveryPartner && (
                <div className="p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] mt-2 space-y-1">
                  <p className="font-bold text-[#8F2638]">Assigned Delivery Partner</p>
                  <p className="text-[#24151A] font-semibold">{order.deliveryPartner.fullName}</p>
                  {order.deliveryPartner.user?.phone && (
                    <p className="flex items-center gap-1 text-xs">
                      <Phone size={12} /> {order.deliveryPartner.user.phone}
                    </p>
                  )}
                </div>
              )}
              {order.deliveryOTP?.devDisplayOtp && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <KeyRound size={15} /> Doorstep OTP
                  </span>
                  <span className="font-mono font-black text-lg text-emerald-800">{order.deliveryOTP.devDisplayOtp}</span>
                </div>
              )}
            </div>
          </div>

          {/* Recorded Chronological Timeline */}
          <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-4">
            <h2 className="font-bold text-sm text-[#24151A]">Verified Order Activity Log</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {(trackData?.timeline || []).map((ev, i) => (
                <div key={ev.eventId || i} className="border-l-2 border-[#C94C5A] pl-3 space-y-0.5 text-xs">
                  <p className="font-bold text-[#24151A]">{ev.title}</p>
                  {ev.notes && <p className="text-[#66565A]">{ev.notes}</p>}
                  <p className="text-[10px] text-[#94858A]">{new Date(ev.timestamp).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
