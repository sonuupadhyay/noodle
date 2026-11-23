import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  Train,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Lock,
  ArrowRight,
  AlertCircle
} from 'lucide-react';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingOrderData, setPendingOrderData] = useState(null);

  const currentUser = JSON.parse(localStorage.getItem('pjm_customer_user') || '{}');

  // Form Fields - loaded from actual user/cart session
  const [trainNumber, setTrainNumber] = useState('');
  const [trainName, setTrainName] = useState('');
  const [deliveryStationCode, setDeliveryStationCode] = useState('');
  const [coach, setCoach] = useState('');
  const [seat, setSeat] = useState('');
  const [passengerName, setPassengerName] = useState(currentUser.name || '');
  const [passengerPhone, setPassengerPhone] = useState(currentUser.phone || '');
  const [alternatePhone, setAlternatePhone] = useState('');

  const fetchCart = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customer/cart');
      if (res.success && res.data) {
        setCart(res.data);
        if (res.data.deliveryStation) setDeliveryStationCode(res.data.deliveryStation);
        if (res.data.trainNumber) setTrainNumber(res.data.trainNumber);
        if (res.data.coach) setCoach(res.data.coach);
        if (res.data.seat) setSeat(res.data.seat);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      // 1. Feasibility Engine Validation
      const feasibilityRes = await api.post('/orders/validate-feasibility', {
        vendorId: cart.vendor?._id || cart.vendor,
        stationCode: deliveryStationCode,
        trainEtaMinutes: 90,
        itemsCount: cart.items.length
      });

      if (!feasibilityRes.data?.isFeasible) {
        throw new Error(feasibilityRes.data?.reason || 'Delivery is not feasible for this station within safe preparation time.');
      }

      // 2. Submit Order Creation
      const orderRes = await api.post('/orders', {
        vendorId: cart.vendor?._id || cart.vendor,
        trainNumber,
        trainName,
        deliveryStationCode,
        deliveryStationName: deliveryStationCode,
        coach,
        seat,
        passengerName,
        passengerPhone,
        alternatePhone,
        items: cart.items.map(i => ({
          foodItemId: i.foodItem?._id || i.foodItem,
          quantity: i.quantity,
          name: i.foodItem?.name || 'Jain Dish',
          specialInstructions: i.specialInstructions || ''
        }))
      });

      if (orderRes.success) {
        setPendingOrderData(orderRes.data);
        setShowPaymentModal(true);
      }
    } catch (err) {
      setError(err.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmMockPayment = async () => {
    if (!pendingOrderData) return;
    setSubmitting(true);
    try {
      const res = await api.post('/orders/verify-payment', {
        orderId: pendingOrderData.order._id,
        paymentOrderId: pendingOrderData.paymentOrderId,
        transactionId: `pay_mock_${Date.now()}`,
        method: 'UPI'
      });

      if (res.success) {
        navigate(`/orders/${pendingOrderData.order._id}/track`);
      }
    } catch (err) {
      alert(err.message || 'Payment verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !cart) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const foodSubtotal = cart.items.reduce((sum, item) => sum + (item.pricePaise * item.quantity), 0);
  const deliveryFee = 5000;
  const platformFee = 1000;
  const tax = Math.round(foodSubtotal * 0.05);
  const total = foodSubtotal + deliveryFee + platformFee + tax;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <span className="px-3 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 rounded-full text-[11px] font-bold uppercase tracking-wider inline-block mb-2">
          Train Delivery Verification
        </span>
        <h1 className="text-2xl sm:text-3xl font-black font-display text-slate-900 tracking-tight">
          Confirm Train Seat Delivery Details
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Provide accurate coach & berth information for our station delivery partner
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200 flex items-center space-x-2.5">
          <AlertCircle size={16} className="shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <form onSubmit={handleCreateOrder} className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
        {/* Left Form: Passenger & Train Details */}
        <div className="md:col-span-2 space-y-5">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-card space-y-4">
            <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center">
              <Train size={16} className="text-brand-600 mr-2" /> Train & Coach Details
            </h3>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Train Number & Name</label>
                <input
                  type="text"
                  required
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  placeholder="e.g. 12952 Rajdhani"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 font-bold text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Delivery Station Code</label>
                <input
                  type="text"
                  required
                  value={deliveryStationCode}
                  onChange={(e) => setDeliveryStationCode(e.target.value.toUpperCase())}
                  placeholder="e.g. BPL, NDLS"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 font-mono font-bold uppercase text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Coach Number (e.g. B2, S4)</label>
                <input
                  type="text"
                  required
                  value={coach}
                  onChange={(e) => setCoach(e.target.value.toUpperCase())}
                  placeholder="e.g. B2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 font-mono font-bold uppercase text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Seat / Berth Number (e.g. 24)</label>
                <input
                  type="text"
                  required
                  value={seat}
                  onChange={(e) => setSeat(e.target.value)}
                  placeholder="e.g. 24"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 font-mono font-bold text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-card space-y-4">
            <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">Passenger Contact Details</h3>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Passenger Full Name</label>
                <input
                  type="text"
                  required
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="e.g. Rahul Jain"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 font-medium text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Mobile Number (For Delivery OTP)</label>
                <input
                  type="tel"
                  required
                  value={passengerPhone}
                  onChange={(e) => setPassengerPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 font-mono font-bold text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-card space-y-4 text-xs h-fit">
            <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">Fare Breakdown</h3>
            <div className="space-y-2.5 text-slate-600 font-medium font-mono">
              <div className="flex justify-between">
                <span className="font-sans">Food Items ({cart.items.length}):</span>
                <span>₹{(foodSubtotal / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans">Station Platform Delivery:</span>
                <span>₹50.00</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans">Platform & Handling Fee:</span>
                <span>₹10.00</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans">GST (5%):</span>
                <span>₹{(tax / 100).toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between font-bold text-sm text-slate-900">
                <span className="font-sans">Total Payable:</span>
                <span className="text-brand-600 text-base">₹{(total / 100).toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-full font-bold text-xs shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              <Lock size={14} />
              <span>{submitting ? 'Validating Feasibility...' : 'Pay & Confirm Train Delivery'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Mock Payment Gateway Dialog */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs text-center animate-fadeIn">
            <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto border border-brand-100">
              <CreditCard size={24} />
            </div>
            <h3 className="font-bold text-base text-slate-900 font-display">Razorpay Secure Payment Simulator</h3>
            <p className="text-slate-500">
              Simulated payment confirmation for development. Amount: <span className="font-mono font-bold text-brand-600">₹{(total / 100).toFixed(2)}</span>
            </p>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-1 text-[11px] font-medium">
              <p><span className="text-slate-500">Order:</span> <span className="font-mono font-bold text-slate-900">{pendingOrderData?.order?.orderNumber}</span></p>
              <p><span className="text-slate-500">Method:</span> Instant UPI / GPay / PhonePe</p>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmMockPayment}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold shadow-xs hover:-translate-y-0.5 active:scale-95 transition"
              >
                Confirm Mock Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
