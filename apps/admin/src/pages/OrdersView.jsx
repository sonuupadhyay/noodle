import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
import {
  ShoppingBag,
  Search,
  Filter,
  Eye,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Truck,
  User,
  Train,
  ArrowRight,
  Radio
} from 'lucide-react';

export default function OrdersView() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Train delayed / Passenger cancellation');
  const [secondsAgo, setSecondsAgo] = useState(0);

  const searchRef = useRef(search);
  searchRef.current = search;
  const statusRef = useRef(statusFilter);
  statusRef.current = statusFilter;

  const fetchOrders = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get(`/admin/orders?search=${searchRef.current}&status=${statusRef.current}`);
      if (res.success) {
        setOrders(res.data);
        setSecondsAgo(0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  const fetchDeliveryPartners = async () => {
    try {
      const res = await api.get('/admin/delivery-partners');
      if (res.success) {
        setDeliveryPartners(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchOrders(false);
    fetchDeliveryPartners();
  }, [statusFilter]);

  // Dual-Layer Real-Time Mechanism:
  // Layer 1: WebSocket event subscription
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeUpdates(() => {
      console.log('⚡ Order event received in OrdersView! Auto-syncing...');
      fetchOrders(true);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Layer 2: Fast background silent polling (every 4 seconds)
  useEffect(() => {
    const pollTimer = setInterval(() => {
      fetchOrders(true);
    }, 4000);

    return () => clearInterval(pollTimer);
  }, []);

  // Ticker for seconds ago
  useEffect(() => {
    const ticker = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOrders(false);
  };

  const handleReassign = async () => {
    if (!selectedPartnerId || !selectedOrder) return;
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/orders/${selectedOrder._id}/reassign-delivery`, {
        newPartnerId: selectedPartnerId,
        reason: 'Super Admin manual optimization'
      });
      if (res.success) {
        alert('Delivery partner reassigned successfully!');
        setSelectedOrder(res.data);
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Failed to reassign partner');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelAndRefund = async () => {
    if (!selectedOrder) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/admin/orders/${selectedOrder._id}/cancel-refund`, {
        reason: cancelReason || 'Admin emergency cancellation',
        refundPercent: 100
      });
      if (res.success) {
        alert('Order cancelled and full refund processed successfully!');
        setShowCancelModal(false);
        setSelectedOrder(null);
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Cancellation/refund failed');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      ORDER_PLACED: 'bg-blue-50 text-blue-700 border-blue-200',
      PAYMENT_CONFIRMED: 'bg-purple-50 text-purple-700 border-purple-200',
      VENDOR_ACCEPTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      PREPARING: 'bg-amber-50 text-amber-700 border-amber-200',
      PACKED: 'bg-yellow-50 text-yellow-800 border-yellow-200',
      READY_FOR_PICKUP: 'bg-orange-50 text-orange-700 border-orange-200',
      PICKED_UP: 'bg-teal-50 text-teal-700 border-teal-200',
      IN_TRANSIT: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      ARRIVED_AT_STATION: 'bg-blue-100 text-blue-900 border-blue-300 font-bold',
      DELIVERED: 'bg-green-50 text-green-700 border-green-200 font-bold',
      CANCELLED: 'bg-red-50 text-red-700 border-red-200',
      DELIVERY_FAILED: 'bg-rose-100 text-rose-800 border-rose-300'
    };
    return badges[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  return (
    <div className="space-y-6">
      {/* Title & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h1 className="text-xl font-bold font-display text-maroon">Railway Food Order Operations</h1>
            <div className="inline-flex items-center space-x-2 bg-emerald-50 border border-emerald-300 text-emerald-800 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
              </span>
              <span>LIVE ORDER FEED</span>
              <span className="text-[10px] text-emerald-700 font-medium">
                • {secondsAgo <= 1 ? 'Just now' : `${secondsAgo}s ago`}
              </span>
            </div>
          </div>
          <p className="text-xs text-gray-500">Live order state management, station delivery status & dispute resolution</p>
        </div>

        <button
          onClick={() => fetchOrders(false)}
          disabled={isRefreshing}
          className="inline-flex items-center space-x-2 px-3 py-1.5 bg-white border border-gray-300 text-xs font-semibold rounded-lg hover:bg-gray-50 shadow-sm"
        >
          <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order Number, PNR, Train..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-maroon"
          />
        </form>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <Filter size={16} className="text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-maroon"
          >
            <option value="">All Order Statuses</option>
            <option value="PAYMENT_CONFIRMED">Payment Confirmed</option>
            <option value="PREPARING">Preparing</option>
            <option value="PACKED">Packed</option>
            <option value="READY_FOR_PICKUP">Ready for Pickup</option>
            <option value="IN_TRANSIT">In Transit</option>
            <option value="ARRIVED_AT_STATION">Arrived at Station</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Order ID & Date</th>
                <th className="py-3 px-4">Train & Station</th>
                <th className="py-3 px-4">Passenger & Seat</th>
                <th className="py-3 px-4">Kitchen Vendor</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Live Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-500">
                    <ShoppingBag size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-700 text-sm">No Active Railway Orders</p>
                    <p className="text-xs text-gray-400 mt-1">All dummy test data removed. Live orders will populate automatically via the real-time stream.</p>
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-gray-50/80 transition">
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">{ord.orderNumber}</p>
                      <p className="text-[10px] text-gray-400">
                        {new Date(ord.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-railBlue">{ord.trainNumber} - {ord.trainName}</p>
                      <p className="text-[11px] text-gray-600">
                        Stn: <span className="font-bold">{ord.deliveryStationCode}</span> (ETA: {ord.expectedArrival})
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-gray-900">{ord.passengerName}</p>
                      <p className="text-[11px] text-maroon font-semibold">Coach {ord.coach} • Seat {ord.seat}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-gray-800">{ord.vendor?.kitchenName || 'Jain Kitchen'}</p>
                      <p className="text-[10px] text-gray-500">{ord.items?.length || 1} Pure Jain items</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">₹{((ord.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</p>
                      <p className="text-[10px] text-green-700 font-semibold">{ord.paymentStatus}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] border ${getStatusBadge(ord.orderStatus)}`}>
                        {ord.orderStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="px-3 py-1 bg-maroon/10 hover:bg-maroon hover:text-white text-maroon rounded-lg text-xs font-semibold transition"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-maroon">Order Details: {selectedOrder.orderNumber}</h3>
                <p className="text-xs text-gray-500">Live Status: <span className="font-bold text-gray-900">{selectedOrder.orderStatus}</span></p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            {/* Journey & Delivery Badge */}
            <div className="grid grid-cols-2 gap-3 bg-cream/60 p-3 rounded-xl border border-saffron/20 text-xs">
              <div>
                <p className="text-gray-500 font-semibold uppercase text-[10px]">Train & Delivery Point</p>
                <p className="font-bold text-gray-900 text-sm">{selectedOrder.trainNumber} - {selectedOrder.trainName}</p>
                <p className="text-maroon font-bold">Station: {selectedOrder.deliveryStationCode} • Platform ETA: {selectedOrder.expectedArrival}</p>
              </div>
              <div>
                <p className="text-gray-500 font-semibold uppercase text-[10px]">Passenger Berth Location</p>
                <p className="font-bold text-gray-900 text-sm">{selectedOrder.passengerName}</p>
                <p className="font-bold text-green-800">Coach {selectedOrder.coach} • Seat {selectedOrder.seat}</p>
              </div>
            </div>

            {/* Food Items Ordered */}
            <div>
              <h4 className="text-xs font-bold text-gray-700 uppercase mb-2">Food Package Items</h4>
              <div className="space-y-2 border rounded-xl p-3 bg-gray-50 text-xs">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center py-1 border-b last:border-b-0 border-gray-200">
                    <div>
                      <p className="font-bold text-gray-800">{item.name} × {item.quantity}</p>
                      {item.specialInstructions && (
                        <p className="text-[10px] text-gray-500 italic">"{item.specialInstructions}"</p>
                      )}
                    </div>
                    <span className="font-bold text-gray-900">₹{(item.subtotalPaise / 100).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing & Ledger Breakdown */}
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs space-y-1">
              <div className="flex justify-between text-gray-600">
                <span>Food Subtotal:</span>
                <span>₹{(selectedOrder.pricing?.foodSubtotalPaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Platform Commission (20%):</span>
                <span>₹{(selectedOrder.pricing?.platformCommissionPaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Vendor Net Share (80%):</span>
                <span className="font-semibold text-gray-900">₹{(selectedOrder.pricing?.vendorPayablePaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Charge:</span>
                <span>₹{(selectedOrder.pricing?.deliveryFeePaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Platform Handling Fee:</span>
                <span>₹{(selectedOrder.pricing?.platformFeePaise / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-maroon pt-2 border-t border-gray-200">
                <span>Total Paid by Passenger:</span>
                <span>₹{(selectedOrder.pricing?.totalPayablePaise / 100).toFixed(2)}</span>
              </div>
            </div>

            {/* Delivery Partner Assignment */}
            <div className="border p-3 rounded-xl bg-blue-50/50 border-blue-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-800">Assigned Delivery Partner:</span>
                <span className="font-bold text-railBlue">
                  {selectedOrder.deliveryPartner?.fullName || 'Not yet assigned'}
                </span>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="flex-1 border border-gray-300 rounded p-1.5 text-xs bg-white"
                >
                  <option value="">Select partner to reassign...</option>
                  {deliveryPartners.map((dp) => (
                    <option key={dp._id} value={dp._id}>
                      {dp.fullName} ({dp.isOnline ? 'Online' : 'Offline'} - {dp.preferredStations?.join(', ')})
                    </option>
                  ))}
                </select>
                <button
                  disabled={actionLoading || !selectedPartnerId}
                  onClick={handleReassign}
                  className="px-3 py-1.5 bg-railBlue text-white rounded font-semibold text-xs disabled:opacity-50"
                >
                  Reassign
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-2 border-t">
              {['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP'].includes(selectedOrder.orderStatus) && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 rounded-lg text-xs font-bold transition flex items-center space-x-1"
                >
                  <XCircle size={14} />
                  <span>Cancel Order & Issue Refund</span>
                </button>
              )}
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-300 ml-auto"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel & Refund Modal */}
      {showCancelModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in duration-200 text-xs">
            <h3 className="text-base font-bold text-gray-900 border-b pb-2 flex items-center space-x-2 text-red-700">
              <AlertTriangle size={18} />
              <span>Confirm Order Cancellation & Refund</span>
            </h3>

            <div className="py-3 space-y-2 text-gray-600">
              <p>Are you sure you want to cancel Order <strong>#{selectedOrder.orderNumber}</strong>?</p>
              <p>Train: <strong>{selectedOrder.trainNumber} - {selectedOrder.trainName}</strong></p>
              <p>Passenger: <strong>{selectedOrder.passengerName}</strong></p>
              <p>Refund Amount: <strong className="text-green-700">₹{((selectedOrder.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</strong> (100% full refund to original source)</p>
            </div>

            <div className="space-y-1 mb-4">
              <label className="block font-semibold text-gray-700">Cancellation & Refund Reason:</label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-maroon text-xs"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-3 py-1.5 border rounded-lg text-gray-600 hover:bg-gray-50 font-semibold"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleCancelAndRefund}
                className="px-4 py-1.5 bg-red-700 text-white font-bold rounded-lg hover:bg-red-800 transition"
              >
                {actionLoading ? 'Processing...' : 'Confirm Full Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

