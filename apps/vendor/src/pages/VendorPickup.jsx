import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Bike,
  KeyRound,
  CheckCircle2,
  Clock,
  Package,
  MapPin,
  Check,
  AlertCircle
} from 'lucide-react';

export default function VendorPickup() {
  const [readyOrders, setReadyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyingId, setVerifyingId] = useState(null);
  const [pickupOtp, setPickupOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  const fetchReadyOrders = async () => {
    try {
      const res = await api.get('/vendor/orders?status=ready');
      if (res.success) {
        setReadyOrders(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReadyOrders();
    const interval = setInterval(fetchReadyOrders, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleVerifyOtp = async (e, orderId) => {
    e.preventDefault();
    if (!pickupOtp) return;
    setVerifying(true);
    setError('');

    try {
      const res = await api.post(`/vendor/orders/${orderId}/verify-pickup-otp`, { otp: pickupOtp });
      if (res.success) {
        alert('Pickup verified! Package handed over to delivery partner.');
        setVerifyingId(null);
        setPickupOtp('');
        fetchReadyOrders();
      }
    } catch (err) {
      setError(err.message || 'Invalid Pickup OTP. Please verify with runner.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="border-b pb-4">
        <h1 className="text-xl font-bold font-display text-maroon">Delivery Partner Pickup & Handover</h1>
        <p className="text-xs text-gray-500">Verify delivery riders via 4-digit pickup OTP before releasing sealed food boxes</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : readyOrders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-gray-200">
          <Package size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No sealed meal boxes awaiting pickup.</p>
          <p className="text-xs text-gray-400 mt-1">Orders marked "Ready for Pickup" will appear here for partner handover verification.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {readyOrders.map((ord) => (
            <div key={ord._id} className="bg-white rounded-3xl border border-purple-200 shadow-sm p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-900 uppercase">
                      Awaiting Runner Handover
                    </span>
                    <h3 className="font-bold text-base text-gray-900 mt-1">{ord.orderNumber}</h3>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#8F2638] text-sm">{ord.deliveryAddress?.city || 'Local'}</span>
                    <span className="text-[10px] text-gray-500 block">{ord.deliveryAddress?.locality} • {ord.deliveryAddress?.pincode}</span>
                  </div>
                </div>

                <div className="p-3 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] space-y-1">
                  <p className="font-bold text-[#8F2638] flex items-center gap-1"><MapPin size={12} /> {ord.deliveryAddress?.recipientName || 'Customer'} ({ord.deliveryAddress?.street})</p>
                  <p className="text-gray-600">
                    Items Sealed: {ord.items?.map(i => `${i.quantity}x ${i.name || i.foodName}`).join(', ')}
                  </p>
                </div>

                {/* Assigned Runner Information */}
                {ord.deliveryPartner ? (
                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] text-purple-900 font-bold block uppercase">Assigned Delivery Runner</span>
                      <p className="font-bold text-gray-900 text-sm">{ord.deliveryPartner.fullName}</p>
                      <p className="text-[10px] text-gray-500">Vehicle: {ord.deliveryPartner.vehicle?.vehicleType || 'City Rider'}</p>
                    </div>
                    <span className="px-2 py-1 bg-white text-purple-900 rounded-lg font-bold text-xs border border-purple-200">
                      4.9 ★
                    </span>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-[11px]">
                    Platform delivery runner is being assigned by the automated dispatch engine...
                  </div>
                )}
              </div>

              {/* Handover OTP Form */}
              <div className="pt-2 border-t border-gray-100">
                {verifyingId === ord._id ? (
                  <form onSubmit={(e) => handleVerifyOtp(e, ord._id)} className="space-y-3">
                    {error && (
                      <div className="p-2 bg-red-50 text-red-700 text-[11px] rounded-lg border border-red-200">
                        {error}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        required
                        value={pickupOtp}
                        onChange={(e) => setPickupOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="Enter 4-Digit Pickup OTP"
                        className="flex-1 text-center font-mono font-bold text-lg py-2 border-2 border-purple-400 rounded-xl"
                      />
                      <button
                        type="submit"
                        disabled={verifying}
                        className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl shadow"
                      >
                        {verifying ? 'Verifying...' : 'Confirm'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVerifyingId(null)}
                      className="text-gray-500 text-[11px] hover:underline"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={() => { setVerifyingId(ord._id); setPickupOtp(''); setError(''); }}
                    className="w-full py-2.5 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl shadow flex items-center justify-center space-x-1.5 transition"
                  >
                    <KeyRound size={14} />
                    <span>Enter Runner Handover OTP</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

