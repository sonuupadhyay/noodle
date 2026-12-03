import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { subscribeToDeliveryUpdates } from '../services/socket';
import { useGeolocationTracker } from '../hooks/useGeolocationTracker';
import {
  Bike,
  Store,
  CheckCircle2,
  XCircle,
  Phone,
  Navigation,
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  Clock,
  MapPin,
  ExternalLink,
  Sparkles,
  Loader2,
  Check
} from 'lucide-react';

export default function ActiveDeliveryFlow() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pickupOtp, setPickupOtp] = useState('');
  const [deliveryOtp, setDeliveryOtp] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Exception Modal
  const [showFailureModal, setShowFailureModal] = useState(false);
  const [failureReason, setFailureReason] = useState('Customer Not Reachable');
  const [failureNotes, setFailureNotes] = useState('');

  // GPS Tracking
  const { coords, gpsActive } = useGeolocationTracker(true, orderId);

  const fetchOrder = async () => {
    try {
      const res = await api.get(`/delivery/orders/${orderId}`);
      if (res.success) {
        setOrder(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    const unsubscribe = subscribeToDeliveryUpdates((data) => {
      if (!data || !data.orderId || String(data.orderId) === String(orderId)) {
        fetchOrder();
      }
    });
    const interval = setInterval(fetchOrder, 3000);
    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(interval);
    };
  }, [orderId]);

  // Step 1: Verify Pickup OTP at Vendor
  const handleVerifyPickup = async (e) => {
    e.preventDefault();
    if (!pickupOtp || pickupOtp.length !== 4) {
      setError('Please enter the 4-digit Vendor Pickup OTP.');
      return;
    }

    setActionLoading(true);
    setError('');
    try {
      const res = await api.post(`/delivery/orders/${orderId}/picked-up`, { pickupOtp });
      if (res.success) {
        setSuccessMsg('Food package verified & picked up! Proceed to customer doorstep address.');
        setOrder((prev) => (prev ? { ...prev, orderStatus: 'PICKED_UP' } : prev));
        fetchOrder();
      }
    } catch (err) {
      setError(err.message || 'Invalid Pickup OTP provided by kitchen.');
    } finally {
      setActionLoading(false);
    }
  };

  // Step 2: Mark Out for Doorstep Delivery
  const handleMarkArrived = async () => {
    setActionLoading(true);
    setError('');
    try {
      const res = await api.post(`/delivery/orders/${orderId}/out-for-delivery`, {});
      if (res.success) {
        setSuccessMsg('Marked Out for Delivery! Customer has received the 4-digit delivery OTP.');
        setOrder((prev) => (prev ? { ...prev, orderStatus: 'OUT_FOR_DELIVERY' } : prev));
        fetchOrder();
      }
    } catch (err) {
      setError(err.message || 'Failed to update delivery transit status.');
    } finally {
      setActionLoading(false);
    }
  };

  // Step 3: Verify Delivery OTP with Customer at Doorstep
  const handleVerifyDelivery = async (e) => {
    e.preventDefault();
    if (!deliveryOtp || deliveryOtp.length !== 4) {
      setError('Please enter the 4-digit Delivery OTP given by the customer.');
      return;
    }

    setActionLoading(true);
    setError('');
    try {
      const res = await api.post(`/delivery/orders/${orderId}/verify-delivery-otp`, { otp: deliveryOtp });
      if (res.success) {
        const payoutStr = res.data?.payoutRupees || ((order?.pricing?.deliveryPartnerPayablePaise || 0) / 100).toFixed(2);
        setSuccessMsg(`Delivery verified successfully! ₹${payoutStr} payout credited to your wallet.`);
        setOrder((prev) => (prev ? { ...prev, orderStatus: 'DELIVERED' } : prev));
        fetchOrder();
      }
    } catch (err) {
      setError(err.message || 'Incorrect Delivery OTP. Please double check with passenger.');
    } finally {
      setActionLoading(false);
    }
  };

  // Step 4: Report Exception / Failure
  const handleReportFailure = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await api.post(`/delivery/orders/${orderId}/report-failure`, {
        failureReason,
        notes: failureNotes
      });
      if (res.success) {
        alert('Delivery exception logged with Admin Operations.');
        setShowFailureModal(false);
        navigate('/delivery');
      }
    } catch (err) {
      alert(err.message || 'Failed to report exception.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !order) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const status = order.orderStatus;
  const isDelivered = status === 'DELIVERED';
  const isPickedUp = ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(status);
  const isArrived = ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(status);
  const addr = order.deliveryAddress || {};
  const addressSummary = [addr.street, addr.landmark, addr.locality, addr.city, addr.pincode].filter(Boolean).join(', ') || 'Customer Doorstep Address';

  // External Navigation links
  const kitchenAddressEncoded = encodeURIComponent(
    `${order.vendor?.kitchenName || ''}, ${order.vendor?.address?.fullAddress || ''}, ${order.vendor?.address?.city || ''}`
  );
  const customerAddressEncoded = encodeURIComponent(addressSummary);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between w-full">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3 sticky top-0 z-30 shadow-xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate('/delivery')}
            className="p-1.5 text-gray-600 hover:text-maroon hover:bg-gray-100 rounded-xl transition flex items-center space-x-1"
          >
            <ArrowLeft size={18} />
            <span className="text-xs font-bold hidden sm:inline">Fleet Radar</span>
          </button>

          <div className="text-center">
            <span className="font-extrabold text-xs md:text-sm text-gray-900 block font-display font-mono">
              ORDER #{order.orderNumber}
            </span>
            <span className="text-[10px] md:text-xs text-gray-500 font-medium">
              {[addr.locality, addr.city, addr.pincode].filter(Boolean).join(', ') || 'Doorstep Delivery'}
            </span>
          </div>

          <button
            onClick={() => setShowFailureModal(true)}
            className="text-xs font-bold text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg transition"
          >
            Report SOS / Issue
          </button>
        </div>
      </header>

      {/* Main Stepper & Delivery Progress */}
      <div className="p-4 sm:p-6 max-w-5xl mx-auto w-full space-y-5 flex-1 overflow-y-auto">
        {/* Success Alert */}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center space-x-2 animate-fadeIn">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMsg}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center space-x-2">
            <AlertTriangle size={16} className="text-red-600 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
        )}

        {/* Current State Milestone Stepper */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-center relative">
            <div className="absolute top-3 left-6 right-6 h-0.5 bg-gray-200 -z-0"></div>
            <div
              className={`absolute top-3 left-6 h-0.5 bg-emerald-600 transition-all duration-500 -z-0`}
              style={{
                width: isDelivered ? '100%' : isArrived ? '75%' : isPickedUp ? '45%' : '15%'
              }}
            ></div>

            {/* Step 1: Accept */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                <Check size={12} />
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-700">Accepted</span>
            </div>

            {/* Step 2: Kitchen Pickup */}
            <div className="relative z-10 flex flex-col items-center">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  isPickedUp ? 'bg-emerald-600 text-white' : 'bg-maroon text-white ring-4 ring-maroon/20'
                }`}
              >
                {isPickedUp ? <Check size={12} /> : '2'}
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-700">Kitchen</span>
            </div>

            {/* Step 3: Platform */}
            <div className="relative z-10 flex flex-col items-center">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  isArrived
                    ? 'bg-emerald-600 text-white'
                    : isPickedUp
                    ? 'bg-maroon text-white ring-4 ring-maroon/20'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {isArrived ? <Check size={12} /> : '3'}
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-700">Out for Drop</span>
            </div>

            {/* Step 4: Doorstep Handover */}
            <div className="relative z-10 flex flex-col items-center">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  isDelivered ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {isDelivered ? <Check size={12} /> : '4'}
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-700">Handover</span>
            </div>
          </div>
        </div>

        {/* ORDER SPECS & CUSTOMER TARGET CARD */}
        <div className="bg-white p-4 rounded-2xl border border-[#F1D9DC] shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <div>
              <p className="text-xs text-gray-500 font-medium">Customer Doorstep Target</p>
              <p className="text-base font-extrabold text-[#8F2638]">
                {addr.label ? `${addr.label} • ` : ''}{addr.locality || addr.city || 'Delivery Address'}
              </p>
              <p className="text-xs font-semibold text-gray-800">{addr.recipientName || order.customerName || 'Customer'}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">{addressSummary}</p>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] text-gray-400 block font-medium">Target ETA</span>
              <span className="text-xs font-bold text-[#8F2638]">{order.estimatedDeliveryMinutes || 35} mins</span>
              <p className="text-[10px] font-bold text-emerald-700">Direct Home Delivery</p>
            </div>
          </div>

          {/* Food Items Packaged */}
          <div>
            <p className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">
              Food Packages to Hand Over ({order.items?.length || 0})
            </p>
            <div className="space-y-1 bg-cream/60 p-2 rounded-xl border border-saffron/20">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-gray-800">
                    {item.quantity}x {item.name}
                  </span>
                  <span className="text-[10px] font-bold text-green-700 bg-green-50 px-1.5 py-0.5 rounded">
                    Strict Jain Pure
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* PHASE 1: VENDOR KITCHEN PICKUP */}
        {!isPickedUp && (
          <div className="bg-white p-4 rounded-2xl border-2 border-saffron/60 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Store size={18} className="text-maroon" />
                <div>
                  <h3 className="font-bold text-xs text-gray-900">Step 1: Pick Up from Kitchen</h3>
                  <p className="text-[11px] text-gray-500">{order.vendor?.kitchenName}</p>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${kitchenAddressEncoded}`}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 bg-[#FCE8E8] text-[#8F2638] border border-[#F1D9DC] text-xs font-bold rounded-lg flex items-center space-x-1"
              >
                <Navigation size={12} />
                <span>Maps</span>
              </a>
            </div>

            <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded-lg">
              Address: {order.vendor?.address?.fullAddress || order.vendor?.address?.city || 'Verified Jain Kitchen Address'}
            </p>

            {/* Developer Pickup OTP Helper */}
            {order.vendorPickupOTP?.devDisplayOtp && (
              <div className="p-2 bg-emerald-50 border border-emerald-300 rounded-lg text-xs flex items-center justify-between text-emerald-800">
                <span className="text-[11px]">Dev Pickup OTP:</span>
                <span className="font-mono font-extrabold text-sm">{order.vendorPickupOTP.devDisplayOtp}</span>
              </div>
            )}

            <form onSubmit={handleVerifyPickup} className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-gray-700">
                Enter 4-Digit Kitchen Pickup OTP / Scan QR *
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  maxLength={4}
                  value={pickupOtp}
                  onChange={(e) => setPickupOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full py-2.5 px-3 text-center text-xl font-mono font-bold tracking-widest text-maroon border-2 border-saffron/40 rounded-xl focus:outline-none focus:border-maroon bg-cream/20"
                />
                <button
                  type="submit"
                  disabled={actionLoading || pickupOtp.length !== 4}
                  className="px-4 py-2.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow transition flex items-center justify-center disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <span>Verify</span>}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* PHASE 2: OUT FOR DOORSTEP DELIVERY */}
        {isPickedUp && !isArrived && (
          <div className="bg-white p-4 rounded-2xl border-2 border-[#E8A0A8] shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MapPin size={18} className="text-[#C94C5A]" />
                <div>
                  <h3 className="font-bold text-xs text-gray-900">Step 2: Head to Customer Doorstep</h3>
                  <p className="text-[11px] text-gray-500">
                    {[addr.locality, addr.city, addr.pincode].filter(Boolean).join(', ') || 'Customer Delivery Address'}
                  </p>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${customerAddressEncoded}`}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 bg-[#FCE8E8] text-[#8F2638] border border-[#F1D9DC] text-xs font-bold rounded-lg flex items-center space-x-1"
              >
                <Navigation size={12} />
                <span>Navigate</span>
              </a>
            </div>

            <p className="text-xs text-gray-600 bg-[#FFF3F3] p-2.5 rounded-xl border border-[#F1D9DC]">
              Proceed to <span className="font-bold text-[#8F2638]">{addressSummary}</span>. Tap below when you have started the final doorstep drop to notify the customer.
            </p>

            <button
              onClick={handleMarkArrived}
              disabled={actionLoading}
              className="w-full py-3 bg-[#C94C5A] hover:bg-[#A93647] text-white rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center space-x-1.5"
            >
              {actionLoading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Mark Out for Delivery / Arrived</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* PHASE 3: CUSTOMER DELIVERY OTP HANDOVER */}
        {isArrived && !isDelivered && (
          <div className="bg-white p-4 rounded-2xl border-2 border-emerald-500 shadow-md space-y-3">
            <div className="flex items-center space-x-2">
              <ShieldCheck size={20} className="text-emerald-700" />
              <div>
                <h3 className="font-bold text-xs text-gray-900">Step 3: Hand Over to Customer</h3>
                <p className="text-[11px] text-gray-500">
                  Collect 4-digit Delivery OTP from customer at doorstep
                </p>
              </div>
            </div>

            <div className="bg-emerald-50/80 p-3 rounded-xl border border-emerald-200 text-xs space-y-1">
              <p className="font-bold text-emerald-900">
                Address Target: {addressSummary}
              </p>
              <p className="text-[11px] text-emerald-800">
                Customer: {addr.recipientName || order.customerName || 'Customer'}
              </p>
              <p className="text-[10px] text-emerald-700">
                Ask customer for the 4-digit OTP shown in their Noodle order tracking screen.
              </p>
            </div>

            {/* Developer Delivery OTP Helper */}
            {order.deliveryOTP?.devDisplayOtp && (
              <div className="p-2 bg-purple-50 border border-purple-200 rounded-lg text-xs flex items-center justify-between text-purple-900">
                <span className="text-[11px]">Dev Delivery OTP:</span>
                <span className="font-mono font-extrabold text-sm">{order.deliveryOTP.devDisplayOtp}</span>
              </div>
            )}

            <form onSubmit={handleVerifyDelivery} className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-gray-700">
                Enter 4-Digit Customer Delivery OTP *
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  maxLength={4}
                  value={deliveryOtp}
                  onChange={(e) => setDeliveryOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full py-2.5 px-3 text-center text-2xl font-mono font-bold tracking-widest text-emerald-800 border-2 border-emerald-400 rounded-xl focus:outline-none focus:border-emerald-600 bg-emerald-50/30"
                />
                <button
                  type="submit"
                  disabled={actionLoading || deliveryOtp.length !== 4}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <span>Confirm</span>}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* COMPLETED DELIVERED CELEBRATION */}
        {isDelivered && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-6 rounded-2xl shadow-xl text-center space-y-3">
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto backdrop-blur-sm">
              <CheckCircle2 size={32} className="text-white" />
            </div>
            <h2 className="text-lg font-extrabold font-display">Delivery Completed Successfully!</h2>
            <p className="text-xs text-white/90">
              The pure Jain meal was delivered safely to {addr.recipientName || order.customerName || 'the customer'} at {addr.locality || addr.city || 'their doorstep'}.
            </p>
            <div className="inline-block bg-white text-emerald-800 font-extrabold text-sm px-4 py-1.5 rounded-full shadow-md">
              +₹{((order.pricing?.deliveryPartnerPayablePaise ?? order.pricing?.deliveryFeePaise ?? order.deliveryEarningPaise ?? 0) / 100).toFixed(2)} Credited to Wallet
            </div>
            <div className="pt-2">
              <button
                onClick={() => navigate('/delivery')}
                className="w-full py-2.5 bg-white text-emerald-900 rounded-xl text-xs font-bold shadow hover:bg-gray-100 transition"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DELIVERY FAILURE / EXCEPTION MODAL */}
      {showFailureModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center space-x-2 text-red-700">
              <AlertTriangle size={20} />
              <h3 className="font-bold text-sm">Report Delivery Exception</h3>
            </div>
            <p className="text-xs text-gray-500">
              If the customer was unreachable, address could not be accessed, or a delivery issue occurred, log the exception. Admin operations will investigate.
            </p>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Select Reason *</label>
              <select
                value={failureReason}
                onChange={(e) => setFailureReason(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-xl text-xs bg-white font-medium focus:outline-none focus:border-red-600"
              >
                <option value="Customer Not Reachable">Customer Not Reachable</option>
                <option value="Address Incorrect / Incomplete">Address Incorrect / Incomplete</option>
                <option value="Building / Gate Access Restricted">Building / Gate Access Restricted</option>
                <option value="Customer Refused Order">Customer Refused Order</option>
                <option value="Traffic / Weather Delay">Traffic / Weather Delay</option>
                <option value="Food Package Damaged / Spilled">Food Package Damaged / Spilled</option>
                <option value="Other">Other Operational Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Additional Notes</label>
              <textarea
                rows={2}
                value={failureNotes}
                onChange={(e) => setFailureNotes(e.target.value)}
                placeholder="Details of what happened..."
                className="w-full p-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-red-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFailureModal(false)}
                className="py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReportFailure}
                disabled={actionLoading}
                className="py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow"
              >
                Submit Exception
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
