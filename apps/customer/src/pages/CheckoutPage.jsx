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
        <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const foodSubtotal = cart.items.reduce((sum, item) => sum + (item.pricePaise * item.quantity), 0);
  const deliveryFee = 5000;
  const platformFee = 1000;
  const tax = Math.round(foodSubtotal * 0.05);
  const total = foodSubtotal + deliveryFee + platformFee + tax;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display text-maroon">Confirm Train Seat Delivery Details</h1>
        <p className="text-xs text-gray-500">Provide accurate coach & berth information for our station delivery partner</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleCreateOrder} className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
        {/* Left Form: Passenger & Train Details */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center">
              <Train size={16} className="text-maroon mr-2" /> Train & Coach Details
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Train Number & Name</label>
                <input
                  type="text"
                  required
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  className="w-full border rounded-xl p-2 font-bold"
                />
              </div>
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Delivery Station Code</label>
                <input
                  type="text"
                  required
                  value={deliveryStationCode}
                  onChange={(e) => setDeliveryStationCode(e.target.value.toUpperCase())}
                  className="w-full border rounded-xl p-2 font-bold uppercase font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Coach Number (e.g. B2, S4)</label>
                <input
                  type="text"
                  required
                  value={coach}
                  onChange={(e) => setCoach(e.target.value.toUpperCase())}
                  className="w-full border rounded-xl p-2 font-bold uppercase"
                />
              </div>
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Seat / Berth Number (e.g. 24)</label>
                <input
                  type="text"
                  required
                  value={seat}
                  onChange={(e) => setSeat(e.target.value)}
                  className="w-full border rounded-xl p-2 font-bold"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Passenger Contact Details</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Passenger Full Name</label>
                <input
                  type="text"
                  required
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  className="w-full border rounded-xl p-2"
                />
              </div>
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Mobile Number (For Delivery OTP)</label>
                <input
                  type="tel"
                  required
                  value={passengerPhone}
                  onChange={(e) => setPassengerPhone(e.target.value)}
                  className="w-full border rounded-xl p-2 font-mono font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Fare Breakdown</h3>
            <div className="space-y-1.5 text-gray-600">
              <div className="flex justify-between">
                <span>Food Items ({cart.items.length}):</span>
                <span>₹{(foodSubtotal / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Station Platform Delivery:</span>
                <span>₹50.00</span>
              </div>
              <div className="flex justify-between">
                <span>Platform & Handling Fee:</span>
                <span>₹10.00</span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%):</span>
                <span>₹{(tax / 100).toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold text-sm text-maroon">
                <span>Total Payable:</span>
                <span>₹{(total / 100).toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-xs shadow flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              <Lock size={14} />
              <span>{submitting ? 'Validating Feasibility...' : 'Pay & Confirm Train Delivery'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Mock Payment Gateway Dialog */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border space-y-4 text-xs text-center">
            <div className="w-12 h-12 bg-blue-100 text-railBlue rounded-2xl flex items-center justify-center mx-auto">
              <CreditCard size={24} />
            </div>
            <h3 className="font-bold text-base text-gray-900">Razorpay Secure Payment Simulator</h3>
            <p className="text-gray-500">
              Simulated payment confirmation for development. Amount: <span className="font-bold text-maroon">₹{(total / 100).toFixed(2)}</span>
            </p>

            <div className="p-3 bg-gray-50 rounded-xl border text-left space-y-1 text-[11px]">
              <p><span className="text-gray-500">Order:</span> <span className="font-bold">{pendingOrderData?.order?.orderNumber}</span></p>
              <p><span className="text-gray-500">Method:</span> Instant UPI / GPay / PhonePe</p>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-3 py-2 bg-gray-200 text-gray-700 rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmMockPayment}
                className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold shadow"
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

