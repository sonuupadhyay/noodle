import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import {
  ChefHat,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  PackageCheck,
  Bike,
  Train,
  Check,
  KeyRound,
  AlertCircle,
  Eye,
  X,
  Phone,
  MapPin,
  Calendar,
  Utensils,
  Hourglass,
  Layers,
  ShieldAlert
} from 'lucide-react';

export default function VendorOrders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab') || 'all';
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState(urlTab);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    const currentTab = searchParams.get('tab') || 'all';
    setStatusTab(currentTab);
  }, [searchParams]);

  const handleTabChange = (newTab) => {
    setStatusTab(newTab);
    setSearchParams(newTab === 'all' ? {} : { tab: newTab });
  };
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectOrderId, setRejectOrderId] = useState(null);
  const [rejectReason, setRejectReason] = useState('Kitchen capacity exceeded for this train window');
  const [showPickupModal, setShowPickupModal] = useState(false);
  const [pickupOtp, setPickupOtp] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let queryStatus = statusTab;
      if (statusTab === 'all') queryStatus = '';
      const res = await api.get(`/vendor/orders${queryStatus ? `?status=${queryStatus}` : ''}`);
      if (res.success) {
        setOrders(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [statusTab]);

  const handleAction = async (orderId, endpoint, body = {}) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/vendor/orders/${orderId}/${endpoint}`, body);
      if (res.success) {
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectOrderId) return;
    await handleAction(rejectOrderId, 'reject', { reason: rejectReason });
    setShowRejectModal(false);
    setRejectOrderId(null);
  };

  const handleVerifyPickup = async (e) => {
    e.preventDefault();
    if (!pickupOtp || !selectedOrder) return;
    try {
      const res = await api.post(`/vendor/orders/${selectedOrder._id}/verify-pickup-otp`, { otp: pickupOtp });
      if (res.success) {
        alert('Pickup verified! Package handed over to delivery runner.');
        setShowPickupModal(false);
        setSelectedOrder(null);
        setPickupOtp('');
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Pickup verification failed');
    }
  };

  const tabs = [
    { id: 'all', label: 'All Orders' },
    { id: 'new', label: 'New Orders' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'active', label: 'Active Pipeline' },
    { id: 'cooking', label: 'Cooking (Timer Active)' },
    { id: 'packed', label: 'Packed & Sealed' },
    { id: 'ready', label: 'Ready for Pickup' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled / Rejected' },
    { id: 'history', label: 'Order History' }
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Order Queue & Operations</h1>
          <p className="text-xs text-gray-500">Live KOT preparation workflow, cooking timers, packing verification & runner dispatch</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex border-b border-gray-200 space-x-2 sm:space-x-6 text-xs font-semibold overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`pb-3 border-b-2 whitespace-nowrap transition ${
              statusTab === tab.id
                ? 'border-maroon text-maroon font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-gray-200">
          <ShoppingBag size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No orders found in this queue.</p>
          <p className="text-xs text-gray-400 mt-1">Incoming passenger food requests will appear here dynamically in real time.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {orders.map((ord) => {
            const isNew = ord.orderStatus === 'PAYMENT_CONFIRMED';
            const isAccepted = ord.orderStatus === 'VENDOR_ACCEPTED';
            const isCooking = ord.orderStatus === 'PREPARING';
            const isPacked = ord.orderStatus === 'PACKED';
            const isReady = ord.orderStatus === 'READY_FOR_PICKUP';
            const isPickedUp = ['PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_STATION'].includes(ord.orderStatus);
            const isDelivered = ord.orderStatus === 'DELIVERED';
            const isCancelled = ['CANCELLED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(ord.orderStatus);

            return (
              <div
                key={ord._id}
                className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition text-xs"
              >
                <div>
                  {/* Card Header */}
                  <div className="p-4 bg-cream/40 border-b border-gray-100 flex justify-between items-start">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isNew ? 'bg-amber-100 text-amber-900 animate-pulse' :
                          isCooking ? 'bg-orange-100 text-orange-900' :
                          isReady ? 'bg-purple-100 text-purple-900' :
                          isDelivered ? 'bg-green-100 text-green-900' :
                          isCancelled ? 'bg-red-100 text-red-900' :
                          'bg-blue-100 text-blue-900'
                        }`}>
                          {ord.orderStatus.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono font-bold text-gray-900">{ord.orderNumber}</span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1 flex items-center space-x-1">
                        <Train size={13} className="text-maroon shrink-0" />
                        <span className="font-bold text-railBlue">{ord.trainNumber} - {ord.trainName}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-sm text-gray-900 block">
                        ₹{((ord.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2)}
                      </span>
                      <span className="text-[10px] text-green-700 font-bold block">
                        Net: ₹{((ord.pricing?.vendorPayablePaise || 0) / 100).toFixed(2)} (80%)
                      </span>
                    </div>
                  </div>

                  {/* Journey & Seat Coordinates */}
                  <div className="p-4 space-y-3">
                    <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Delivery Station</span>
                        <span className="font-bold text-maroon">{ord.deliveryStationCode}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Coach & Berth</span>
                        <span className="font-bold text-gray-900">Coach {ord.coach} • Seat {ord.seat}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Passenger</span>
                        <span className="font-medium text-gray-800">{ord.passengerName || 'Passenger'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Train Arrival ETA</span>
                        <span className="font-bold text-gray-800 flex items-center space-x-1">
                          <Clock size={11} className="text-maroon" />
                          <span>{ord.timeline?.estimatedDeliveryTime ? new Date(ord.timeline.estimatedDeliveryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'On Schedule'}</span>
                        </span>
                      </div>
                    </div>

                    {/* Food Items Ordered */}
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                        Items to Cook & Pack:
                      </span>
                      <div className="space-y-1">
                        {ord.items?.map((item, i) => (
                          <div key={i} className="flex justify-between items-center py-1 border-b border-gray-50">
                            <span className="font-bold text-gray-800">
                              {item.quantity}x {item.foodName}
                            </span>
                            <span className="text-gray-500 font-mono">
                              ₹{((item.pricePaise * item.quantity) / 100).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Special Instructions */}
                    {ord.items?.some(i => i.specialInstructions) && (
                      <div className="p-2 bg-amber-50 rounded-xl border border-amber-200 text-[10px] text-amber-900">
                        <strong>Instructions:</strong> {ord.items.map(i => i.specialInstructions).filter(Boolean).join('; ')}
                      </div>
                    )}

                    {/* Live Cooking Timer Display */}
                    {(isCooking || isAccepted) && (
                      <div className="p-3 bg-orange-50/70 rounded-2xl border border-orange-200 space-y-1">
                        <div className="flex justify-between items-center text-[10px] font-bold text-orange-900">
                          <span className="flex items-center space-x-1">
                            <Hourglass size={12} className="animate-spin text-orange-600" />
                            <span>Live Kitchen Timer</span>
                          </span>
                          <span>Prep Deadline: 25 mins</span>
                        </div>
                        <p className="text-[11px] text-orange-800">
                          Please ensure food is sealed in tamper-proof boxes at least 20 minutes before train halts.
                        </p>
                      </div>
                    )}

                    {/* Assigned Delivery Partner Details */}
                    {ord.deliveryPartner && (
                      <div className="p-3 bg-purple-50/60 rounded-2xl border border-purple-200 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-purple-900 font-bold block uppercase">Assigned Runner</span>
                          <span className="font-bold text-gray-900">{ord.deliveryPartner.fullName}</span>
                          <span className="text-[10px] text-gray-500 block">Platform Runner • {ord.deliveryPartner.vehicle?.model || 'Runner'}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block">Rating: 4.9 ★</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-4 pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedOrder(ord)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold flex items-center space-x-1"
                  >
                    <Eye size={13} />
                    <span>View KOT</span>
                  </button>

                  <div className="flex items-center space-x-2">
                    {/* New Order Actions */}
                    {isNew && (
                      <>
                        <button
                          onClick={() => { setRejectOrderId(ord._id); setShowRejectModal(true); }}
                          disabled={actionLoading}
                          className="px-3 py-1.5 text-red-700 hover:bg-red-50 rounded-xl font-bold border border-red-200"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => handleAction(ord._id, 'accept')}
                          disabled={actionLoading}
                          className="px-4 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold shadow flex items-center space-x-1"
                        >
                          <Check size={14} />
                          <span>Accept Order</span>
                        </button>
                      </>
                    )}

                    {/* Accepted -> Start Prep */}
                    {isAccepted && (
                      <button
                        onClick={() => handleAction(ord._id, 'start-preparation')}
                        disabled={actionLoading}
                        className="px-4 py-1.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold shadow flex items-center space-x-1"
                      >
                        <ChefHat size={14} />
                        <span>Start Cooking</span>
                      </button>
                    )}

                    {/* Cooking -> Mark Packed */}
                    {isCooking && (
                      <button
                        onClick={() => handleAction(ord._id, 'mark-packed')}
                        disabled={actionLoading}
                        className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl font-bold shadow flex items-center space-x-1"
                      >
                        <PackageCheck size={14} />
                        <span>Mark Packed & Sealed</span>
                      </button>
                    )}

                    {/* Packed -> Ready for Pickup */}
                    {isPacked && (
                      <button
                        onClick={() => handleAction(ord._id, 'ready-for-pickup')}
                        disabled={actionLoading}
                        className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold shadow flex items-center space-x-1"
                      >
                        <Bike size={14} />
                        <span>Ready for Pickup</span>
                      </button>
                    )}

                    {/* Ready -> Verify Runner Pickup OTP */}
                    {isReady && (
                      <button
                        onClick={() => { setSelectedOrder(ord); setShowPickupModal(true); }}
                        className="px-4 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold shadow flex items-center space-x-1"
                      >
                        <KeyRound size={14} />
                        <span>Verify Runner Handover OTP</span>
                      </button>
                    )}

                    {isPickedUp && (
                      <span className="px-3 py-1 bg-blue-50 text-blue-800 rounded-lg font-bold text-[11px]">
                        In Runner Transit to Platform
                      </span>
                    )}

                    {isDelivered && (
                      <span className="px-3 py-1 bg-green-50 text-green-800 rounded-lg font-bold text-[11px]">
                        ✓ Delivered at Seat
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW ORDER KOT DETAILS MODAL */}
      {selectedOrder && !showPickupModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-maroon font-display">Kitchen Order Ticket (KOT)</h3>
                <p className="text-[11px] text-gray-500">Order #{selectedOrder.orderNumber}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-cream/70 rounded-2xl border border-saffron/30 space-y-1">
              <p><strong>Train:</strong> {selectedOrder.trainNumber} - {selectedOrder.trainName}</p>
              <p><strong>Delivery Station:</strong> {selectedOrder.deliveryStationCode}</p>
              <p><strong>Coach & Berth:</strong> Coach {selectedOrder.coach}, Seat {selectedOrder.seat}</p>
              <p><strong>Passenger Name:</strong> {selectedOrder.passengerName || 'Passenger'}</p>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-2 uppercase text-[10px] tracking-wider">Food Preparation Specification</h4>
              <div className="space-y-2">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-sm text-gray-900">{item.quantity}x {item.foodName}</p>
                      {item.specialInstructions && (
                        <p className="text-[10px] text-maroon font-semibold mt-0.5">Note: {item.specialInstructions}</p>
                      )}
                    </div>
                    <span className="font-bold text-gray-800">₹{((item.pricePaise * item.quantity) / 100).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 bg-green-50 rounded-xl border border-green-200 text-green-900 text-[11px]">
              ✓ Strict Satvik Verification: Cooked with Zero Onion, Zero Garlic, and Zero Root Vegetables in segregated cookware.
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-xl"
              >
                Close Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT ORDER MODAL */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-sm text-red-700 flex items-center space-x-1">
                <AlertCircle size={15} />
                <span>Reject Order Request</span>
              </h3>
              <button onClick={() => setShowRejectModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} className="space-y-3">
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Rejecting an order will trigger an automated customer alert and immediate full payment refund or re-assignment.
              </p>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Reason for Rejection *</label>
                <select
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full border rounded-xl p-2.5 bg-white"
                >
                  <option value="Kitchen capacity exceeded for this train window">Kitchen capacity exceeded for this train window</option>
                  <option value="Specific Satvik ingredient unavailable">Specific Satvik ingredient unavailable</option>
                  <option value="Insufficient preparation time before train arrival">Insufficient preparation time before train arrival</option>
                  <option value="Kitchen undergoing deep cleaning / sanitation">Kitchen undergoing deep cleaning / sanitation</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="px-3 py-2 bg-gray-100 text-gray-700 rounded-xl font-semibold"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PICKUP OTP VERIFICATION MODAL */}
      {showPickupModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-sm text-maroon flex items-center space-x-1">
                <KeyRound size={15} />
                <span>Verify Delivery Partner Pickup</span>
              </h3>
              <button onClick={() => setShowPickupModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleVerifyPickup} className="space-y-4">
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Ask the arriving platform delivery runner for their <strong>4-digit Pickup OTP</strong> before handing over the sealed food box:
              </p>

              <div>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={pickupOtp}
                  onChange={(e) => setPickupOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Enter 4-Digit Pickup OTP"
                  className="w-full text-center text-2xl font-mono font-black tracking-widest py-3 border-2 border-saffron rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold shadow text-xs flex items-center justify-center space-x-1"
              >
                <Check size={14} />
                <span>Verify & Complete Handover</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
