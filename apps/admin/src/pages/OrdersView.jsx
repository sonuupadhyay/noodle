import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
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
  Radio,
  ChefHat,
  Package,
  ShieldCheck,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  Download,
  Printer,
  Building2,
  DollarSign,
  Percent,
  History,
  Calendar,
  AlertOctagon,
  HelpCircle,
  CreditCard,
  FileText,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  RotateCcw,
  BadgeAlert,
  Flame,
  ArrowUpRight,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';

export default function OrdersView() {
  const [orders, setOrders] = useState([]);
  const [allVendors, setAllVendors] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);

  // Active Status Category (all 20 categories supported)
  const [activeCategory, setActiveCategory] = useState('ALL');

  // Search & Filter States
  const [search, setSearch] = useState('');
  const [stationFilter, setStationFilter] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [partnerFilter, setPartnerFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [dateFilterPeriod, setDateFilterPeriod] = useState('ALL');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [sortField, setSortField] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Inspector & Modal States
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [inspectorTab, setInspectorTab] = useState('dossier'); // 'dossier' | 'items' | 'vendor' | 'delivery' | 'financials' | 'timeline'
  const [revealPnr, setRevealPnr] = useState(false);
  const [revealPhone, setRevealPhone] = useState(false);

  // Reassignment & Actions States
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [partnerReassignReason, setPartnerReassignReason] = useState('Operational optimization');
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [vendorReassignReason, setVendorReassignReason] = useState('Kitchen capacity / platform reassignment');
  const [actionLoading, setActionLoading] = useState(false);

  // Modals
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Train delayed / Passenger cancellation');
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalateReason, setEscalateReason] = useState('Passenger complaint / urgent delivery coordination');

  // Status Counts across all 20 categories
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    new: 0,
    order_placed: 0,
    confirmed: 0,
    vendor_accepted: 0,
    vendor_rejected: 0,
    preparing: 0,
    cooking: 0,
    packed: 0,
    ready_for_pickup: 0,
    assigned_to_delivery_partner: 0,
    picked_up: 0,
    in_transit: 0,
    near_station: 0,
    delivered: 0,
    cancelled: 0,
    refund_pending: 0,
    refunded: 0,
    failed: 0,
    escalated: 0
  });

  const searchRef = useRef(search);
  searchRef.current = search;
  const activeCategoryRef = useRef(activeCategory);
  activeCategoryRef.current = activeCategory;

  // ESC key handler for modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showCancelModal) setShowCancelModal(false);
        else if (showEscalateModal) setShowEscalateModal(false);
        else if (selectedOrder) setSelectedOrder(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCancelModal, showEscalateModal, selectedOrder]);

  const fetchOrders = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      let queryParam = `search=${encodeURIComponent(searchRef.current || '')}`;
      if (activeCategoryRef.current && activeCategoryRef.current !== 'ALL') {
        queryParam += `&status=${activeCategoryRef.current}`;
      }
      if (stationFilter) queryParam += `&stationCode=${stationFilter}`;
      if (vendorFilter) queryParam += `&vendorId=${vendorFilter}`;
      if (partnerFilter) queryParam += `&deliveryPartnerId=${partnerFilter}`;
      if (paymentStatusFilter && paymentStatusFilter !== 'ALL') queryParam += `&paymentStatus=${paymentStatusFilter}`;

      const res = await api.get(`/admin/orders?${queryParam}`);
      if (res.success) {
        const orderList = Array.isArray(res.data) ? res.data : (res.data?.orders || []);
        setOrders(orderList);
        setSecondsAgo(0);

        // If backend returned statusCounts in data
        if (res.data?.statusCounts) {
          setStatusCounts(res.data.statusCounts);
        }
      }
    } catch (err) {
      console.error('Failed to fetch admin orders', err);
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  const fetchAuxiliaryData = async () => {
    try {
      const [partnersRes, vendorsRes, countsRes] = await Promise.all([
        api.get('/admin/delivery-partners').catch(() => ({ success: false })),
        api.get('/admin/vendors').catch(() => ({ success: false })),
        api.get('/admin/orders/summary/counts').catch(() => ({ success: false }))
      ]);

      if (partnersRes?.success && partnersRes.data) {
        setDeliveryPartners(partnersRes.data);
      }
      if (vendorsRes?.success && vendorsRes.data) {
        setAllVendors(Array.isArray(vendorsRes.data) ? vendorsRes.data : (vendorsRes.data?.vendors || []));
      }
      if (countsRes?.success && countsRes.data) {
        setStatusCounts(countsRes.data);
      }
    } catch (err) {
      console.error('Failed to fetch auxiliary data', err);
    }
  };

  useEffect(() => {
    fetchOrders(false);
    fetchAuxiliaryData();
  }, [activeCategory, stationFilter, vendorFilter, partnerFilter, paymentStatusFilter]);

  // Dual-Layer Real-Time Mechanism:
  // Layer 1: WebSocket event subscription
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeUpdates(() => {
      console.log('⚡ Order event received in OrdersView! Auto-syncing...');
      fetchOrders(true);
      fetchAuxiliaryData();
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Layer 2: Fast background silent polling (every 5 seconds)
  useEffect(() => {
    const pollTimer = setInterval(() => {
      fetchOrders(true);
    }, 5000);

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

  const clearAllFilters = () => {
    setSearch('');
    setStationFilter('');
    setVendorFilter('');
    setPartnerFilter('');
    setPaymentStatusFilter('ALL');
    setDateFilterPeriod('ALL');
    setCustomStartDate('');
    setCustomEndDate('');
    setActiveCategory('ALL');
  };

  // 1-Click Confirm Order Action (for PAYMENT_CONFIRMED)
  const handleConfirmOrder = async (orderId) => {
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/orders/${orderId}/status`, {
        status: 'PAYMENT_CONFIRMED',
        reason: 'Super Admin official manual confirmation'
      });
      if (res.success) {
        alert('Order successfully confirmed!');
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder(res.data);
        }
        fetchOrders(true);
        fetchAuxiliaryData();
      }
    } catch (err) {
      alert(err.message || 'Failed to confirm order');
    } finally {
      setActionLoading(false);
    }
  };

  // Reassign Delivery Partner
  const handleReassignDelivery = async () => {
    if (!selectedPartnerId || !selectedOrder) return;
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/orders/${selectedOrder._id}/reassign-delivery`, {
        newPartnerId: selectedPartnerId,
        reason: partnerReassignReason || 'Super Admin manual optimization'
      });
      if (res.success) {
        alert('Delivery partner reassigned successfully!');
        setSelectedOrder(res.data);
        fetchOrders(true);
        fetchAuxiliaryData();
      }
    } catch (err) {
      alert(err.message || 'Failed to reassign partner');
    } finally {
      setActionLoading(false);
    }
  };

  // Reassign Vendor Kitchen
  const handleReassignVendor = async () => {
    if (!selectedVendorId || !selectedOrder) return;
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/orders/${selectedOrder._id}/reassign-vendor`, {
        newVendorId: selectedVendorId,
        reason: vendorReassignReason || 'Super Admin operational reallocation'
      });
      if (res.success) {
        alert('Vendor kitchen reassigned successfully!');
        setSelectedOrder(res.data);
        fetchOrders(true);
        fetchAuxiliaryData();
      }
    } catch (err) {
      alert(err.message || 'Failed to reassign vendor kitchen');
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel Order & Issue Full Refund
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
        fetchOrders(true);
        fetchAuxiliaryData();
      }
    } catch (err) {
      alert(err.message || 'Cancellation/refund failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Escalate Order
  const handleEscalateOrder = async () => {
    if (!selectedOrder) return;
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/orders/${selectedOrder._id}/escalate`, {
        reason: escalateReason || 'Grievance / priority operational coordination'
      });
      if (res.success) {
        alert('Order has been escalated for priority resolution!');
        setShowEscalateModal(false);
        setSelectedOrder(res.data);
        fetchOrders(true);
        fetchAuxiliaryData();
      }
    } catch (err) {
      alert(err.message || 'Escalation failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Client-Side Period Date Filtering fallback
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // Date filtering
      if (dateFilterPeriod !== 'ALL') {
        const orderDate = new Date(o.createdAt);
        const now = new Date();
        if (dateFilterPeriod === 'TODAY') {
          if (orderDate.toDateString() !== now.toDateString()) return false;
        } else if (dateFilterPeriod === 'YESTERDAY') {
          const yest = new Date(now);
          yest.setDate(now.getDate() - 1);
          if (orderDate.toDateString() !== yest.toDateString()) return false;
        } else if (dateFilterPeriod === 'LAST_7_DAYS') {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (orderDate < weekAgo || orderDate > now) return false;
        } else if (dateFilterPeriod === 'THIS_MONTH') {
          if (orderDate.getMonth() !== now.getMonth() || orderDate.getFullYear() !== now.getFullYear()) return false;
        } else if (dateFilterPeriod === 'CUSTOM') {
          if (customStartDate && new Date(customStartDate) > orderDate) return false;
          if (customEndDate && new Date(customEndDate + 'T23:59:59') < orderDate) return false;
        }
      }

      // Station code filter
      if (stationFilter && o.deliveryStationCode !== stationFilter.toUpperCase()) return false;

      // Vendor filter
      if (vendorFilter) {
        const vId = o.vendor?._id ? String(o.vendor._id) : String(o.vendor || '');
        if (vId !== vendorFilter) return false;
      }

      // Partner filter
      if (partnerFilter) {
        const pId = o.deliveryPartner?._id ? String(o.deliveryPartner._id) : String(o.deliveryPartner || '');
        if (pId !== partnerFilter) return false;
      }

      // Payment Status filter
      if (paymentStatusFilter !== 'ALL' && o.paymentStatus !== paymentStatusFilter) return false;

      return true;
    });
  }, [orders, dateFilterPeriod, customStartDate, customEndDate, stationFilter, vendorFilter, partnerFilter, paymentStatusFilter]);

  // Status Badge Class Lookup
  const getStatusBadge = (status) => {
    const badges = {
      ORDER_PLACED: 'bg-blue-50 text-blue-700 border-blue-200',
      PAYMENT_PENDING: 'bg-slate-100 text-slate-700 border-slate-300',
      PAYMENT_CONFIRMED: 'bg-purple-100 text-purple-800 border-purple-300 font-bold',
      CONFIRMED: 'bg-purple-100 text-purple-800 border-purple-300 font-bold',
      VENDOR_ACCEPTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      VENDOR_REJECTED: 'bg-red-50 text-red-700 border-red-200',
      PREPARING: 'bg-amber-50 text-amber-700 border-amber-200',
      COOKING: 'bg-amber-100 text-amber-800 border-amber-300 font-bold',
      PACKED: 'bg-yellow-100 text-yellow-900 border-yellow-300 font-bold',
      READY_FOR_PICKUP: 'bg-orange-100 text-orange-800 border-orange-300 font-bold',
      ASSIGNED_TO_DELIVERY_PARTNER: 'bg-sky-100 text-sky-800 border-sky-300 font-bold',
      PICKED_UP: 'bg-teal-50 text-teal-700 border-teal-200',
      IN_TRANSIT: 'bg-cyan-100 text-cyan-800 border-cyan-300 font-bold',
      ARRIVED_AT_STATION: 'bg-blue-100 text-blue-900 border-blue-300 font-bold',
      DELIVERED: 'bg-green-100 text-green-800 border-green-300 font-bold',
      CANCELLED: 'bg-red-100 text-red-800 border-red-300 font-bold',
      REFUND_INITIATED: 'bg-rose-100 text-rose-800 border-rose-300',
      REFUND_PENDING: 'bg-rose-100 text-rose-800 border-rose-300',
      REFUNDED: 'bg-gray-100 text-gray-800 border-gray-300 font-bold',
      DELIVERY_FAILED: 'bg-red-200 text-red-900 border-red-400 font-bold',
      FAILED: 'bg-red-200 text-red-900 border-red-400 font-bold',
      ESCALATED: 'bg-rose-600 text-white font-bold border-rose-700 shadow-xs'
    };
    return badges[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  // Helper to format date
  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
  };

  // Helper for masking PNR & Mobile
  const maskString = (str, reveal = false, visibleEnd = 3) => {
    if (!str) return '—';
    if (reveal) return str;
    if (str.length <= 4) return '••••';
    return str.slice(0, 2) + '••••••' + str.slice(-visibleEnd);
  };

  // 20 Standard Status Categories Configuration
  const categoriesConfig = [
    { id: 'ALL', label: '1. All Orders', count: statusCounts.all, color: 'text-gray-900' },
    { id: 'NEW', label: '2. New Orders', count: statusCounts.new, color: 'text-blue-700' },
    { id: 'ORDER_PLACED', label: '3. Order Placed', count: statusCounts.order_placed, color: 'text-blue-600' },
    { id: 'CONFIRMED', label: '4. Confirmed Orders', count: statusCounts.confirmed, color: 'text-purple-700', isCritical: true },
    { id: 'VENDOR_ACCEPTED', label: '5. Vendor Accepted', count: statusCounts.vendor_accepted, color: 'text-indigo-700' },
    { id: 'VENDOR_REJECTED', label: '6. Vendor Rejected', count: statusCounts.vendor_rejected, color: 'text-red-600' },
    { id: 'PREPARING', label: '7. Preparing', count: statusCounts.preparing, color: 'text-amber-700' },
    { id: 'COOKING', label: '8. Cooking', count: statusCounts.cooking, color: 'text-amber-800' },
    { id: 'PACKED', label: '9. Packed', count: statusCounts.packed, color: 'text-yellow-800' },
    { id: 'READY_FOR_PICKUP', label: '10. Ready for Pickup', count: statusCounts.ready_for_pickup, color: 'text-orange-700' },
    { id: 'ASSIGNED_TO_DELIVERY_PARTNER', label: '11. Assigned Partner', count: statusCounts.assigned_to_delivery_partner, color: 'text-sky-700' },
    { id: 'PICKED_UP', label: '12. Picked Up', count: statusCounts.picked_up, color: 'text-teal-700' },
    { id: 'IN_TRANSIT', label: '13. In Transit', count: statusCounts.in_transit, color: 'text-cyan-700' },
    { id: 'ARRIVED_AT_STATION', label: '14. Near Station', count: statusCounts.near_station, color: 'text-blue-800' },
    { id: 'DELIVERED', label: '15. Delivered', count: statusCounts.delivered, color: 'text-green-700' },
    { id: 'CANCELLED', label: '16. Cancelled', count: statusCounts.cancelled, color: 'text-red-700' },
    { id: 'REFUND_PENDING', label: '17. Refund Pending', count: statusCounts.refund_pending, color: 'text-rose-700' },
    { id: 'REFUNDED', label: '18. Refunded', count: statusCounts.refunded, color: 'text-slate-700' },
    { id: 'FAILED', label: '19. Failed', count: statusCounts.failed, color: 'text-red-800' },
    { id: 'ESCALATED', label: '20. Escalated', count: statusCounts.escalated, color: 'text-rose-800' }
  ];

  // Eligible vendors for reassignment to this order's station
  const eligibleVendorsForOrder = useMemo(() => {
    if (!selectedOrder) return [];
    const station = (selectedOrder.deliveryStationCode || '').toUpperCase();
    return allVendors.filter((v) => {
      if (v.status !== 'APPROVED') return false;
      if (!v.deliveryStations || v.deliveryStations.length === 0) return true;
      return v.deliveryStations.some((s) => s.toUpperCase() === station);
    });
  }, [selectedOrder, allVendors]);

  return (
    <div className="space-y-6 pb-12">
      {/* --------------------------------------------------------------------- */}
      {/* 1. TITLE & TOP ACTION BAR                                              */}
      {/* --------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h1 className="text-xl font-bold font-display text-maroon">Railway Food Order Operations ERP</h1>
            <div className="inline-flex items-center space-x-2 bg-emerald-50 border border-emerald-300 text-emerald-800 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
              </span>
              <span>LIVE OPERATIONAL FEED</span>
              <span className="text-[10px] text-emerald-700 font-medium">
                • {secondsAgo <= 1 ? 'Just now' : `${secondsAgo}s ago`}
              </span>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Real-time multi-station order state machine, kitchen cooking timers, runner tracking & grievance resolutions
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
              showAdvancedFilters ? 'bg-maroon text-white border-maroon' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Filter size={14} />
            <span>Advanced Filters</span>
          </button>

          <button
            onClick={() => fetchOrders(false)}
            disabled={isRefreshing}
            className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-white border border-gray-300 text-xs font-bold text-gray-800 rounded-xl hover:bg-gray-50 shadow-xs transition"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-maroon' : 'text-gray-600'} />
            <span>Refresh Feed</span>
          </button>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 2. TOP SUMMARY METRICS                                                 */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => setActiveCategory('ALL')}
          className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs cursor-pointer hover:border-gray-400 transition"
        >
          <div className="flex items-center justify-between text-gray-500 text-[11px] font-semibold uppercase">
            <span>Total Orders</span>
            <ShoppingBag size={15} className="text-gray-500" />
          </div>
          <p className="text-xl font-black text-gray-900 font-mono mt-1">{statusCounts.all}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">All station dispatches</p>
        </div>

        {/* CRITICAL CARD: CONFIRMED ORDERS */}
        <div
          onClick={() => setActiveCategory('CONFIRMED')}
          className={`p-3.5 rounded-2xl border-2 shadow-xs cursor-pointer transition ${
            activeCategory === 'CONFIRMED'
              ? 'bg-purple-100/70 border-purple-600'
              : 'bg-white border-purple-200 hover:border-purple-400'
          }`}
        >
          <div className="flex items-center justify-between text-purple-800 text-[11px] font-bold uppercase">
            <span>4. Confirmed</span>
            <CheckCircle2 size={16} className="text-purple-700" />
          </div>
          <p className="text-xl font-black text-purple-900 font-mono mt-1">{statusCounts.confirmed}</p>
          <p className="text-[10px] text-purple-700 font-semibold mt-0.5">Paid & Verified Orders</p>
        </div>

        <div
          onClick={() => setActiveCategory('PREPARING')}
          className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs cursor-pointer hover:border-amber-400 transition"
        >
          <div className="flex items-center justify-between text-amber-700 text-[11px] font-semibold uppercase">
            <span>Cooking / Prep</span>
            <ChefHat size={15} className="text-amber-600" />
          </div>
          <p className="text-xl font-black text-amber-800 font-mono mt-1">{statusCounts.preparing + statusCounts.cooking}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Kitchen active pans</p>
        </div>

        <div
          onClick={() => setActiveCategory('IN_TRANSIT')}
          className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs cursor-pointer hover:border-cyan-400 transition"
        >
          <div className="flex items-center justify-between text-cyan-800 text-[11px] font-semibold uppercase">
            <span>Out for Delivery</span>
            <Truck size={15} className="text-cyan-700" />
          </div>
          <p className="text-xl font-black text-cyan-900 font-mono mt-1">{statusCounts.picked_up + statusCounts.in_transit + statusCounts.near_station}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Runner platform transit</p>
        </div>

        <div
          onClick={() => setActiveCategory('DELIVERED')}
          className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs cursor-pointer hover:border-emerald-400 transition"
        >
          <div className="flex items-center justify-between text-emerald-700 text-[11px] font-semibold uppercase">
            <span>Delivered</span>
            <Check size={16} className="text-emerald-600" />
          </div>
          <p className="text-xl font-black text-emerald-800 font-mono mt-1">{statusCounts.delivered}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">OTP verified meals</p>
        </div>

        <div
          onClick={() => setActiveCategory('CANCELLED')}
          className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-xs cursor-pointer hover:border-red-400 transition"
        >
          <div className="flex items-center justify-between text-red-700 text-[11px] font-semibold uppercase">
            <span>Cancelled / Issues</span>
            <AlertTriangle size={15} className="text-red-600" />
          </div>
          <p className="text-xl font-black text-red-800 font-mono mt-1">{statusCounts.cancelled + statusCounts.refunded}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Reconciled / refunded</p>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 3. 20 ORDER STATUS CATEGORIES BAR                                      */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-2 sm:p-2.5">
        <div className="flex items-center justify-between pb-1.5 px-2 border-b border-gray-100">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Lifecycle State Categories (Click to filter live table)
          </span>
          <span className="text-[11px] text-maroon font-bold">
            Showing: {categoriesConfig.find((c) => c.id === activeCategory)?.label || activeCategory}
          </span>
        </div>

        <div className="flex items-center space-x-1.5 overflow-x-auto pt-2 pb-1 scrollbar-thin">
          {categoriesConfig.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shrink-0 ${
                  isActive
                    ? 'bg-maroon text-white shadow-xs'
                    : cat.isCritical
                    ? 'bg-purple-50 text-purple-900 border border-purple-300 hover:bg-purple-100'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-gray-900 font-bold border border-gray-200'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 4. SEARCH & ADVANCED FILTERS BAR                                       */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 space-y-3">
        {/* Main Search Row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
            <Search size={15} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order No, PNR, Train, Passenger, Phone, Stn..."
              className="w-full pl-9 pr-8 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  fetchOrders(false);
                }}
                className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </form>

          {/* Period Filter Pills */}
          <div className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto">
            {[
              { id: 'ALL', label: 'All Dates' },
              { id: 'TODAY', label: 'Today' },
              { id: 'YESTERDAY', label: 'Yesterday' },
              { id: 'LAST_7_DAYS', label: 'Last 7 Days' },
              { id: 'THIS_MONTH', label: 'This Month' },
              { id: 'CUSTOM', label: 'Custom' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setDateFilterPeriod(p.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition shrink-0 ${
                  dateFilterPeriod === p.id
                    ? 'bg-saffron text-maroon font-black shadow-2xs'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                }`}
              >
                {p.label}
              </button>
            ))}

            {(search || stationFilter || vendorFilter || partnerFilter || paymentStatusFilter !== 'ALL' || dateFilterPeriod !== 'ALL' || activeCategory !== 'ALL') && (
              <button
                onClick={clearAllFilters}
                className="px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition shrink-0 ml-1"
                title="Reset all filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Custom Date Pickers */}
        {dateFilterPeriod === 'CUSTOM' && (
          <div className="flex items-center space-x-2 pt-2 border-t text-xs">
            <span className="text-gray-500 font-semibold">Start:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="p-1.5 border border-gray-300 rounded-lg text-xs"
            />
            <span className="text-gray-500 font-semibold ml-2">End:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="p-1.5 border border-gray-300 rounded-lg text-xs"
            />
          </div>
        )}

        {/* Advanced Filters Expandable Drawer */}
        {showAdvancedFilters && (
          <div className="pt-3 border-t grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs animate-in fade-in duration-150">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                Station Code
              </label>
              <input
                type="text"
                placeholder="e.g. BPL, NDLS, KOTA..."
                value={stationFilter}
                onChange={(e) => setStationFilter(e.target.value.toUpperCase())}
                className="w-full p-2 border border-gray-300 rounded-lg text-xs uppercase"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                Assigned Kitchen Vendor
              </label>
              <select
                value={vendorFilter}
                onChange={(e) => setVendorFilter(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-xs bg-white"
              >
                <option value="">All Approved Kitchens</option>
                {allVendors.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.kitchenName} ({v.address?.city || 'Delhi'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                Assigned Delivery Partner
              </label>
              <select
                value={partnerFilter}
                onChange={(e) => setPartnerFilter(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-xs bg-white"
              >
                <option value="">All Delivery Partners</option>
                {deliveryPartners.map((dp) => (
                  <option key={dp._id} value={dp._id}>
                    {dp.fullName} ({dp.isOnline ? 'Online' : 'Offline'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                Payment Status
              </label>
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg text-xs bg-white"
              >
                <option value="ALL">All Payment States</option>
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* 5. ORDERS OPERATIONS TABLE                                             */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-3.5 bg-gray-50/70 border-b flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-gray-800">Operational Order Queue</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700 font-mono">
              {filteredOrders.length} records
            </span>
          </div>
          <span className="text-[11px] text-gray-400">
            Real-time double-entry settlement sync active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/50 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Order ID & Date</th>
                <th className="py-3 px-4">Passenger & Seat</th>
                <th className="py-3 px-4">Train & Station</th>
                <th className="py-3 px-4">Assigned Kitchen</th>
                <th className="py-3 px-4">Delivery Partner</th>
                <th className="py-3 px-4 text-right">Amount (₹)</th>
                <th className="py-3 px-4 text-center">Live Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-gray-400">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-maroon" />
                    <span>Loading real-time order feed...</span>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-gray-500">
                    <ShoppingBag size={36} className="mx-auto text-gray-300 mb-2" />
                    <p className="font-bold text-gray-800 text-sm">No Orders in this Category</p>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                      No matching orders found for "{categoriesConfig.find((c) => c.id === activeCategory)?.label || activeCategory}". Try selecting another category or clearing filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const subtotal = ((ord.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2);
                  const total = ((ord.pricing?.totalPayablePaise || 0) / 100).toFixed(2);
                  const isConfirmed = ord.orderStatus === 'PAYMENT_CONFIRMED';
                  const isPlaced = ord.orderStatus === 'ORDER_PLACED';

                  return (
                    <tr key={ord._id} className="hover:bg-gray-50/80 transition">
                      {/* Order ID & Date */}
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-gray-900">{ord.orderNumber}</p>
                        <p className="text-[10px] text-gray-400">{formatDate(ord.createdAt)}</p>
                      </td>

                      {/* Passenger & Seat */}
                      <td className="py-3 px-4">
                        <p className="font-bold text-gray-900">{ord.passengerName}</p>
                        <p className="text-[11px] text-maroon font-semibold">
                          Coach {ord.coach} • Seat {ord.seat}
                        </p>
                        <p className="text-[10px] text-gray-400 font-mono">
                          {maskString(ord.passengerPhone, false, 2)}
                        </p>
                      </td>

                      {/* Train & Station */}
                      <td className="py-3 px-4">
                        <p className="font-semibold text-railBlue">{ord.trainNumber} - {ord.trainName}</p>
                        <p className="text-[11px] text-gray-700">
                          Stn: <span className="font-bold text-gray-900">{ord.deliveryStationCode}</span>
                          {ord.expectedArrival && ` (ETA: ${ord.expectedArrival})`}
                        </p>
                        {ord.currentDelayMinutes > 0 && (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 inline-block mt-0.5">
                            +{ord.currentDelayMinutes}m delay
                          </span>
                        )}
                      </td>

                      {/* Assigned Kitchen */}
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-800">
                          {ord.vendor?.kitchenName || 'Jain Kitchen'}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {ord.items?.length || 1} Pure Satvik items
                        </p>
                      </td>

                      {/* Delivery Partner */}
                      <td className="py-3 px-4">
                        {ord.deliveryPartner ? (
                          <div>
                            <p className="font-medium text-gray-900">{ord.deliveryPartner.fullName}</p>
                            <span className="text-[10px] text-emerald-700 font-semibold">
                              {ord.deliveryPartner.isOnline ? 'Online' : 'Assigned'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-400 italic">Not yet assigned</span>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 text-right font-mono">
                        <p className="font-bold text-gray-900 text-sm">₹{total}</p>
                        <span
                          className={`text-[9px] font-bold uppercase ${
                            ord.paymentStatus === 'PAID' ? 'text-green-700' : 'text-amber-700'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>

                      {/* Live Status */}
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] border ${getStatusBadge(ord.orderStatus)}`}>
                          {ord.orderStatus.replace(/_/g, ' ')}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          {isPlaced && (
                            <button
                              onClick={() => handleConfirmOrder(ord._id)}
                              disabled={actionLoading}
                              className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[11px] font-bold shadow-2xs transition"
                              title="1-Click Confirm Order"
                            >
                              Confirm
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedOrder(ord);
                              setInspectorTab('dossier');
                              setRevealPnr(false);
                              setRevealPhone(false);
                            }}
                            className="px-2.5 py-1 bg-maroon/10 hover:bg-maroon hover:text-white text-maroon rounded-lg text-xs font-bold transition flex items-center space-x-1"
                          >
                            <Eye size={12} />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 6. ORDER INSPECTOR FULL SCREEN WORKSPACE (MOUNTED VIA PORTAL TO BODY) */}
      {/* ===================================================================== */}
      {selectedOrder &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[99999] bg-[#F8F9FA] flex flex-col overflow-hidden m-0 p-0 animate-in fade-in duration-150">
            {/* Full Screen Top Navigation Bar */}
            <div className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between shadow-xs shrink-0">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-maroon text-white font-bold shadow-xs">
                  <ShoppingBag size={22} />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-lg text-gray-900 font-display">
                      Order Details: {selectedOrder.orderNumber}
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadge(selectedOrder.orderStatus)}`}>
                      {selectedOrder.orderStatus}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cream text-maroon border border-saffron/40">
                      Full Screen Workspace
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Booked on <strong>{formatDate(selectedOrder.createdAt)}</strong> • Payment: <strong className="text-green-700">{selectedOrder.paymentStatus}</strong> • Station: <strong className="text-maroon">{selectedOrder.deliveryStationCode}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition text-xs font-bold flex items-center space-x-1.5"
                  title="Print KOT / Passenger Receipt"
                >
                  <Printer size={15} />
                  <span>Print Order / KOT</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-100 flex items-center space-x-1.5 text-xs transition"
                  title="Close (ESC)"
                >
                  <X size={15} />
                  <span>Close (ESC)</span>
                </button>
              </div>
            </div>

            {/* Navigation Tabs Bar */}
            <div className="bg-white border-b border-gray-200 px-6 py-2.5 flex items-center space-x-1 shrink-0 overflow-x-auto text-xs">
              {[
                { id: 'dossier', label: 'Passenger & Journey', icon: User },
                { id: 'items', label: 'Food Package Items', icon: Package },
                { id: 'vendor', label: 'Kitchen Vendor', icon: Building2 },
                { id: 'delivery', label: 'Delivery Runner', icon: Truck },
                { id: 'financials', label: 'Financial Ledger', icon: DollarSign },
                { id: 'timeline', label: 'Lifecycle Timeline', icon: History }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setInspectorTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl font-bold flex items-center space-x-1.5 transition shrink-0 ${
                      inspectorTab === t.id
                        ? 'bg-maroon text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Full Screen Scrollable Content Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8">
              <div className="max-w-6xl mx-auto space-y-6">
                {/* TAB 1: PASSENGER & JOURNEY DOSSIER */}
                {inspectorTab === 'dossier' && (
                  <div className="space-y-5 text-xs">
                    {/* PNR & Train Header Box */}
                    <div className="bg-cream/60 p-5 rounded-2xl border border-saffron/30 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-maroon text-xs uppercase tracking-wider flex items-center space-x-1.5">
                          <Train size={15} />
                          <span>Railway Booking Intelligence</span>
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-500 text-[11px]">PNR Number:</span>
                          <span className="font-mono font-bold text-gray-900 bg-white px-2.5 py-1 rounded border border-saffron/30 text-xs">
                            {maskString(selectedOrder.pnrNumber, revealPnr, 3)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRevealPnr(!revealPnr)}
                            className="text-[11px] font-bold text-railBlue hover:underline"
                          >
                            {revealPnr ? 'Mask' : 'Reveal'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-saffron/20">
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold">Train Info</span>
                          <strong className="text-gray-900 text-sm">{selectedOrder.trainNumber} - {selectedOrder.trainName}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold">Delivery Station</span>
                          <strong className="text-maroon font-bold text-sm">
                            {selectedOrder.deliveryStationCode} ({selectedOrder.deliveryStationName || selectedOrder.deliveryStationCode})
                          </strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold">Platform ETA</span>
                          <strong className="text-gray-900 text-sm">{selectedOrder.expectedArrival || 'On Schedule'}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold">Current Delay</span>
                          <span className={`font-bold text-sm ${selectedOrder.currentDelayMinutes > 0 ? 'text-amber-700' : 'text-green-700'}`}>
                            {selectedOrder.currentDelayMinutes > 0 ? `+${selectedOrder.currentDelayMinutes} mins late` : '0 mins (On Time)'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Passenger Seat Location */}
                    <div className="p-5 bg-white rounded-2xl border border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-xs">
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Passenger Name</span>
                        <strong className="text-gray-900 text-sm">{selectedOrder.passengerName}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Berth Location</span>
                        <strong className="text-emerald-800 text-sm font-bold">
                          Coach {selectedOrder.coach} • Seat {selectedOrder.seat}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Phone Number</span>
                        <div className="flex items-center space-x-1.5 mt-0.5">
                          <strong className="text-gray-900 font-mono text-sm">
                            {maskString(selectedOrder.passengerPhone, revealPhone, 2)}
                          </strong>
                          <button
                            type="button"
                            onClick={() => setRevealPhone(!revealPhone)}
                            className="text-[11px] font-bold text-railBlue hover:underline"
                          >
                            {revealPhone ? 'Mask' : 'Reveal'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Instructions */}
                    {selectedOrder.deliveryNotes && (
                      <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-xs shadow-xs">
                        <strong>Passenger Instructions:</strong> {selectedOrder.deliveryNotes}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: FOOD PACKAGE ITEMS */}
                {inspectorTab === 'items' && (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Satvik Ahimsa Pure Jain Preparation</span>
                      <span className="text-green-700 font-bold">100% No Onion, No Garlic, Zero Root Veg</span>
                    </div>

                    <div className="space-y-2 border border-gray-200 rounded-2xl p-6 bg-white shadow-xs">
                      {selectedOrder.items?.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center py-3 border-b last:border-b-0 border-gray-100">
                          <div>
                            <p className="font-bold text-gray-900 text-sm">{item.name} × {item.quantity}</p>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="px-2 py-0.5 bg-green-100 text-green-800 font-bold text-[10px] rounded">
                                Pure Jain
                              </span>
                              {item.specialInstructions && (
                                <span className="text-xs text-gray-500 italic">"{item.specialInstructions}"</span>
                              )}
                            </div>
                          </div>
                          <span className="font-bold font-mono text-gray-900 text-base">
                            ₹{((item.subtotalPaise || (item.pricePaise * item.quantity)) / 100).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 3: KITCHEN VENDOR & REASSIGNMENT */}
                {inspectorTab === 'vendor' && (
                  <div className="space-y-5 text-xs">
                    <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-3">
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">Current Assigned Kitchen</span>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-gray-900 text-base">
                            {selectedOrder.vendor?.kitchenName || 'Jain Kitchen'}
                          </h4>
                          <p className="text-gray-600 text-xs mt-1">Owner: <strong>{selectedOrder.vendor?.ownerName || 'Verified Partner'}</strong> • Phone: <strong>{selectedOrder.vendor?.phone || 'N/A'}</strong></p>
                          <p className="text-[11px] text-gray-400 mt-1">FSSAI Lic: {selectedOrder.vendor?.fssaiNumber || '22419098765432'}</p>
                        </div>
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-bold text-xs">
                          APPROVED KITCHEN
                        </span>
                      </div>
                    </div>

                    {/* Reassign Vendor Panel */}
                    <div className="p-5 bg-cream/50 rounded-2xl border border-saffron/30 shadow-xs space-y-4">
                      <h4 className="font-bold text-maroon text-xs uppercase flex items-center space-x-1.5">
                        <RotateCcw size={15} />
                        <span>Safe Vendor Reassignment (Station: {selectedOrder.deliveryStationCode})</span>
                      </h4>
                      <p className="text-xs text-gray-500">
                        Reassignment is only permitted prior to food packaging. All eligible kitchens servicing station {selectedOrder.deliveryStationCode} are listed.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">
                            Select Alternative Kitchen
                          </label>
                          <select
                            value={selectedVendorId}
                            onChange={(e) => setSelectedVendorId(e.target.value)}
                            className="w-full p-2.5 border rounded-xl text-xs bg-white"
                          >
                            <option value="">-- Choose Approved Kitchen --</option>
                            {eligibleVendorsForOrder.map((v) => (
                              <option key={v._id} value={v._id}>
                                {v.kitchenName} ({v.address?.city || 'Delhi'})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">
                            Reassignment Reason *
                          </label>
                          <input
                            type="text"
                            value={vendorReassignReason}
                            onChange={(e) => setVendorReassignReason(e.target.value)}
                            placeholder="e.g. Kitchen overflow, prep delay..."
                            className="w-full p-2.5 border rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={actionLoading || !selectedVendorId}
                        onClick={handleReassignVendor}
                        className="px-5 py-2.5 bg-maroon text-white font-bold rounded-xl text-xs shadow-xs hover:bg-red-950 transition disabled:opacity-50"
                      >
                        {actionLoading ? 'Reassigning...' : 'Confirm Kitchen Reassignment'}
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 4: DELIVERY RUNNER & LOGISTICS */}
                {inspectorTab === 'delivery' && (
                  <div className="space-y-5 text-xs">
                    <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-200 shadow-xs space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold">Assigned Runner</span>
                          <h4 className="font-bold text-gray-900 text-base mt-0.5">
                            {selectedOrder.deliveryPartner?.fullName || 'Not yet assigned'}
                          </h4>
                          <p className="text-gray-600 text-xs mt-1">Phone: <strong>{selectedOrder.deliveryPartner?.user?.phone || 'Direct Runner Network'}</strong></p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block uppercase font-bold">Delivery OTP</span>
                          <span className="font-mono font-bold text-emerald-800 text-base bg-white px-3 py-1 rounded-xl border border-emerald-300 inline-block mt-0.5">
                            {selectedOrder.deliveryOTP?.devDisplayOtp || '••••'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Reassign Runner Panel */}
                    <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4">
                      <h4 className="font-bold text-gray-900 text-xs uppercase flex items-center space-x-1.5">
                        <Truck size={15} className="text-railBlue" />
                        <span>Reassign Railway Platform Delivery Partner</span>
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">
                            Select Delivery Partner
                          </label>
                          <select
                            value={selectedPartnerId}
                            onChange={(e) => setSelectedPartnerId(e.target.value)}
                            className="w-full p-2.5 border rounded-xl text-xs bg-white"
                          >
                            <option value="">-- Choose Platform Partner --</option>
                            {deliveryPartners.map((dp) => (
                              <option key={dp._id} value={dp._id}>
                                {dp.fullName} ({dp.isOnline ? 'Online' : 'Offline'})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">
                            Reassignment Reason *
                          </label>
                          <input
                            type="text"
                            value={partnerReassignReason}
                            onChange={(e) => setPartnerReassignReason(e.target.value)}
                            placeholder="e.g. Platform runner delay..."
                            className="w-full p-2.5 border rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={actionLoading || !selectedPartnerId}
                        onClick={handleReassignDelivery}
                        className="px-5 py-2.5 bg-railBlue text-white font-bold rounded-xl text-xs shadow-xs hover:bg-sky-700 transition disabled:opacity-50"
                      >
                        {actionLoading ? 'Updating Runner...' : 'Confirm Partner Reassignment'}
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 5: FINANCIAL LEDGER BREAKDOWN */}
                {inspectorTab === 'financials' && (
                  <div className="space-y-5 text-xs">
                    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 font-mono">
                      <h4 className="font-bold text-gray-800 text-xs font-sans uppercase">
                        Double-Entry Settlement Formula
                      </h4>
                      <div className="space-y-2.5 divide-y divide-gray-100 text-gray-700 text-sm">
                        <div className="flex justify-between pt-1">
                          <span className="font-sans">Eligible Food Subtotal:</span>
                          <strong className="text-gray-900">₹{((selectedOrder.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2)}</strong>
                        </div>
                        <div className="flex justify-between pt-2">
                          <span className="font-sans">Platform Commission ({selectedOrder.pricing?.platformCommissionPercent ?? 20}%):</span>
                          <strong className="text-red-600">-₹{((selectedOrder.pricing?.platformCommissionPaise || 0) / 100).toFixed(2)}</strong>
                        </div>
                        <div className="flex justify-between pt-2">
                          <span className="font-sans">Vendor Kitchen Net Share:</span>
                          <strong className="text-emerald-800 font-bold">₹{((selectedOrder.pricing?.vendorPayablePaise || 0) / 100).toFixed(2)}</strong>
                        </div>
                        <div className="flex justify-between pt-2">
                          <span className="font-sans">Delivery Runner Fee:</span>
                          <span>₹{((selectedOrder.pricing?.deliveryFeePaise || 5000) / 100).toFixed(2)}</span>
                        </div>
                        {Boolean(selectedOrder.pricing?.platformFeePaise) && (
                          <div className="flex justify-between pt-2">
                            <span className="font-sans">Platform Handling Fee:</span>
                            <span>₹{((selectedOrder.pricing?.platformFeePaise || 0) / 100).toFixed(2)}</span>
                          </div>
                        )}
                        {Boolean(selectedOrder.pricing?.taxPaise) && (
                          <div className="flex justify-between pt-2">
                            <span className="font-sans">Applicable Taxes (GST):</span>
                            <span>₹{((selectedOrder.pricing?.taxPaise || 0) / 100).toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-3 border-t font-bold text-base text-maroon font-sans">
                          <span>Total Paid by Passenger:</span>
                          <span className="font-mono text-lg font-black">₹{((selectedOrder.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Payment Info */}
                    <div className="p-5 bg-slate-50 rounded-2xl border border-gray-200 shadow-xs text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Payment Gateway:</span>
                        <span className="font-bold text-gray-800">{selectedOrder.payment?.gateway || 'RAZORPAY_PREPAID'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Transaction ID:</span>
                        <span className="font-mono text-gray-800">{selectedOrder.payment?.transactionId || 'TXN-ONLINE-VERIFIED'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Settlement Batch:</span>
                        <span className="font-mono text-emerald-800 font-bold">{selectedOrder.vendorSettlementStatus || 'PENDING'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 6: LIFECYCLE TIMELINE */}
                {inspectorTab === 'timeline' && (
                  <div className="space-y-4 text-xs">
                    <h4 className="font-bold text-gray-800 uppercase text-xs">Chronological Order Audit Events</h4>
                    <div className="border border-gray-200 rounded-2xl p-6 bg-white shadow-xs space-y-4">
                      {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 ? (
                        selectedOrder.statusHistory.map((h, idx) => (
                          <div key={idx} className="flex items-start space-x-3 text-xs pb-3 border-b border-gray-100 last:border-b-0 last:pb-0">
                            <div className="w-2.5 h-2.5 rounded-full bg-maroon mt-1 shrink-0" />
                            <div className="flex-1">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-gray-900 text-sm">{h.status}</span>
                                <span className="text-[11px] text-gray-400">{formatDate(h.timestamp)}</span>
                              </div>
                              <p className="text-xs text-gray-500 mt-0.5">Changed By: <strong>{h.changedBy || 'SYSTEM'}</strong> {h.note && `• Note: "${h.note}"`}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-400 italic">No timeline events recorded.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Bottom Action Footer */}
            <div className="bg-white border-t border-gray-200 px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg shrink-0">
              <div className="flex items-center space-x-2">
                {selectedOrder.orderStatus === 'ORDER_PLACED' && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleConfirmOrder(selectedOrder._id)}
                    className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs transition flex items-center space-x-1.5 shadow-xs"
                  >
                    <Check size={14} />
                    <span>Confirm Order</span>
                  </button>
                )}

                {!['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(selectedOrder.orderStatus) && (
                  <button
                    type="button"
                    onClick={() => setShowEscalateModal(true)}
                    className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-xl text-xs transition flex items-center space-x-1.5 border border-amber-200"
                  >
                    <AlertOctagon size={14} />
                    <span>Escalate</span>
                  </button>
                )}

                {['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'VENDOR_ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP'].includes(selectedOrder.orderStatus) && (
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(true)}
                    className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-xl text-xs transition flex items-center space-x-1.5 border border-red-200"
                  >
                    <XCircle size={14} />
                    <span>Cancel & Refund</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold text-xs transition"
              >
                Close Inspector
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* ===================================================================== */}
      {/* 7. CANCEL & FULL REFUND MODAL (VIA PORTAL)                            */}
      {/* ===================================================================== */}
      {showCancelModal && selectedOrder &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[100000] bg-black/80 flex items-center justify-center p-4 m-0 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-gray-200 text-xs">
              <h3 className="text-base font-bold text-red-800 border-b pb-2 flex items-center space-x-2">
                <AlertTriangle size={18} />
                <span>Confirm Order Cancellation & Full Refund</span>
              </h3>

              <div className="space-y-2 text-gray-600">
                <p>Are you sure you want to cancel Order <strong>#{selectedOrder.orderNumber}</strong>?</p>
                <p>Train: <strong>{selectedOrder.trainNumber} - {selectedOrder.trainName}</strong></p>
                <p>Passenger: <strong>{selectedOrder.passengerName}</strong></p>
                <p>
                  Refund Amount: <strong className="text-green-700 font-mono text-sm">₹{((selectedOrder.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</strong> (100% full passenger refund)
                </p>
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-gray-700 uppercase text-[10px]">Cancellation & Audit Reason *</label>
                <textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs focus:ring-1 focus:ring-maroon"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleCancelAndRefund}
                  className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl transition"
                >
                  {actionLoading ? 'Processing...' : 'Confirm Full Refund'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ===================================================================== */}
      {/* 8. ESCALATE ORDER MODAL (VIA PORTAL)                                  */}
      {/* ===================================================================== */}
      {showEscalateModal && selectedOrder &&
        createPortal(
          <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 w-screen h-screen z-[100000] bg-black/80 flex items-center justify-center p-4 m-0 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-gray-200 text-xs">
              <h3 className="text-base font-bold text-rose-800 border-b pb-2 flex items-center space-x-2">
                <AlertOctagon size={18} />
                <span>Escalate Order for Priority Operations</span>
              </h3>

              <p className="text-gray-600">
                Escalating Order <strong>#{selectedOrder.orderNumber}</strong> will mark it as urgent across Admin and Vendor queues.
              </p>

              <div className="space-y-1">
                <label className="block font-bold text-gray-700 uppercase text-[10px]">Escalation Reason *</label>
                <textarea
                  rows={2}
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs focus:ring-1 focus:ring-maroon"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowEscalateModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleEscalateOrder}
                  className="px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl transition"
                >
                  {actionLoading ? 'Escalating...' : 'Confirm Escalation'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
