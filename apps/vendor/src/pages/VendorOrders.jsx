import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { subscribeToVendorUpdates } from '../services/socket';
import {
  ChefHat,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  PackageCheck,
  Bike,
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
  ShieldAlert,
  User,
  UserPlus,
  Star,
  Search,
  RefreshCw,
  Radio,
  ShieldCheck,
  AlertTriangle,
  Store,
  Globe,
  Download,
  FileSpreadsheet
} from 'lucide-react';

export default function VendorOrders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab') || 'all';
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState(urlTab);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('ALL');

  useEffect(() => {
    const currentTab = searchParams.get('tab') || 'all';
    setStatusTab(currentTab);
  }, [searchParams]);

  const handleTabChange = (newTab) => {
    setStatusTab(newTab);
    setSearchParams(newTab === 'all' ? {} : { tab: newTab });
  };

  const filteredOrders = orders.filter((ord) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = ord.orderNumber?.toLowerCase().includes(q);
      const matchCustomer = `${ord.customerName || ''} ${ord.deliveryAddress?.recipientName || ''}`.toLowerCase().includes(q);
      const matchAddress = `${ord.deliveryAddress?.street || ''} ${ord.deliveryAddress?.locality || ''} ${ord.deliveryAddress?.city || ''} ${ord.deliveryAddress?.pincode || ''}`.toLowerCase().includes(q);
      const matchItems = ord.items?.some(it => (it.name || it.foodName || '').toLowerCase().includes(q));
      if (!matchNumber && !matchCustomer && !matchAddress && !matchItems) {
        return false;
      }
    }

    if (dateFilter !== 'ALL') {
      const orderDate = new Date(ord.createdAt);
      const now = new Date();
      if (dateFilter === 'TODAY') {
        if (orderDate.toDateString() !== now.toDateString()) return false;
      } else if (dateFilter === 'YESTERDAY') {
        const yest = new Date(now);
        yest.setDate(yest.getDate() - 1);
        if (orderDate.toDateString() !== yest.toDateString()) return false;
      } else if (dateFilter === 'WEEK') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (orderDate < weekAgo) return false;
      } else if (dateFilter === 'MONTH') {
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        if (orderDate < monthAgo) return false;
      }
    }

    return true;
  });

  const handleExportCSV = () => {
    if (!filteredOrders || filteredOrders.length === 0) {
      alert('No matching order records to export.');
      return;
    }
    const headers = [
      'Order Number',
      'Date & Time',
      'Status',
      'City',
      'Locality',
      'PIN Code',
      'Delivery Address',
      'Customer Name',
      'Customer Phone',
      'Items',
      'Gross Food (Rs)',
      'Platform Commission 20% (Rs)',
      'Vendor Share 80% (Rs)',
      'Delivery Charge (Rs)',
      'Delivery Partner'
    ];
    const rows = filteredOrders.map(ord => [
      ord.orderNumber || '',
      ord.createdAt ? new Date(ord.createdAt).toLocaleString() : '',
      ord.orderStatus || '',
      `"${(ord.deliveryAddress?.city || '').replace(/"/g, '""')}"`,
      `"${(ord.deliveryAddress?.locality || '').replace(/"/g, '""')}"`,
      ord.deliveryAddress?.pincode || '',
      `"${(ord.deliveryAddress?.street || '').replace(/"/g, '""')}"`,
      `"${(ord.deliveryAddress?.recipientName || ord.customerName || '').replace(/"/g, '""')}"`,
      ord.deliveryAddress?.phone || ord.customerPhone || '',
      `"${(ord.items || []).map(i => `${i.name || i.foodName} x${i.quantity}`).join('; ').replace(/"/g, '""')}"`,
      ((ord.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2),
      ((ord.pricing?.platformCommissionPaise || 0) / 100).toFixed(2),
      ((ord.pricing?.vendorPayablePaise || 0) / 100).toFixed(2),
      Number(ord.deliveryChargeTotal ?? ((ord.pricing?.deliveryFeePaise || 0) / 100)).toFixed(2),
      ord.deliveryPartner?.fullName || ord.assignedDeliveryPartner?.fullName || 'Not Assigned'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `noodle_vendor_orders_${statusTab}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectOrderId, setRejectOrderId] = useState(null);
  const [rejectReason, setRejectReason] = useState('Kitchen capacity exceeded for this delivery slot');
  const [showPickupModal, setShowPickupModal] = useState(false);
  const [pickupOtp, setPickupOtp] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Delivery Partner Assignment State
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [orderToAssign, setOrderToAssign] = useState(null);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [partnerSummary, setPartnerSummary] = useState({ total: 0, available: 0, busy: 0, offline: 0 });
  const [loadingPartners, setLoadingPartners] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [partnerTabFilter, setPartnerTabFilter] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'UNAVAILABLE'
  const [partnerSearchQuery, setPartnerSearchQuery] = useState('');
  const [showInlineRegister, setShowInlineRegister] = useState(false);
  const [newPartnerForm, setNewPartnerForm] = useState({
    fullName: '',
    phone: '',
    vehicleType: 'Motorcycle',
    vehicleNumber: '',
    drivingLicenseNumber: ''
  });
  const [registeringPartner, setRegisteringPartner] = useState(false);
  const [registerError, setRegisterError] = useState('');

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

  const fetchPartners = async () => {
    setLoadingPartners(true);
    try {
      const res = await api.get('/vendor/delivery-partners');
      if (res.success && res.data) {
        setDeliveryPartners(res.data.partners || []);
        setPartnerSummary(res.data.summary || { total: 0, available: 0, busy: 0, offline: 0 });
      }
    } catch (err) {
      console.error('Failed to fetch vendor delivery partners:', err);
    } finally {
      setLoadingPartners(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 8000);
    return () => clearInterval(interval);
  }, [statusTab]);

  // Real-time socket sync
  useEffect(() => {
    const unsubscribe = subscribeToVendorUpdates((eventData) => {
      fetchOrders();
      if (showAssignModal) {
        fetchPartners();
      }
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [statusTab, showAssignModal]);

  const openAssignModal = (ord) => {
    setOrderToAssign(ord);
    setShowAssignModal(true);
    setShowInlineRegister(false);
    setRegisterError('');
    setPartnerTabFilter('ALL');
    setPartnerSearchQuery('');
    fetchPartners();
  };

  const handleAssignPartner = async (partnerId) => {
    if (!orderToAssign) return;
    setAssigningId(partnerId);
    try {
      const res = await api.post(`/vendor/orders/${orderToAssign._id}/assign-delivery`, {
        deliveryPartnerId: partnerId
      });
      if (res.success) {
        alert(res.message || 'Delivery partner assigned successfully!');
        setShowAssignModal(false);
        setOrderToAssign(null);
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Failed to assign delivery partner.');
    } finally {
      setAssigningId(null);
    }
  };

  const handleInlineRegisterPartner = async (e) => {
    e.preventDefault();
    setRegisterError('');
    if (!newPartnerForm.fullName.trim()) {
      setRegisterError('Partner full name is required');
      return;
    }
    const cleanPhone = newPartnerForm.phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      setRegisterError('Valid 10-digit mobile number is required');
      return;
    }

    setRegisteringPartner(true);
    try {
      const res = await api.post('/vendor/delivery-partners', {
        ...newPartnerForm,
        phone: cleanPhone
      });
      if (res.success) {
        alert('Delivery partner registered and approved!');
        setShowInlineRegister(false);
        const registered = res.data;
        setNewPartnerForm({
          fullName: '',
          phone: '',
          vehicleType: 'Motorcycle',
          vehicleNumber: '',
          drivingLicenseNumber: ''
        });
        await fetchPartners();
        if (registered?._id && orderToAssign) {
          await handleAssignPartner(registered._id);
        }
      }
    } catch (err) {
      setRegisterError(err.message || 'Failed to register delivery partner');
    } finally {
      setRegisteringPartner(false);
    }
  };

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

      {/* Status Filter Tabs & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-2">
        <div className="flex space-x-2 sm:space-x-6 text-xs font-semibold overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`pb-2 border-b-2 whitespace-nowrap transition ${
                statusTab === tab.id
                  ? 'border-maroon text-maroon font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          onClick={handleExportCSV}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 border border-green-300 rounded-lg text-xs font-bold transition shadow-xs self-start sm:self-auto shrink-0"
          title="Export orders as CSV spreadsheet"
        >
          <Download size={13} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Search & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-xs">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order #, customer, locality, city, PIN, food item..."
            className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-maroon transition"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2 text-gray-400 hover:text-gray-600">
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-gray-500 font-medium">Date:</span>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:border-maroon"
          >
            <option value="ALL">All Dates</option>
            <option value="TODAY">Today Only</option>
            <option value="YESTERDAY">Yesterday</option>
            <option value="WEEK">Last 7 Days</option>
            <option value="MONTH">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-gray-200">
          <ShoppingBag size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No orders found matching your filters.</p>
          <p className="text-xs text-gray-400 mt-1">Incoming customer food orders will appear here dynamically in real time.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredOrders.map((ord) => {
            const isNew = ord.orderStatus === 'PAYMENT_CONFIRMED';
            const isAccepted = ord.orderStatus === 'VENDOR_ACCEPTED';
            const isCooking = ord.orderStatus === 'PREPARING';
            const isPacked = ord.orderStatus === 'PACKED';
            const isReady = ord.orderStatus === 'READY_FOR_PICKUP';
            const isPickedUp = ['PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(ord.orderStatus);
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
                        <MapPin size={13} className="text-[#C94C5A] shrink-0" />
                        <span className="font-bold text-[#8F2638] truncate">
                          {ord.deliveryAddress?.locality || ord.deliveryAddress?.city || 'Home Delivery'}
                          {ord.deliveryAddress?.pincode ? ` • ${ord.deliveryAddress.pincode}` : ''}
                        </span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-sm text-gray-900 block">
                        ₹{((ord.pricing?.foodSubtotalPaise || 0) / 100).toFixed(2)}
                      </span>
                      <span className="text-[10px] text-green-700 font-bold block">
                        Kitchen Net: ₹{((ord.pricing?.vendorPayablePaise || 0) / 100).toFixed(2)} (80%)
                      </span>
                      <span className="text-[10px] text-[#8F2638] font-semibold block">
                        Delivery Charge: ₹{Number(ord.deliveryChargeTotal ?? ((ord.pricing?.deliveryFeePaise || 0) / 100)).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Delivery Address & ETA Coordinates */}
                  <div className="p-4 space-y-3">
                    <div className="p-3 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Recipient</span>
                        <span className="font-bold text-[#8F2638]">{ord.deliveryAddress?.recipientName || ord.customerName || 'Customer'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">City & PIN Code</span>
                        <span className="font-bold text-gray-900">{ord.deliveryAddress?.city || 'Local'} • {ord.deliveryAddress?.pincode || 'N/A'}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Full Delivery Address</span>
                        <span className="font-semibold text-gray-800 block">
                          {[ord.deliveryAddress?.street, ord.deliveryAddress?.landmark, ord.deliveryAddress?.locality].filter(Boolean).join(', ') || 'Address provided at checkout'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Estimated Delivery ETA</span>
                        <span className="font-bold text-gray-800 flex items-center space-x-1">
                          <Clock size={11} className="text-[#C94C5A]" />
                          <span>
                            {ord.estimatedDeliveryMinutes ? `${ord.estimatedDeliveryMinutes} mins` : (ord.timeline?.estimatedDeliveryTime ? new Date(ord.timeline.estimatedDeliveryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '30-40 mins')}
                          </span>
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Contact Phone</span>
                        <span className="font-bold text-gray-800">{ord.deliveryAddress?.phone || ord.customerPhone || 'N/A'}</span>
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
                          Please ensure food is sealed in tamper-proof Satvik boxes ready for delivery partner pickup.
                        </p>
                      </div>
                    )}

                    {/* Assigned Delivery Partner Details */}
                    {ord.deliveryPartner && (
                      <div className="p-3 bg-purple-50/70 rounded-2xl border border-purple-200 flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          {ord.deliveryPartner.profilePhotoUrl ? (
                            <img
                              src={ord.deliveryPartner.profilePhotoUrl}
                              alt={ord.deliveryPartner.fullName}
                              className="w-9 h-9 rounded-full object-cover border border-purple-300 shadow-sm"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-700 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-sm">
                              {ord.deliveryPartner.fullName?.charAt(0) || 'R'}
                            </div>
                          )}
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-gray-900">{ord.deliveryPartner.fullName}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                ord.deliveryPartner.dutyStatus === 'BUSY' ? 'bg-amber-100 text-amber-900 border border-amber-200' :
                                ord.deliveryPartner.dutyStatus === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200' :
                                'bg-purple-100 text-purple-900 border border-purple-200'
                              }`}>
                                {ord.deliveryPartner.dutyStatus || 'ASSIGNED'}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-500 flex items-center space-x-2 mt-0.5">
                              {ord.deliveryPartner.user?.phone && (
                                <a href={`tel:${ord.deliveryPartner.user.phone}`} className="text-maroon font-semibold hover:underline flex items-center space-x-0.5">
                                  <Phone size={10} />
                                  <span>{ord.deliveryPartner.user.phone}</span>
                                </a>
                              )}
                              <span>• {ord.deliveryPartner.vehicle?.vehicleType || 'Motorcycle'} {ord.deliveryPartner.vehicle?.vehicleNumber ? `(${ord.deliveryPartner.vehicle.vehicleNumber})` : ''}</span>
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-amber-600 font-bold block">★ {ord.deliveryPartner.rating?.average || 4.9}</span>
                          <button
                            onClick={() => openAssignModal(ord)}
                            className="mt-1 text-[10px] text-purple-700 hover:text-purple-900 font-bold underline block"
                          >
                            Reassign Partner
                          </button>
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
                      <div className="flex items-center space-x-2">
                        {!ord.deliveryPartner && (
                          <button
                            onClick={() => openAssignModal(ord)}
                            className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl font-bold border border-purple-200 flex items-center space-x-1"
                          >
                            <Bike size={13} />
                            <span>Pre-assign Partner</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleAction(ord._id, 'ready-for-pickup')}
                          disabled={actionLoading}
                          className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold shadow flex items-center space-x-1"
                        >
                          <Bike size={14} />
                          <span>Ready for Pickup</span>
                        </button>
                      </div>
                    )}

                    {/* Ready -> Assign Delivery Partner & Verify Runner Pickup OTP */}
                    {isReady && (
                      <div className="flex flex-wrap items-center gap-2">
                        {!ord.deliveryPartner ? (
                          <button
                            onClick={() => openAssignModal(ord)}
                            className="px-3.5 py-1.5 bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-800 hover:to-indigo-800 text-white rounded-xl font-bold shadow flex items-center space-x-1.5 active:scale-95 transition"
                          >
                            <Bike size={14} />
                            <span>Assign Delivery Partner</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => openAssignModal(ord)}
                            className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl font-bold border border-purple-200 flex items-center space-x-1 transition"
                          >
                            <Bike size={13} />
                            <span>Reassign Partner</span>
                          </button>
                        )}

                        <button
                          onClick={() => { setSelectedOrder(ord); setShowPickupModal(true); }}
                          className="px-4 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold shadow flex items-center space-x-1"
                        >
                          <KeyRound size={14} />
                          <span>Verify Runner Handover OTP</span>
                        </button>
                      </div>
                    )}

                    {isPickedUp && (
                      <span className="px-3 py-1 bg-[#FCE8E8] text-[#8F2638] rounded-lg font-bold text-[11px]">
                        Out for Doorstep Delivery
                      </span>
                    )}

                    {isDelivered && (
                      <span className="px-3 py-1 bg-green-50 text-green-800 rounded-lg font-bold text-[11px]">
                        ✓ Delivered to Customer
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

            <div className="p-3 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] space-y-1">
              <p><strong>Recipient:</strong> {selectedOrder.deliveryAddress?.recipientName || selectedOrder.customerName || 'Customer'} ({selectedOrder.deliveryAddress?.phone || selectedOrder.customerPhone || 'N/A'})</p>
              <p><strong>Address:</strong> {[selectedOrder.deliveryAddress?.street, selectedOrder.deliveryAddress?.locality, selectedOrder.deliveryAddress?.city, selectedOrder.deliveryAddress?.pincode].filter(Boolean).join(', ') || 'Customer Address'}</p>
              <p><strong>Estimated Delivery Window:</strong> <strong>{selectedOrder.estimatedDeliveryMinutes ? `${selectedOrder.estimatedDeliveryMinutes} mins` : '30-40 mins'}</strong></p>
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
                  <option value="Kitchen capacity exceeded for this delivery slot">Kitchen capacity exceeded for this delivery slot</option>
                  <option value="Specific Satvik ingredient unavailable">Specific Satvik ingredient unavailable</option>
                  <option value="No delivery partner available for this pincode">No delivery partner available for this pincode</option>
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

      {/* ASSIGN DELIVERY PARTNER MODAL */}
      {showAssignModal && orderToAssign && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border space-y-4 text-xs max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200 uppercase tracking-wider">
                    Runner Dispatch
                  </span>
                  <span className="font-mono font-bold text-gray-900 text-sm">
                    #{orderToAssign.orderNumber}
                  </span>
                </div>
                <h3 className="font-bold text-base text-maroon font-display mt-1">
                  Assign Delivery Partner
                </h3>
                <p className="text-[11px] text-gray-500">
                  Select an approved and available delivery partner registered with your kitchen for doorstep delivery.
                </p>
              </div>
              <button
                onClick={() => { setShowAssignModal(false); setOrderToAssign(null); }}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Order Target Coordinates Banner */}
            <div className="p-3 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-[9px] text-gray-400 uppercase font-bold block">Locality</span>
                <span className="font-bold text-[#8F2638] truncate block">{orderToAssign.deliveryAddress?.locality || 'Local Area'}</span>
              </div>
              <div>
                <span className="text-[9px] text-gray-400 uppercase font-bold block">City & PIN</span>
                <span className="font-bold text-[#651B2B] truncate block">{orderToAssign.deliveryAddress?.city || 'City'} {orderToAssign.deliveryAddress?.pincode || ''}</span>
              </div>
              <div>
                <span className="text-[9px] text-gray-400 uppercase font-bold block">Street</span>
                <span className="font-bold text-gray-900 truncate block">{orderToAssign.deliveryAddress?.street || 'Doorstep'}</span>
              </div>
              <div>
                <span className="text-[9px] text-gray-400 uppercase font-bold block">Customer</span>
                <span className="font-medium text-gray-800 truncate block">{orderToAssign.deliveryAddress?.recipientName || orderToAssign.customerName || 'Customer'}</span>
              </div>
            </div>

            {/* Availability Summary Badges */}
            <div className="grid grid-cols-4 gap-2">
              <div className="bg-gray-50 p-2 rounded-xl border text-center">
                <span className="text-[10px] text-gray-500 block">Total Fleet</span>
                <span className="font-bold text-sm text-gray-900">{partnerSummary.total}</span>
              </div>
              <div className="bg-emerald-50 p-2 rounded-xl border border-emerald-200 text-center">
                <span className="text-[10px] text-emerald-800 font-semibold block flex items-center justify-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Available</span>
                </span>
                <span className="font-bold text-sm text-emerald-900">{partnerSummary.available}</span>
              </div>
              <div className="bg-amber-50 p-2 rounded-xl border border-amber-200 text-center">
                <span className="text-[10px] text-amber-800 font-semibold block flex items-center justify-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  <span>Busy</span>
                </span>
                <span className="font-bold text-sm text-amber-900">{partnerSummary.busy}</span>
              </div>
              <div className="bg-gray-100 p-2 rounded-xl border text-center">
                <span className="text-[10px] text-gray-600 block">Offline</span>
                <span className="font-bold text-sm text-gray-700">{partnerSummary.offline}</span>
              </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap bg-gray-100 p-1 rounded-xl text-[11px] font-bold text-gray-600 gap-1">
                  <button
                    type="button"
                    onClick={() => setPartnerTabFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      partnerTabFilter === 'ALL' ? 'bg-white text-maroon shadow-sm font-bold' : 'hover:text-gray-900'
                    }`}
                  >
                    All ({deliveryPartners.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartnerTabFilter('REGISTERED')}
                    className={`px-2.5 py-1 rounded-lg transition flex items-center space-x-1 ${
                      partnerTabFilter === 'REGISTERED' ? 'bg-white text-maroon shadow-sm font-bold' : 'hover:text-gray-900'
                    }`}
                  >
                    <Store size={12} />
                    <span>My Fleet ({partnerSummary.registeredCount || deliveryPartners.filter((p) => p.workMode !== 'CITY_WIDE').length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartnerTabFilter('CITY_WIDE')}
                    className={`px-2.5 py-1 rounded-lg transition flex items-center space-x-1 ${
                      partnerTabFilter === 'CITY_WIDE' ? 'bg-white text-[#8F2638] shadow-sm font-bold' : 'hover:text-gray-900'
                    }`}
                  >
                    <Globe size={12} />
                    <span>Book City-Wide ({partnerSummary.cityWideCount || deliveryPartners.filter((p) => p.workMode === 'CITY_WIDE').length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartnerTabFilter('AVAILABLE')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      partnerTabFilter === 'AVAILABLE' ? 'bg-white text-emerald-800 shadow-sm font-bold' : 'hover:text-gray-900'
                    }`}
                  >
                    Available Now ({partnerSummary.available})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowInlineRegister(!showInlineRegister)}
                  className="px-3 py-1.5 bg-[#FCE8E8] text-[#8F2638] hover:bg-[#F8D7DA] border border-[#E8A0A8] rounded-xl font-bold text-[11px] flex items-center justify-center space-x-1"
                >
                  <UserPlus size={13} />
                  <span>{showInlineRegister ? 'Close Form' : '+ Register Delivery Partner'}</span>
                </button>
              </div>

              <div className="relative">
                <Search size={14} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  value={partnerSearchQuery}
                  onChange={(e) => setPartnerSearchQuery(e.target.value)}
                  placeholder="Filter by partner name, phone or vehicle registration..."
                  className="w-full pl-9 pr-3 py-2 border rounded-xl bg-gray-50 text-xs focus:outline-none focus:bg-white focus:border-maroon"
                />
              </div>
            </div>

            {/* Inline Registration Form */}
            {showInlineRegister && (
              <form onSubmit={handleInlineRegisterPartner} className="p-4 bg-[#FFF3F3] rounded-2xl border border-[#F1D9DC] space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-[#651B2B] text-xs flex items-center space-x-1">
                    <UserPlus size={14} />
                    <span>Register New Delivery Partner for This Kitchen</span>
                  </h4>
                  <span className="text-[10px] text-[#8F2638]">Instant Approved & Online</span>
                </div>

                {registerError && (
                  <div className="p-2 bg-red-100 text-red-800 rounded-lg text-[11px]">
                    {registerError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-0.5">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={newPartnerForm.fullName}
                      onChange={(e) => setNewPartnerForm({ ...newPartnerForm, fullName: e.target.value })}
                      className="w-full p-2 border rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-0.5">Mobile Number (10 Digits) *</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      value={newPartnerForm.phone}
                      onChange={(e) => setNewPartnerForm({ ...newPartnerForm, phone: e.target.value.replace(/\D/g, '') })}
                      className="w-full p-2 border rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-0.5">Vehicle Type</label>
                    <select
                      value={newPartnerForm.vehicleType}
                      onChange={(e) => setNewPartnerForm({ ...newPartnerForm, vehicleType: e.target.value })}
                      className="w-full p-2 border rounded-xl bg-white"
                    >
                      <option value="Motorcycle">Motorcycle</option>
                      <option value="Scooter">Scooter</option>
                      <option value="EV">Electric 2-Wheeler (EV)</option>
                      <option value="Bicycle">Bicycle</option>
                      <option value="OnFoot">On Foot Platform Runner</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-0.5">Vehicle Number</label>
                    <input
                      type="text"
                      placeholder="e.g. MP 04 AB 1234"
                      value={newPartnerForm.vehicleNumber}
                      onChange={(e) => setNewPartnerForm({ ...newPartnerForm, vehicleNumber: e.target.value.toUpperCase() })}
                      className="w-full p-2 border rounded-xl bg-white"
                    />
                  </div>
                </div>

                    <div className="flex justify-end space-x-2 pt-2 border-t border-[#F1D9DC]">
                  <button
                    type="button"
                    onClick={() => setShowInlineRegister(false)}
                    className="px-3 py-1.5 bg-white text-gray-700 rounded-xl font-semibold border"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={registeringPartner}
                    className="px-4 py-1.5 bg-[#C94C5A] hover:bg-[#A93647] text-white rounded-xl font-bold shadow flex items-center space-x-1"
                  >
                    {registeringPartner ? <span>Registering...</span> : <span>Register & Assign</span>}
                  </button>
                </div>
              </form>
            )}

            {/* Partners List Container */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[160px]">
              {loadingPartners ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center space-y-2">
                  <div className="w-6 h-6 border-2 border-maroon border-t-transparent rounded-full animate-spin"></div>
                  <span>Loading registered delivery partners...</span>
                </div>
              ) : deliveryPartners.length === 0 ? (
                <div className="p-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-2">
                  <Bike size={36} className="mx-auto text-gray-300" />
                  <p className="font-bold text-gray-700">No Delivery Partners Registered</p>
                  <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                    No delivery runners are currently registered for your restaurant. Click the button below to register a runner.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowInlineRegister(true)}
                    className="mt-2 px-4 py-2 bg-maroon text-white font-bold rounded-xl shadow inline-flex items-center space-x-1"
                  >
                    <UserPlus size={14} />
                    <span>Register First Delivery Runner</span>
                  </button>
                </div>
              ) : (
                (() => {
                  const filtered = deliveryPartners.filter((p) => {
                    if (partnerTabFilter === 'REGISTERED' && p.workMode === 'CITY_WIDE') return false;
                    if (partnerTabFilter === 'CITY_WIDE' && p.workMode !== 'CITY_WIDE') return false;
                    if (partnerTabFilter === 'AVAILABLE' && p.availabilityStatus !== 'Available') return false;
                    if (partnerTabFilter === 'UNAVAILABLE' && p.availabilityStatus === 'Available') return false;
                    if (partnerSearchQuery) {
                      const q = partnerSearchQuery.toLowerCase();
                      const matchName = (p.fullName || '').toLowerCase().includes(q);
                      const matchPhone = (p.phone || '').includes(q);
                      const matchVeh = (p.vehicle?.vehicleNumber || '').toLowerCase().includes(q);
                      const matchId = (p.partnerId || '').toLowerCase().includes(q);
                      if (!matchName && !matchPhone && !matchVeh && !matchId) return false;
                    }
                    return true;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="py-8 text-center text-gray-400 bg-gray-50 rounded-xl">
                        No partners match the selected filter.
                      </div>
                    );
                  }

                  return filtered.map((partner) => {
                    const isAvail = partner.availabilityStatus === 'Available';
                    const isBusy = partner.availabilityStatus === 'Busy';
                    const isOffline = partner.availabilityStatus === 'Offline';
                    const isInactive = partner.availabilityStatus === 'Inactive';

                    return (
                      <div
                        key={partner._id}
                        className={`p-3.5 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isAvail
                            ? 'bg-emerald-50/20 border-emerald-200 hover:border-emerald-400 hover:shadow-sm'
                            : isBusy
                            ? 'bg-amber-50/20 border-amber-200'
                            : 'bg-gray-50 border-gray-200 opacity-75'
                        }`}
                      >
                        <div className="flex items-start space-x-3">
                          {/* Avatar & Online Dot */}
                          <div className="relative shrink-0">
                            {partner.profilePhotoUrl ? (
                              <img
                                src={partner.profilePhotoUrl}
                                alt={partner.fullName}
                                className="w-11 h-11 rounded-full object-cover border-2 border-white shadow"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-maroon to-saffron text-white font-bold flex items-center justify-center text-sm shadow">
                                {partner.fullName?.charAt(0) || 'R'}
                              </div>
                            )}
                            <span
                              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                                partner.isOnline ? 'bg-emerald-500' : 'bg-gray-400'
                              }`}
                            ></span>
                          </div>

                          {/* Info */}
                          <div className="space-y-1">
                            <div className="flex items-center space-x-1.5 flex-wrap">
                              <span className="font-bold text-gray-900 text-sm">{partner.fullName}</span>
                              <span className="font-mono text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                                {partner.partnerId}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold border ${
                                  partner.workMode === 'CITY_WIDE'
                                    ? 'bg-[#FCE8E8] text-[#8F2638] border-[#E8A0A8]'
                                    : 'bg-amber-50 text-amber-900 border-amber-200'
                                }`}
                              >
                                {partner.workMode === 'CITY_WIDE' ? 'City-Wide Runner' : 'Dedicated'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                                  isAvail
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : isBusy
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : isOffline
                                    ? 'bg-gray-200 text-gray-600'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {partner.availabilityStatus}
                              </span>
                            </div>

                            <p className="text-[11px] text-gray-600 flex items-center space-x-2">
                              <a href={`tel:${partner.phone}`} className="text-maroon font-semibold hover:underline flex items-center space-x-1">
                                <Phone size={11} />
                                <span>{partner.phone}</span>
                              </a>
                              <span>•</span>
                              <span>{partner.vehicle?.vehicleType || 'Motorcycle'} {partner.vehicle?.vehicleNumber ? `(${partner.vehicle.vehicleNumber})` : ''}</span>
                            </p>

                            <div className="flex items-center space-x-3 text-[10px] text-gray-500">
                              <span className="flex items-center space-x-0.5 text-amber-600 font-bold">
                                <Star size={11} fill="currentColor" />
                                <span>{partner.rating} ({partner.ratingCount || 0})</span>
                              </span>
                              <span>•</span>
                              <span>{partner.completedDeliveries || 0} completed</span>
                              <span>•</span>
                              <span className="font-medium text-gray-700">
                                {partner.activeOrdersCount || 0} currently active
                              </span>
                            </div>

                            {/* If Busy, display current active order details */}
                            {isBusy && partner.activeOrders && partner.activeOrders.length > 0 && (
                              <div className="mt-1 p-1.5 bg-amber-50 rounded-lg border border-amber-200 text-[10px] text-amber-900">
                                <strong>Active Delivery:</strong> Order #{partner.activeOrders[0].orderNumber} • {partner.activeOrders[0].deliveryAddress?.locality || partner.activeOrders[0].deliveryAddress?.city || 'Out for delivery'}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Action Column */}
                        <div className="flex items-center sm:self-center shrink-0">
                          {isAvail ? (
                            <button
                              type="button"
                              onClick={() => handleAssignPartner(partner._id)}
                              disabled={assigningId === partner._id}
                              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl shadow text-xs flex items-center justify-center space-x-1.5 transition"
                            >
                              <Bike size={14} />
                              <span>{assigningId === partner._id ? 'Assigning...' : partner.workMode === 'CITY_WIDE' ? 'Book City-Wide Partner' : 'Assign to Order'}</span>
                            </button>
                          ) : isBusy ? (
                            <button
                              type="button"
                              disabled
                              className="w-full sm:w-auto px-3.5 py-2 bg-amber-100 text-amber-900 font-bold rounded-xl cursor-not-allowed text-[11px] border border-amber-200"
                            >
                              Currently Busy
                            </button>
                          ) : isOffline ? (
                            <button
                              type="button"
                              disabled
                              className="w-full sm:w-auto px-3.5 py-2 bg-gray-100 text-gray-500 font-semibold rounded-xl cursor-not-allowed text-[11px]"
                            >
                              Partner Offline
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="w-full sm:w-auto px-3.5 py-2 bg-red-100 text-red-700 font-semibold rounded-xl cursor-not-allowed text-[11px]"
                            >
                              Not Approved
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-between items-center pt-3 border-t">
              <span className="text-[10px] text-gray-400">
                Only approved and currently available runners registered with your kitchen are eligible for assignment.
              </span>
              <button
                type="button"
                onClick={() => { setShowAssignModal(false); setOrderToAssign(null); }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
