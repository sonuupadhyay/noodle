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
  Train,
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
  PhoneCall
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
    const reason = prompt('Please specify reason for rejecting this assignment:', 'Not in station vicinity');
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

  return (
    <DeliveryLayout partnerInfo={partner} onToggleStatus={handleToggleOnline} refreshing={isRefreshing}>
      <div className="space-y-5 md:space-y-6">
        
        {/* Work Mode & Fleet Status Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-gray-200 shadow-2xs">
          <div className="flex items-center space-x-2">
            <span className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center space-x-1.5 ${
              partner?.workMode === 'RESTAURANT_SPECIFIC'
                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                : 'bg-blue-100 text-blue-900 border border-blue-200'
            }`}>
              {partner?.workMode === 'RESTAURANT_SPECIFIC' ? <Store size={13} /> : <Globe size={13} />}
              <span>
                {partner?.workMode === 'RESTAURANT_SPECIFIC'
                  ? 'Restaurant-Specific Partner'
                  : 'City-Wide Independent Runner'}
              </span>
            </span>
            <span className="text-xs text-gray-500 font-medium hidden sm:inline">
              {partner?.workMode === 'RESTAURANT_SPECIFIC'
                ? 'Orders routed exclusively from your registered kitchen(s)'
                : `Active across all kitchens in ${partner?.operatingCity || partner?.address?.city || 'city'} (${partner?.workingHoursType || 'Flexible'})`}
            </span>
          </div>

          <div className="flex items-center space-x-1.5 text-[11px] text-gray-500">
            <span>Station Hubs:</span>
            {(partner?.serviceStations?.length ? partner.serviceStations : partner?.preferredStations || []).map((s) => (
              <span key={s} className="px-1.5 py-0.5 bg-gray-100 text-gray-800 rounded font-bold font-mono text-[10px]">
                {s}
              </span>
            ))}
          </div>
        </div>
        
        {/* TOP SECTION: 4 KPI Overview Cards (Responsive 2 cols on mobile, 4 cols on desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {/* 1. Today's Earnings */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs relative overflow-hidden transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Today's Payout</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
                ₹
              </div>
            </div>
            <p className="text-xl md:text-2xl font-extrabold text-emerald-700 mt-2">
              ₹{(((stats.totalEarningsPaise || 0) / 100)).toFixed(2)}
            </p>
            <p className="text-[10px] text-gray-400 mt-1 font-medium">₹35.00 per station delivery</p>
          </div>

          {/* 2. Today's Completed Deliveries */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Today Done</span>
              <div className="w-8 h-8 rounded-xl bg-maroon/10 text-maroon flex items-center justify-center">
                <CheckCircle size={18} />
              </div>
            </div>
            <p className="text-xl md:text-2xl font-extrabold text-maroon mt-2">
              {stats.completedToday || 0}
            </p>
            <p className="text-[10px] text-gray-400 mt-1 font-medium">Direct coach drop-offs</p>
          </div>

          {/* 3. Total Fleet Deliveries */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Orders</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-railBlue flex items-center justify-center">
                <ShoppingBag size={18} />
              </div>
            </div>
            <p className="text-xl md:text-2xl font-extrabold text-gray-900 mt-2">
              {partner?.totalDeliveries || 0}
            </p>
            <p className="text-[10px] text-gray-400 mt-1 font-medium">Lifetime platform deliveries</p>
          </div>

          {/* 4. Fleet Rating */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Passenger Rating</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                ★
              </div>
            </div>
            <p className="text-xl md:text-2xl font-extrabold text-amber-600 mt-2">
              {partner?.rating?.average || 4.9} <span className="text-xs text-gray-400 font-normal">/ 5.0</span>
            </p>
            <p className="text-[10px] text-gray-400 mt-1 font-medium">Satvik food handling certified</p>
          </div>
        </div>

        {/* RESPONSIVE MULTI-COLUMN LAYOUT (Big screen: 8 cols left, 4 cols right. Small screen: 1 col stack) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
          
          {/* LEFT COLUMN: ACTIVE DISPATCH OPERATIONS (Col span 8 on desktop) */}
          <div className="lg:col-span-8 space-y-5 md:space-y-6">
            
            {/* INCOMING ASSIGNMENTS */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs md:text-sm font-extrabold text-gray-800 uppercase tracking-wider flex items-center space-x-2">
                  <ShoppingBag size={16} className="text-maroon" />
                  <span>Incoming Delivery Requests ({newAssignments.length})</span>
                </h2>
                {newAssignments.length > 0 && (
                  <span className="text-[10px] md:text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 animate-pulse">
                    Action Required
                  </span>
                )}
              </div>

              {newAssignments.length === 0 ? (
                <div className="bg-white p-8 md:p-10 rounded-2xl border border-dashed border-gray-200 text-center">
                  <Bike size={36} className="mx-auto text-gray-300 mb-2.5" />
                  <p className="text-sm font-bold text-gray-800">No Pending Requests</p>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto mt-1 leading-relaxed">
                    {isOnline
                      ? 'Keep this window active. Food orders ready at Jain kitchens for your assigned railway platforms will alert you here in real time.'
                      : 'Switch your duty status to ONLINE to start receiving train platform delivery requests.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 md:space-y-4">
                  {newAssignments.map((assignment) => {
                    const ord = assignment.order;
                    if (!ord) return null;
                    return (
                      <div
                        key={assignment._id}
                        className="bg-white rounded-2xl border-2 border-saffron/60 p-4 md:p-5 shadow-sm space-y-3.5 relative overflow-hidden transition hover:shadow-md"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-extrabold text-sm md:text-base text-gray-900 font-mono">
                                #{ord.orderNumber}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md text-[10px] md:text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                +₹35.00 Payout
                              </span>
                            </div>
                            <p className="text-xs md:text-sm font-bold text-railBlue mt-1 flex items-center space-x-1.5">
                              <Train size={14} />
                              <span>
                                {ord.trainNumber} - {ord.trainName}
                              </span>
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="px-3 py-1 rounded-lg bg-maroon text-white font-mono font-bold text-xs md:text-sm shadow-xs">
                              {ord.deliveryStationCode}
                            </span>
                            <p className="text-[10px] md:text-xs text-gray-500 mt-1 font-medium">ETA: {ord.expectedArrival}</p>
                          </div>
                        </div>

                        <div className="bg-cream/60 p-3 rounded-xl border border-saffron/20 text-xs space-y-1.5">
                          <div className="flex items-center justify-between text-gray-700">
                            <span className="font-bold flex items-center space-x-1.5 text-gray-900">
                              <Store size={14} className="text-maroon shrink-0" />
                              <span>{ord.vendor?.kitchenName || 'Jain Kitchen'}</span>
                            </span>
                            <span className="font-extrabold text-maroon bg-white px-2 py-0.5 rounded border border-maroon/20">
                              Coach {ord.coach} • Seat {ord.seat}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-600 truncate">
                            Pickup Kitchen: {ord.vendor?.address?.fullAddress || 'Near Railway Station Outer'}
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
                <h2 className="text-xs md:text-sm font-extrabold text-gray-800 uppercase tracking-wider flex items-center space-x-2">
                  <Bike size={16} className="text-railBlue" />
                  <span>Active Orders in Transit ({activeDeliveries.length})</span>
                </h2>
              </div>

              {activeDeliveries.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-gray-200 text-center text-xs text-gray-400 font-medium">
                  No deliveries currently in progress.
                </div>
              ) : (
                <div className="space-y-3">
                  {activeDeliveries.map((ord) => (
                    <div
                      key={ord._id}
                      onClick={() => navigate(`/delivery/orders/${ord._id}`)}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-maroon transition cursor-pointer space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-extrabold text-sm md:text-base text-gray-900 font-mono">
                            #{ord.orderNumber}
                          </span>
                          <p className="text-xs font-bold text-railBlue mt-0.5">
                            Train {ord.trainNumber} • Platform {ord.platformNumber || 'TBD'} ({ord.deliveryStationCode})
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          {ord.orderStatus.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-600 border-t border-gray-100 pt-2">
                        <div>
                          <span className="font-semibold text-maroon">Passenger Berth: </span>
                          <span className="font-bold text-gray-900">Coach {ord.coach}, Seat {ord.seat}</span>
                        </div>
                        <div className="flex items-center text-maroon font-bold text-xs space-x-1">
                          <span>Continue Order Flow</span>
                          <ChevronRight size={15} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Action Shortcuts */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-2">
              <Link
                to="/delivery/navigation"
                className="p-4 bg-white rounded-2xl border border-gray-200 shadow-xs flex items-center space-x-3 hover:border-maroon transition hover:shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-railBlue flex items-center justify-center shrink-0">
                  <Navigation size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Live Station Map</p>
                  <p className="text-[10px] text-gray-400">Routes & platform radar</p>
                </div>
              </Link>

              <Link
                to="/delivery/earnings"
                className="p-4 bg-white rounded-2xl border border-gray-200 shadow-xs flex items-center space-x-3 hover:border-maroon transition hover:shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <DollarSign size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Wallet & Payouts</p>
                  <p className="text-[10px] text-gray-400">Bank settlements</p>
                </div>
              </Link>

              <Link
                to="/delivery/support"
                className="col-span-2 md:col-span-1 p-4 bg-white rounded-2xl border border-gray-200 shadow-xs flex items-center space-x-3 hover:border-maroon transition hover:shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <PhoneCall size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Fleet Support</p>
                  <p className="text-[10px] text-gray-400">Platform assistance</p>
                </div>
              </Link>
            </div>

          </div>

          {/* RIGHT COLUMN: RADAR, COVERAGE & HELPLINE (Col span 4 on desktop) */}
          <div className="lg:col-span-4 space-y-5 md:space-y-6">
            
            {/* GPS Live Tracking & Duty Status Ribbon Card */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Duty & Dispatch</span>
                <span className="text-[10px] text-gray-400 font-mono">
                  {secondsAgo <= 1 ? 'Synced now' : `${secondsAgo}s ago`}
                </span>
              </div>

              <div className="flex items-center space-x-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                    isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  <Radio size={22} className={isOnline ? 'animate-pulse text-emerald-600' : ''} />
                </div>
                <div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-sm font-bold text-gray-900">
                      {isOnline ? 'Active on Station Duty' : 'Currently Offline'}
                    </span>
                  </div>
                  <span
                    className={`inline-block mt-0.5 text-[9px] px-2 py-0.5 rounded-full font-bold ${
                      isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {isOnline ? 'LIVE GPS RADAR ON' : 'OFF DUTY'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-gray-100">
                {isOnline
                  ? gpsActive
                    ? '✓ GPS telemetry active • Pinging platform server every 10s'
                    : permissionDenied
                    ? '⚠ GPS permission denied (Operating in Manual Mode)'
                    : 'Searching for GPS coordinates...'
                  : 'Toggle Online at the top bar to connect to the station dispatch radar.'}
              </p>

              <button
                onClick={() => fetchDashboard(false)}
                disabled={isRefreshing}
                className="w-full py-2 px-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition"
              >
                <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-maroon' : 'text-gray-500'} />
                <span>Sync Real-Time Feed</span>
              </button>
            </div>

            {/* Station Coverage Tags */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800 flex items-center space-x-1.5">
                  <MapPin size={15} className="text-maroon" />
                  <span>Covered Railway Stations</span>
                </span>
                <Link to="/delivery/profile" className="text-xs font-bold text-maroon hover:underline">
                  Edit
                </Link>
              </div>

              <div className="flex flex-wrap gap-2">
                {partner?.preferredStations?.length > 0 ? (
                  partner.preferredStations.map((stn) => (
                    <span
                      key={stn}
                      className="px-3 py-1 bg-blue-50 border border-blue-200 text-railBlue font-bold text-xs rounded-xl shadow-2xs"
                    >
                      {stn}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-400">No station codes configured</span>
                )}
              </div>
              <p className="text-[11px] text-gray-400 leading-normal">
                You will only receive food orders departing from or arriving at these approved station codes.
              </p>
            </div>

            {/* Emergency & Railway Helpdesk */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3 text-amber-950">
              <div className="flex items-center space-x-2">
                <ShieldCheck size={18} className="text-amber-800 shrink-0" />
                <h3 className="font-bold text-xs tracking-wide uppercase">Railway Emergency Speed Dials</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <a
                  href="tel:139"
                  className="p-2.5 bg-white/90 rounded-xl border border-amber-300 font-bold text-center hover:bg-white transition shadow-2xs block"
                >
                  <span className="block text-[10px] text-gray-500 font-medium">RailMadad</span>
                  <span className="text-maroon font-bold text-sm">139</span>
                </a>
                <a
                  href="tel:182"
                  className="p-2.5 bg-white/90 rounded-xl border border-amber-300 font-bold text-center hover:bg-white transition shadow-2xs block"
                >
                  <span className="block text-[10px] text-gray-500 font-medium">Railway Police</span>
                  <span className="text-maroon font-bold text-sm">182</span>
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>
    </DeliveryLayout>
  );
}
