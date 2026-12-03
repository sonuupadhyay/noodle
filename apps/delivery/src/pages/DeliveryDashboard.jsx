import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { subscribeToDeliveryUpdates } from '../services/socket';
import { useGeolocationTracker } from '../hooks/useGeolocationTracker';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  Bike,
  Power,
  TrendingUp,
  MapPin,
  Clock,
  ArrowRight,
  CheckCircle,
  XCircle,
  Store,
  Globe,
  DollarSign,
  User,
  Radio,
  Navigation,
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  ShieldCheck,
  ChevronRight,
  PhoneCall,
  Sparkles,
  Zap,
  Activity,
  Compass,
  CheckCircle2,
  Signal,
  Wifi
} from 'lucide-react';

export default function DeliveryDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);

  const fetchDashboard = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get('/delivery/dashboard');
      if (res.success) {
        setData(res.data);
        setSecondsAgo(0);

        // Security Guard: If delivery partner is not approved by admin, log out and redirect to login!
        if (res.data?.partner && res.data.partner.status !== 'APPROVED') {
          localStorage.removeItem('pjm_delivery_token');
          localStorage.removeItem('pjm_delivery_user');
          navigate(`/delivery/login?status=pending&phone=${res.data.partner.phone || ''}`);
          return;
        }
      }
    } catch (err) {
      console.error('Failed to load delivery dashboard', err);
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(false);
  }, []);

  // Real-Time Socket Subscription
  useEffect(() => {
    const unsubscribe = subscribeToDeliveryUpdates((eventData) => {
      console.log('⚡ Real-time delivery update received:', eventData);
      fetchDashboard(true);
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fast background silent polling (every 5 seconds)
  useEffect(() => {
    const pollInterval = setInterval(() => {
      fetchDashboard(true);
    }, 5000);
    return () => clearInterval(pollInterval);
  }, []);

  // Ticker for seconds ago
  useEffect(() => {
    const ticker = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  // Active Order ID for GPS tracking
  const activeOrder = data?.activeDeliveries?.[0];
  const { coords, gpsActive, permissionDenied } = useGeolocationTracker(
    data?.partner?.isOnline,
    activeOrder?._id
  );

  const handleToggleOnline = async () => {
    try {
      const res = await api.put('/delivery/availability');
      if (res.success) {
        fetchDashboard(false);
      }
    } catch (err) {
      alert(err.message || 'Failed to toggle status');
    }
  };

  const handleAcceptAssignment = async (assignmentId) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/delivery/assignments/${assignmentId}/accept`);
      if (res.success) {
        alert('Assignment accepted! Proceeding to pickup.');
        fetchDashboard(false);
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

  const handleRejectAssignment = async (assignmentId) => {
    const reason = prompt('Please specify reason for rejecting this assignment:', 'Outside current delivery zone');
    if (!reason) return;
    setActionLoading(true);
    try {
      const res = await api.post(`/delivery/assignments/${assignmentId}/reject`, { reason });
      if (res.success) {
        fetchDashboard(false);
      }
    } catch (err) {
      alert(err.message || 'Reject failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4 space-y-3">
        <div className="w-9 h-9 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-semibold text-gray-500">Connecting to Delivery Fleet Stream...</p>
      </div>
    );
  }

  const { partner, stats = {}, newAssignments = [], activeDeliveries = [] } = data || {};
  const isOnline = partner?.isOnline;
  const isApproved = partner?.status === 'APPROVED';

  const dedicatedRestaurant = (
    (partner?.selectedRestaurantIds && partner.selectedRestaurantIds[0]?.kitchenName ? partner.selectedRestaurantIds[0] : null) ||
    (partner?.registeredVendors && partner.registeredVendors[0]?.kitchenName ? partner.registeredVendors[0] : null) ||
    (partner?.vendor?.kitchenName ? partner.vendor : null)
  );

  return (
    <DeliveryLayout partnerInfo={partner} onToggleStatus={handleToggleOnline} refreshing={isRefreshing}>
      <div className="space-y-5 md:space-y-6">
        
        {/* Work Mode & Fleet Status Pill Bar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/90 shadow-2xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center space-x-2 shadow-2xs ${
                partner?.workMode === 'RESTAURANT_SPECIFIC'
                  ? 'bg-gradient-to-r from-[#FFF3F3] to-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8]'
                  : 'bg-gradient-to-r from-[#FCE8E8] to-[#F8D7DA] text-[#651B2B] border border-[#E8A0A8]'
              }`}>
                {partner?.workMode === 'RESTAURANT_SPECIFIC' ? <Store size={14} className="text-[#8F2638]" /> : <Globe size={14} className="text-[#8F2638]" />}
                <span>
                  {partner?.workMode === 'RESTAURANT_SPECIFIC'
                    ? 'Restaurant-Specific Dedicated Fleet'
                    : 'City-Wide Independent Fleet Runner'}
                </span>
              </span>

              <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center space-x-1.5 ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300/80 shadow-2xs'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
                <span>{isOnline ? 'RADAR ACTIVE • ACCEPTING DOORSTEP ORDERS' : 'OFF DUTY • DISPATCH PAUSED'}</span>
              </span>
            </div>

            <div className="flex items-center space-x-2 text-[11px] text-gray-500 font-medium">
              <span className="hidden sm:inline text-gray-400">Delivery Coverage:</span>
              <div className="flex flex-wrap gap-1">
                {(partner?.servicePincodes?.length ? partner.servicePincodes : partner?.serviceCities || [partner?.operatingCity || 'Active Zone']).map((zone) => (
                  <span
                    key={zone}
                    className="px-2 py-0.5 bg-[#FFF3F3] border border-[#F1D9DC] text-[#8F2638] rounded-lg font-bold font-mono text-[10px] hover:border-[#C94C5A] transition shadow-2xs"
                  >
                    {zone}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-gray-500 flex flex-wrap items-center justify-between border-t border-gray-100 pt-2 gap-2">
            <span className="font-medium text-gray-700 flex items-center space-x-1.5">
              <MapPin size={13} className="text-[#C94C5A] shrink-0" />
              <span>
                {partner?.workMode === 'RESTAURANT_SPECIFIC' ? (
                  <>
                    <span>Exclusive dispatch for: </span>
                    <strong className="text-gray-900 font-extrabold">{dedicatedRestaurant?.kitchenName || 'Assigned Jain Kitchen'}</strong>
                    {dedicatedRestaurant?.ownerName && (
                      <span className="text-gray-500 font-normal"> (Owner: {dedicatedRestaurant.ownerName})</span>
                    )}
                    {dedicatedRestaurant?.fssaiNumber && (
                      <span className="text-[#8F2638] font-mono text-[10px] ml-1 bg-[#FCE8E8] px-1.5 py-0.5 rounded border border-[#E8A0A8]">
                        Lic: {dedicatedRestaurant.fssaiNumber}
                      </span>
                    )}
                  </>
                ) : (
                  `Operating across all certified Jain kitchens in ${partner?.operatingCity || partner?.address?.city || 'city'} (${partner?.workingHoursType || 'Flexible'})`
                )}
              </span>
            </span>
            <span className="text-[10px] text-gray-400 font-mono">
              Live Dispatch Feed Sync • 10s Telemetry
            </span>
          </div>
        </div>
        
        {/* TOP SECTION: 4 Elevated KPI Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {/* 1. Today's Earnings */}
          <div className="bg-white p-4.5 rounded-2xl border border-gray-200/90 shadow-2xs relative overflow-hidden transition-all duration-200 hover:shadow-md hover:border-emerald-300 group">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Today's Payout</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm shadow-2xs group-hover:scale-105 transition">
                ₹
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-emerald-700 mt-2 font-display">
              ₹{(((stats.totalEarningsPaise || 0) / 100)).toFixed(2)}
            </p>
            <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-100 text-[10px]">
              <span className="font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">100% Delivery Fee Earning</span>
              <span className="text-gray-400">Weekly auto-settle</span>
            </div>
          </div>

          {/* 2. Today's Completed Deliveries */}
          <div className="bg-white p-4.5 rounded-2xl border border-gray-200/90 shadow-2xs relative overflow-hidden transition-all duration-200 hover:shadow-md hover:border-maroon/40 group">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-maroon to-saffron" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Today Done</span>
              <div className="w-9 h-9 rounded-xl bg-maroon/10 text-maroon flex items-center justify-center shadow-2xs group-hover:scale-105 transition">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-maroon mt-2 font-display">
              {stats.completedToday || 0}
            </p>
            <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-100 text-[10px]">
              <span className="font-semibold text-gray-700">Doorstep drops</span>
              <span className="text-emerald-700 font-bold">{activeDeliveries.length} in transit</span>
            </div>
          </div>

          {/* 3. Total Fleet Deliveries */}
          <div className="bg-white p-4.5 rounded-2xl border border-[#F1D9DC] shadow-2xs relative overflow-hidden transition-all duration-200 hover:shadow-md hover:border-[#E8A0A8] group">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C94C5A] to-[#8F2638]" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Orders</span>
              <div className="w-9 h-9 rounded-xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center shadow-2xs group-hover:scale-105 transition">
                <ShoppingBag size={18} />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-gray-900 mt-2 font-display">
              {partner?.totalDeliveries || 0}
            </p>
            <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-100 text-[10px]">
              <span className="font-semibold text-gray-700">Lifetime Deliveries</span>
              <span className="text-gray-400 font-mono">100% Verified</span>
            </div>
          </div>

          {/* 4. Fleet Rating */}
          <div className="bg-white p-4.5 rounded-2xl border border-gray-200/90 shadow-2xs relative overflow-hidden transition-all duration-200 hover:shadow-md hover:border-amber-300 group">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Customer Rating</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm shadow-2xs group-hover:scale-105 transition">
                ★
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-amber-600 mt-2 font-display">
              {partner?.rating?.average || 4.9} <span className="text-xs text-gray-400 font-normal">/ 5.0</span>
            </p>
            <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-100 text-[10px]">
              <span className="font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">Satvik Certified</span>
              <span className="text-gray-400">Platform Star</span>
            </div>
          </div>
        </div>

        {/* RESPONSIVE MULTI-COLUMN LAYOUT (Big screen: 8 cols left, 4 cols right. Small screen: 1 col stack) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
          
          {/* LEFT COLUMN: ACTIVE DISPATCH OPERATIONS (Col span 8 on desktop) */}
          <div className="lg:col-span-8 space-y-5 md:space-y-6">
            
            {/* INCOMING ASSIGNMENTS */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs md:text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center space-x-2">
                  <div className="p-1 bg-maroon/10 text-maroon rounded-lg">
                    <ShoppingBag size={15} />
                  </div>
                  <span>Incoming Delivery Requests ({newAssignments.length})</span>
                </h2>
                {newAssignments.length > 0 && (
                  <span className="text-[10px] md:text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-300 animate-pulse shadow-2xs">
                    ● Action Required ({newAssignments.length})
                  </span>
                )}
              </div>

              {newAssignments.length === 0 ? (
                isOnline ? (
                  /* Online Radar Scanner Card */
                  <div className="bg-gradient-to-b from-white to-emerald-50/30 p-8 md:p-10 rounded-2xl border-2 border-emerald-200/70 text-center shadow-xs space-y-4">
                    <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-24 w-24 rounded-full bg-emerald-400/20" />
                      <span className="animate-pulse absolute inline-flex h-16 w-16 rounded-full bg-emerald-300/30" />
                      <div className="relative w-12 h-12 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
                        <Radio size={24} className="animate-pulse" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900 flex items-center justify-center space-x-2">
                        <span>Neighborhood Dispatch Radar Active</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      </h3>
                      <p className="text-xs text-gray-500 max-w-md mx-auto mt-1 leading-relaxed">
                        Scanning your service zones for hot Satvik Jain orders. You will be alerted as soon as a nearby kitchen confirms pickup readiness.
                      </p>
                    </div>
                    <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-2 bg-white/90 rounded-xl border border-emerald-200/80 text-[11px] text-gray-700">
                      <span className="text-gray-400 font-semibold">Active Service Zones:</span>
                      {(partner?.servicePincodes?.length ? partner.servicePincodes : partner?.serviceCities || [partner?.operatingCity || 'Active Zone']).map((zone) => (
                        <span key={zone} className="px-2 py-0.5 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded font-bold font-mono text-[10px]">
                          {zone}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Offline Notice Card with 1-Click Go Online */
                  <div className="bg-white p-8 md:p-10 rounded-2xl border-2 border-dashed border-gray-300 text-center shadow-2xs space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                      <Bike size={32} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-800">You are Currently Offline</h3>
                      <p className="text-xs text-gray-500 max-w-md mx-auto mt-1 leading-relaxed">
                        Your radar is disconnected. Switch your duty status to ONLINE to receive incoming doorstep delivery requests and earn on every verified handover.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleOnline}
                      className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs md:text-sm font-extrabold rounded-2xl shadow-md shadow-emerald-500/20 inline-flex items-center space-x-2 transition transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Zap size={16} className="text-yellow-300 animate-pulse" />
                      <span>TURN DUTY ONLINE NOW</span>
                    </button>
                  </div>
                )
              ) : (
                <div className="space-y-3 md:space-y-4">
                  {newAssignments.map((assignment) => {
                    const ord = assignment.order;
                    if (!ord) return null;
                    const addr = ord.deliveryAddress || {};
                    return (
                      <div
                        key={assignment._id}
                        className="bg-white rounded-2xl border-2 border-[#E8A0A8] p-4 md:p-5 shadow-sm space-y-3.5 relative overflow-hidden transition hover:shadow-md"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-extrabold text-sm md:text-base text-gray-900 font-mono">
                                #{ord.orderNumber}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md text-[10px] md:text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                +₹{((ord.pricing?.deliveryPartnerPayablePaise ?? ord.pricing?.deliveryFeePaise ?? assignment.partnerEarningPaise ?? assignment.payoutPaise ?? 0) / 100).toFixed(2)} Payout
                              </span>
                            </div>
                            <p className="text-xs md:text-sm font-bold text-[#8F2638] mt-1 flex items-center space-x-1.5">
                              <MapPin size={14} />
                              <span>
                                {[addr.locality, addr.city].filter(Boolean).join(', ') || 'Doorstep Drop'}
                              </span>
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="px-3 py-1 rounded-lg bg-[#C94C5A] text-white font-mono font-bold text-xs md:text-sm shadow-xs">
                              {addr.pincode || 'HOME'}
                            </span>
                            <p className="text-[10px] md:text-xs text-gray-500 mt-1 font-medium">ETA: {ord.estimatedDeliveryMinutes || 35}m</p>
                          </div>
                        </div>

                        <div className="bg-[#FFF3F3] p-3 rounded-xl border border-[#F1D9DC] text-xs space-y-1.5">
                          <div className="flex items-center justify-between text-gray-700">
                            <span className="font-bold flex items-center space-x-1.5 text-gray-900">
                              <Store size={14} className="text-[#C94C5A] shrink-0" />
                              <span>{ord.vendor?.kitchenName || 'Jain Kitchen'}</span>
                            </span>
                            <span className="font-extrabold text-[#8F2638] bg-white px-2 py-0.5 rounded border border-[#F1D9DC]">
                              {addr.label || 'Home'} • {addr.recipientName || ord.customerName || 'Customer'}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-600 truncate">
                            Pickup: {ord.vendor?.address?.fullAddress || ord.vendor?.address?.city || 'Kitchen Address'} • Drop: {addr.street || addr.locality || 'Address on file'}
                          </p>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <button
                            onClick={() => handleRejectAssignment(assignment._id)}
                            disabled={actionLoading}
                            className="py-2.5 px-4 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs md:text-sm font-bold transition flex items-center justify-center space-x-1.5"
                          >
                            <XCircle size={15} />
                            <span>Decline</span>
                          </button>

                          <button
                            onClick={() => handleAcceptAssignment(assignment._id)}
                            disabled={actionLoading}
                            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm font-bold shadow-md transition flex items-center justify-center space-x-1.5"
                          >
                            <CheckCircle size={15} />
                            <span>Accept & Deliver</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ACTIVE DELIVERIES IN PROGRESS */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs md:text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center space-x-2">
                  <div className="p-1 bg-[#FCE8E8] text-[#8F2638] rounded-lg">
                    <Bike size={15} />
                  </div>
                  <span>Active Orders in Transit ({activeDeliveries.length})</span>
                </h2>
              </div>

              {activeDeliveries.length === 0 ? (
                /* Step Pipeline when empty */
                <div className="bg-white p-5 md:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
                  <div className="text-center">
                    <p className="text-xs md:text-sm font-bold text-gray-800">No Orders in Transit Right Now</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">When you accept an incoming delivery, your step-by-step doorstep handover guide will appear here.</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-100 text-center">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70">
                      <span className="w-5 h-5 bg-[#C94C5A] text-white rounded-full flex items-center justify-center text-[10px] font-bold mx-auto mb-1">1</span>
                      <p className="text-[11px] font-bold text-gray-800">Accept Request</p>
                      <p className="text-[9.5px] text-gray-400">Within 60s</p>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70">
                      <span className="w-5 h-5 bg-amber-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold mx-auto mb-1">2</span>
                      <p className="text-[11px] font-bold text-gray-800">Kitchen Pickup</p>
                      <p className="text-[9.5px] text-gray-400">Runner OTP</p>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70">
                      <span className="w-5 h-5 bg-[#8F2638] text-white rounded-full flex items-center justify-center text-[10px] font-bold mx-auto mb-1">3</span>
                      <p className="text-[11px] font-bold text-gray-800">Head to Address</p>
                      <p className="text-[9.5px] text-gray-400">Live route nav</p>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70">
                      <span className="w-5 h-5 bg-emerald-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold mx-auto mb-1">4</span>
                      <p className="text-[11px] font-bold text-gray-800">Doorstep Handover</p>
                      <p className="text-[9.5px] text-gray-400">Customer OTP</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeDeliveries.map((ord) => {
                    const addr = ord.deliveryAddress || {};
                    return (
                      <div
                        key={ord._id}
                        onClick={() => navigate(`/delivery/orders/${ord._id}`)}
                        className="bg-white p-4 md:p-5 rounded-2xl border-2 border-emerald-300 shadow-sm hover:border-[#C94C5A] transition cursor-pointer space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-extrabold text-sm md:text-base text-gray-900 font-mono">
                              #{ord.orderNumber}
                            </span>
                            <p className="text-xs font-bold text-[#8F2638] mt-0.5">
                              {[addr.locality, addr.city, addr.pincode].filter(Boolean).join(', ') || 'Doorstep Delivery'}
                            </p>
                          </div>
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8]">
                            {ord.orderStatus.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-gray-600 border-t border-gray-100 pt-2">
                          <div className="truncate pr-2">
                            <span className="font-semibold text-[#C94C5A]">Recipient: </span>
                            <span className="font-bold text-gray-900">{addr.recipientName || ord.customerName || 'Customer'} • {addr.street || 'Address on file'}</span>
                          </div>
                          <div className="flex items-center text-[#C94C5A] font-bold text-xs space-x-1 shrink-0">
                            <span>Continue Order Flow</span>
                            <ChevronRight size={15} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Action Shortcuts Grid (4 elevated cards) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              <Link
                to="/delivery/navigation"
                className="p-3.5 bg-white rounded-2xl border border-[#F1D9DC] shadow-2xs flex flex-col justify-between hover:border-[#C94C5A] transition hover:shadow-sm group"
              >
                <div className="w-9 h-9 rounded-xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Navigation size={18} />
                </div>
                <div className="mt-3">
                  <p className="text-xs font-bold text-gray-900">Live Delivery Map</p>
                  <p className="text-[10px] text-gray-400">Routes &amp; active drops</p>
                </div>
              </Link>

              <Link
                to="/delivery/earnings"
                className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs flex flex-col justify-between hover:border-maroon transition hover:shadow-sm group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <DollarSign size={18} />
                </div>
                <div className="mt-3">
                  <p className="text-xs font-bold text-gray-900">Wallet & Payouts</p>
                  <p className="text-[10px] text-gray-400">Bank settlements</p>
                </div>
              </Link>

              <Link
                to="/delivery/history"
                className="p-3.5 bg-white rounded-2xl border border-[#F1D9DC] shadow-2xs flex flex-col justify-between hover:border-[#C94C5A] transition hover:shadow-sm group"
              >
                <div className="w-9 h-9 rounded-xl bg-[#FFF3F3] text-[#8F2638] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Clock size={18} />
                </div>
                <div className="mt-3">
                  <p className="text-xs font-bold text-gray-900">Delivery History</p>
                  <p className="text-[10px] text-gray-400">Completed doorstep drops</p>
                </div>
              </Link>

              <Link
                to="/delivery/support"
                className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs flex flex-col justify-between hover:border-maroon transition hover:shadow-sm group"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <PhoneCall size={18} />
                </div>
                <div className="mt-3">
                  <p className="text-xs font-bold text-gray-900">Fleet Support</p>
                  <p className="text-[10px] text-gray-400">24/7 Dispatch helpline</p>
                </div>
              </Link>
            </div>

          </div>

          {/* RIGHT COLUMN: RADAR, COVERAGE & HELPLINE (Col span 4 on desktop) */}
          <div className="lg:col-span-4 space-y-5 md:space-y-6">
            
            {/* GPS Live Tracking & Duty Status Ribbon Card */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5">
                  <Activity size={14} className="text-maroon" />
                  <span>Duty & Dispatch Radar</span>
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  {secondsAgo <= 1 ? 'Synced now' : `${secondsAgo}s ago`}
                </span>
              </div>

              <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/70">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                    isOnline
                      ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-emerald-500/30'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  <Radio size={22} className={isOnline ? 'animate-pulse' : ''} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-900">
                      {isOnline ? 'Active on Duty' : 'Currently Offline'}
                    </span>
                    <span
                      className={`text-[9.5px] px-2 py-0.5 rounded-full font-bold shadow-2xs ${
                        isOnline
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isOnline ? 'RADAR ON' : 'OFF DUTY'}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-gray-500 mt-0.5">
                    {isOnline ? 'Connected to doorstep dispatch' : 'Go online to receive delivery orders'}
                  </p>
                </div>
              </div>

              {/* Quick Duty Switch Button */}
              <button
                type="button"
                onClick={handleToggleOnline}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-2 transition shadow-xs ${
                  isOnline
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                    : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-500/20'
                }`}
              >
                <Power size={14} />
                <span>{isOnline ? 'PAUSE DUTY (GO OFFLINE)' : 'GO ONLINE (START ACCEPTING ORDERS)'}</span>
              </button>

              <p className="text-[11px] text-gray-500 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-gray-100">
                {isOnline
                  ? gpsActive
                    ? '✓ Live GPS telemetry active • Syncing route updates every 10s'
                    : permissionDenied
                    ? '⚠ GPS permission denied (Operating in Manual Mode)'
                    : 'Searching for GPS coordinates...'
                  : 'Toggle Online to connect to the delivery dispatch radar and accept orders.'}
              </p>

              <button
                onClick={() => fetchDashboard(false)}
                disabled={isRefreshing}
                className="w-full py-2 px-3 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition shadow-2xs"
              >
                <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-maroon' : 'text-gray-500'} />
                <span>Sync Real-Time Feed</span>
              </button>
            </div>

            {/* Service Zone & PIN Code Coverage */}
            <div className="bg-white p-5 rounded-2xl border border-[#F1D9DC] shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 flex items-center space-x-1.5">
                  <MapPin size={15} className="text-[#C94C5A]" />
                  <span>Covered Delivery Zones</span>
                </span>
                <Link to="/delivery/profile" className="text-xs font-bold text-[#C94C5A] hover:underline">
                  Edit
                </Link>
              </div>

              <div className="space-y-1.5">
                {(partner?.servicePincodes?.length ? partner.servicePincodes : partner?.serviceCities || [partner?.operatingCity || 'Active Zone']).map((zone) => (
                  <div
                    key={zone}
                    className="p-2.5 bg-[#FFF3F3]/60 hover:bg-[#FCE8E8]/60 rounded-xl border border-[#F1D9DC] flex items-center justify-between text-xs transition"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-[#C94C5A] text-white font-bold font-mono text-[10.5px] rounded-lg shadow-2xs">
                        {zone}
                      </span>
                      <span className="font-bold text-gray-900">{partner?.operatingCity || 'Serviceable Zone'}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-gray-400">Delivery Zone</span>
                  </div>
                ))}
              </div>
              <p className="text-[10.5px] text-gray-400 leading-normal">
                You will only receive delivery orders within these approved neighborhoods and PIN codes.
              </p>
            </div>

            {/* Emergency & Rider Helpdesk */}
            <div className="bg-gradient-to-br from-[#FFF3F3] to-[#FCE8E8] p-5 rounded-2xl border border-[#F1D9DC] shadow-2xs space-y-3 text-[#651B2B]">
              <div className="flex items-center space-x-2">
                <ShieldCheck size={18} className="text-[#8F2638] shrink-0" />
                <h3 className="font-bold text-xs tracking-wide uppercase">Emergency Speed Dials</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <a
                  href="tel:112"
                  className="p-2.5 bg-white/90 rounded-xl border border-[#E8A0A8] font-bold text-center hover:bg-white transition shadow-2xs block"
                >
                  <span className="block text-[10px] text-gray-500 font-medium">Emergency</span>
                  <span className="text-[#C94C5A] font-bold text-sm">112</span>
                </a>
                <a
                  href="tel:108"
                  className="p-2.5 bg-white/90 rounded-xl border border-[#E8A0A8] font-bold text-center hover:bg-white transition shadow-2xs block"
                >
                  <span className="block text-[10px] text-gray-500 font-medium">Ambulance</span>
                  <span className="text-[#C94C5A] font-bold text-sm">108</span>
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>
    </DeliveryLayout>
  );
}
