import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { subscribeToDeliveryUpdates } from '../services/socket';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  ShoppingBag,
  Store,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  ArrowRight,
  Filter,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

export default function AssignmentsView() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'OFFERED' | 'ACCEPTED'
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/delivery/assignments');
      if (res.success) {
        setAssignments(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
    const unsubscribe = subscribeToDeliveryUpdates((eventData) => {
      console.log('⚡ [AssignmentsView] Live delivery update:', eventData);
      fetchAssignments();
    });
    const interval = setInterval(fetchAssignments, 6000);
    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const handleAccept = async (id) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/delivery/assignments/${id}/accept`);
      if (res.success) {
        alert('Assignment accepted!');
        fetchAssignments();
        if (res.data?.order) {
          navigate(`/delivery/orders/${res.data.order}`);
        }
      }
    } catch (err) {
      alert(err.message || 'Accept failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Reason for rejecting:', 'Not in vicinity');
    if (!reason) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/delivery/assignments/${id}/reject`, { reason });
      if (res.success) {
        fetchAssignments();
      }
    } catch (err) {
      alert(err.message || 'Reject failed');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = assignments.filter((a) => {
    if (filter === 'ALL') return true;
    return a.status === filter;
  });

  return (
    <DeliveryLayout>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold text-gray-900 font-display">
              Delivery Assignments
            </h1>
            <p className="text-xs text-gray-500">Live order assignments for doorstep delivery drops</p>
          </div>
          <button
            onClick={fetchAssignments}
            className="p-1.5 text-gray-600 hover:text-maroon rounded-lg transition"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex bg-gray-200/80 p-1 rounded-xl text-xs font-bold text-gray-600 space-x-1">
          {[
            { id: 'ALL', label: 'All Tasks' },
            { id: 'OFFERED', label: 'Incoming Requests' },
            { id: 'ACCEPTED', label: 'Accepted' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`flex-1 py-1.5 rounded-lg transition ${
                filter === t.id
                  ? 'bg-white text-maroon shadow-sm'
                  : 'hover:text-gray-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Assignments List */}
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading assignments...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white p-8 md:p-12 rounded-2xl border border-dashed border-gray-200 text-center space-y-2">
            <ShoppingBag size={40} className="mx-auto text-gray-300" />
            <p className="text-sm font-bold text-gray-700">No Assignments Found</p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              When new orders are placed in your service zones, delivery requests will ring here live.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((a) => {
              const ord = a.order;
              if (!ord) return null;
              const isOffered = a.status === 'OFFERED';
              const addr = ord.deliveryAddress || {};
              return (
                <div
                  key={a._id}
                  className="bg-white rounded-2xl border border-[#F1D9DC] p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-sm text-gray-900">
                          #{ord.orderNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            isOffered
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {a.status}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#8F2638] mt-0.5 flex items-center space-x-1">
                        <MapPin size={13} />
                        <span>
                          {[addr.locality, addr.city].filter(Boolean).join(', ') || 'Doorstep Drop'}
                        </span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-md bg-[#C94C5A] text-white font-mono font-bold text-xs">
                        {addr.pincode || 'HOME'}
                      </span>
                      <p className="text-[10px] text-gray-500 mt-1">ETA: {ord.estimatedDeliveryMinutes || 35}m</p>
                    </div>
                  </div>

                  <div className="bg-[#FFF3F3] p-2.5 rounded-xl border border-[#F1D9DC] text-xs space-y-1">
                    <div className="flex items-center justify-between text-gray-700">
                      <span className="font-semibold">{ord.vendor?.kitchenName}</span>
                      <span className="font-bold text-[#8F2638]">{addr.label || 'Home'} Drop</span>
                    </div>
                    <p className="text-[11px] text-gray-500 truncate">
                      Customer: {addr.recipientName || ord.customerName || 'Customer'} • {addr.street || 'Address on file'}
                    </p>
                  </div>

                  {isOffered ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleReject(a._id)}
                        disabled={actionLoading}
                        className="py-2 rounded-xl border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 transition"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => handleAccept(a._id)}
                        disabled={actionLoading}
                        className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition"
                      >
                        Accept & Start (+₹{((ord?.pricing?.deliveryPartnerPayablePaise ?? ord?.pricing?.deliveryFeePaise ?? a.partnerEarningPaise ?? a.payoutPaise ?? 0) / 100).toFixed(2)})
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => navigate(`/delivery/orders/${ord._id}`)}
                      className="w-full py-2.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow flex items-center justify-center space-x-1.5 transition"
                    >
                      <span>Proceed to Pickup / Delivery</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}

