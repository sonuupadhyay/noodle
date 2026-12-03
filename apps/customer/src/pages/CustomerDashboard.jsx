import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { calculateOrderPriceSummary } from '../utils/pricing';
import {
  ShoppingBag,
  Users,
  Train,
  Plus,
  ArrowRight,
  ShieldCheck,
  HeadphonesIcon,
  Search,
  CheckCircle2,
  Clock,
  Heart,
  Tag,
  Wallet,
  Star,
  AlertTriangle,
  Bell,
  User,
  LogOut,
  MapPin,
  HelpCircle,
  Copy,
  Check,
  ChevronRight,
  ChevronDown,
  Trash2,
  X,
  FileText
} from 'lucide-react';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('tab') || 'overview';
    }
    return 'overview';
  });
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam) setActiveTab(tabParam);
    }
  }, [window.location.search]);

  // Data states
  const [user, setUser] = useState({});
  const [profile, setProfile] = useState({});
  const [orders, setOrders] = useState([]);
  const [family, setFamily] = useState([]);
  const [journeys, setJourneys] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Modals & sub-states
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    age: 30,
    gender: 'Male',
    phone: '',
    foodPreference: 'Pure Satvik',
    preferredCoach: '',
    preferredSeat: ''
  });

  const [showAddTicket, setShowAddTicket] = useState(false);
  const [newTicket, setNewTicket] = useState({
    category: 'Food Quality',
    subject: '',
    description: '',
    orderId: ''
  });

  // PNR / Journey search
  const [pnrInput, setPnrInput] = useState('');
  const [pnrLoading, setPnrLoading] = useState(false);
  const [pnrResult, setPnrResult] = useState(null);
  const [pnrError, setPnrError] = useState('');

  // Manual train entry state
  const [manualTrain, setManualTrain] = useState({
    trainNumber: '',
    trainName: '',
    journeyDate: new Date().toISOString().slice(0, 10),
    boardingStation: '',
    destinationStation: '',
    coach: '',
    seat: ''
  });

  // Profile edit state
  const [editProfile, setEditProfile] = useState({
    name: '',
    email: '',
    dietaryPreferences: ['Zero Onion', 'Zero Garlic', 'Zero Root Vegetables']
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  // Feedback banner
  const [copiedCoupon, setCopiedCoupon] = useState('');

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [
        profileRes,
        ordersRes,
        familyRes,
        journeysRes,
        couponsRes,
        favRes,
        ticketsRes,
        notifRes
      ] = await Promise.all([
        api.get('/customer/profile'),
        api.get('/orders'),
        api.get('/customer/family'),
        api.get('/customer/journeys'),
        api.get('/customer/coupons'),
        api.get('/customer/favorites'),
        api.get('/customer/tickets'),
        api.get('/customer/notifications')
      ]);

      if (profileRes.success) {
        setUser(profileRes.data?.user || {});
        setProfile(profileRes.data?.profile || {});
        setEditProfile({
          name: profileRes.data?.user?.name || '',
          email: profileRes.data?.user?.email || '',
          dietaryPreferences: profileRes.data?.profile?.dietaryPreferences || ['Zero Onion', 'Zero Garlic', 'Zero Root Vegetables']
        });
      }
      if (ordersRes.success) setOrders(ordersRes.data || []);
      if (familyRes.success) setFamily(familyRes.data || []);
      if (journeysRes.success) setJourneys(journeysRes.data || []);
      if (couponsRes.success) setCoupons(couponsRes.data || []);
      if (favRes.success) setFavorites(favRes.data || []);
      if (ticketsRes.success) setTickets(ticketsRes.data || []);
      if (notifRes.success) setNotifications(notifRes.data || []);
    } catch (err) {
      console.error('Dashboard data fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();

    // Real-Time Socket updates for customer orders
    const s = getSocket();
    const handleOrderChange = (data) => {
      console.log('⚡ [CustomerDashboard] Real-time order update received:', data);
      api.get('/orders').then((res) => {
        if (res.success && res.data) setOrders(res.data);
      }).catch(() => {});
    };

    s.on('order_updated', handleOrderChange);
    s.on('order_status_updated', handleOrderChange);

    return () => {
      s.off('order_updated', handleOrderChange);
      s.off('order_status_updated', handleOrderChange);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('pjm_customer_token');
    localStorage.removeItem('pjm_customer_user');
    navigate('/');
  };

  // Add Family Member
  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/customer/family', newMember);
      if (res.success) {
        setShowAddFamily(false);
        setNewMember({
          name: '',
          age: 35,
          gender: 'Male',
          phone: '',
          foodPreference: 'Pure Satvik',
          preferredCoach: '',
          preferredSeat: ''
        });
        fetchAllData();
      }
    } catch (err) {
      alert(err.message || 'Failed to add family member.');
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm('Remove this saved family co-passenger?')) return;
    try {
      const res = await api.delete(`/customer/family/${id}`);
      if (res.success) {
        setFamily(family.filter(m => m._id !== id));
      }
    } catch (err) {
      alert(err.message || 'Delete failed.');
    }
  };

  // Save Manual Journey
  const handleSaveJourney = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/customer/journeys', {
        ...manualTrain,
        isManual: true
      });
      if (res.success) {
        alert('Journey saved to your profile!');
        fetchAllData();
      }
    } catch (err) {
      alert(err.message || 'Could not save journey.');
    }
  };

  // PNR Search & Route Lookup
  const handleLookupPnr = async (e) => {
    e.preventDefault();
    if (!pnrInput || pnrInput.length !== 10) {
      setPnrError('Please enter a valid 10-digit Indian Railways PNR.');
      return;
    }
    setPnrLoading(true);
    setPnrError('');
    setPnrResult(null);

    try {
      const res = await api.post('/railway/verify-pnr', { pnr: pnrInput });
      if (res.success) {
        const scheduleRes = await api.get(`/railway/trains/${res.data.trainNumber}/schedule`);
        setPnrResult({
          ...res.data,
          route: scheduleRes.data?.route || []
        });

        // Also save to journeys in DB
        api.post('/customer/journeys', {
          trainNumber: res.data.trainNumber,
          trainName: res.data.trainName,
          pnr: pnrInput,
          boardingStation: res.data.boardingStation,
          destinationStation: res.data.destinationStation,
          coach: res.data.coach || 'B2',
          seat: res.data.seat || '24',
          journeyDate: res.data.journeyDate || new Date().toISOString(),
          isManual: false
        }).catch(() => {});
      }
    } catch (err) {
      setPnrError(err.message || 'PNR details not found. Please try another PNR.');
    } finally {
      setPnrLoading(false);
    }
  };

  // Raise Complaint Ticket
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/customer/tickets', newTicket);
      if (res.success) {
        alert('Complaint ticket submitted! Ticket Number: ' + res.data.ticketNumber);
        setShowAddTicket(false);
        setNewTicket({ category: 'Food Quality', subject: '', description: '', orderId: '' });
        fetchAllData();
      }
    } catch (err) {
      alert(err.message || 'Failed to submit complaint.');
    }
  };

  // Cancel an Order
  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this meal order?')) return;
    try {
      const res = await api.post(`/orders/${orderId}/cancel`, {
        reason: 'Passenger requested cancellation from dashboard'
      });
      if (res.success) {
        alert('Order cancelled successfully. Full refund initiated.');
        fetchAllData();
      }
    } catch (err) {
      alert(err.message || 'Cancellation failed.');
    }
  };

  // Save Profile Changes
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess('');
    try {
      const res = await api.put('/customer/profile', editProfile);
      if (res.success) {
        setProfileSuccess('Profile and Satvik vows updated successfully!');
        setUser(res.data.user);
        setProfile(res.data.profile);
        setTimeout(() => setProfileSuccess(''), 3000);
      }
    } catch (err) {
      alert(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const copyCouponCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(''), 2500);
  };

  const upcomingOrders = orders.filter(o => ['CONFIRMED', 'ASSIGNED', 'PREPARING', 'OUT_FOR_DELIVERY'].includes(o.orderStatus));
  const pastOrders = orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.orderStatus));

  const navItems = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'journey', label: 'My Journey', icon: Train },
    { id: 'book-food', label: 'Book Food', icon: ShoppingBag },
    { id: 'orders', label: 'My Orders', icon: FileText, badge: orders.length },
    { id: 'upcoming', label: 'Upcoming Deliveries', icon: Clock, badge: upcomingOrders.length },
    { id: 'history', label: 'Order History', icon: CheckCircle2 },
    { id: 'family', label: 'My Family & Co-Passengers', icon: Users, badge: family.length },
    { id: 'favorites', label: 'Favourite Food', icon: Heart, badge: favorites.length },
    { id: 'wallet', label: 'Wallet & Credits', icon: Wallet },
    { id: 'coupons', label: 'Coupons & Offers', icon: Tag, badge: coupons.length },
    { id: 'complaints', label: 'Complaints & Support', icon: AlertTriangle, badge: tickets.length },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: notifications.length },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'help', label: 'Help & 24x7 Helpline', icon: HeadphonesIcon }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Welcome Header - Deep Wine to Primary Red Gradient */}
      <div className="bg-[linear-gradient(155deg,#651B2B_0%,#8F2638_55%,#C94C5A_125%)] text-white p-6 sm:p-7 rounded-3xl shadow-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-white/10">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-[#F8D7DA] font-bold text-sm">卐 Jai Jinendra,</span>
            <h1 className="text-xl sm:text-2xl font-black font-display tracking-tight text-white">{user.name || 'Pavitra Passenger'}</h1>
          </div>
          <p className="text-xs text-[#FCE8E8]">
            Registered Mobile: <span className="font-mono font-bold text-white">{user.phone ? `+91 ${user.phone}` : ''}</span> • 100% Ahimsa Satvik Food Discipline
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/explore"
            className="px-5 py-2.5 bg-white hover:bg-[#FFF3F3] text-[#8F2638] font-bold text-xs rounded-xl shadow-md hover:-translate-y-0.5 active:scale-95 transition-all"
          >
            Order Food for Train
          </Link>
          <button
            onClick={handleLogout}
            className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs rounded-xl border border-white/25 transition flex items-center space-x-1.5"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Sidebar Navigation + Content Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-[#F1D9DC] shadow-card p-4 space-y-1 overflow-x-auto">
          <span className="text-[10px] font-bold text-[#94858A] uppercase tracking-widest px-3 block mb-2">
            Passenger Menu
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#C94C5A] text-white shadow-xs'
                    : 'text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#8F2638]'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Icon size={16} className={isActive ? 'text-white' : 'text-[#94858A]'} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#FCE8E8] text-[#8F2638]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Content Panel */}
        <main className="lg:col-span-9 bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 sm:p-7 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-black font-display text-slate-900 tracking-tight">Account Overview</h2>
                    <p className="text-xs text-slate-500 font-medium">Summary of your active train orders, journeys and food settings</p>
                  </div>

                  {/* Quick Stat Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200/80">
                      <span className="text-slate-500 block text-[10px] font-mono font-bold uppercase tracking-wider">Total Orders</span>
                      <span className="text-2xl font-mono font-black text-slate-900 mt-1 block">{orders.length}</span>
                    </div>
                    <div className="p-5 bg-emerald-50/60 rounded-3xl border border-emerald-200/60">
                      <span className="text-emerald-700 block text-[10px] font-mono font-bold uppercase tracking-wider">Upcoming Deliveries</span>
                      <span className="text-2xl font-mono font-black text-emerald-800 mt-1 block">{upcomingOrders.length}</span>
                    </div>
                    <div className="p-5 bg-slate-50 rounded-3xl border border-slate-200/80">
                      <span className="text-slate-500 block text-[10px] font-mono font-bold uppercase tracking-wider">Saved Family</span>
                      <span className="text-2xl font-mono font-black text-slate-900 mt-1 block">{family.length}</span>
                    </div>
                    <div className="p-5 bg-brand-50/60 rounded-3xl border border-brand-200/60">
                      <span className="text-brand-700 block text-[10px] font-mono font-bold uppercase tracking-wider">Active Coupons</span>
                      <span className="text-2xl font-mono font-black text-brand-800 mt-1 block">{coupons.length}</span>
                    </div>
                  </div>

                  {/* Active Orders Section */}
                  {upcomingOrders.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                        <Clock size={16} className="text-green-600" />
                        <span>Active Orders in Transit</span>
                      </h3>
                      <div className="space-y-3">
                        {upcomingOrders.map((ord) => (
                          <div key={ord._id} className="p-4 rounded-2xl border border-green-200 bg-green-50/40 space-y-2 flex flex-col sm:flex-row justify-between items-start sm:items-center">
                            <div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-200 text-green-900 uppercase">
                                {ord.orderStatus.replace(/_/g, ' ')}
                              </span>
                              <h4 className="font-bold text-sm text-slate-900 mt-1">{ord.orderNumber}</h4>
                              <p className="text-xs text-slate-600">
                                Train: <strong className="text-railBlue">{ord.trainNumber} - {ord.trainName}</strong> • Coach {ord.coach}, Seat {ord.seat}
                              </p>
                              <p className="text-xs text-slate-500">Delivering at: <strong>{ord.deliveryStationCode}</strong></p>
                            </div>
                            <div className="mt-3 sm:mt-0 flex flex-col sm:items-end gap-2">
                              <span className="font-bold text-base text-slate-900">₹{((ord.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}</span>
                              <Link
                                to={`/orders/${ord._id}/track`}
                                className="px-4 py-1.5 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
                              >
                                Track Live & OTP →
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Shortcuts */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <button
                      onClick={() => setActiveTab('journey')}
                      className="p-4 rounded-2xl border border-slate-200 hover:border-maroon bg-white text-left transition group shadow-sm"
                    >
                      <Train size={20} className="text-maroon mb-2 group-hover:scale-110 transition" />
                      <h4 className="font-bold text-sm text-slate-900">Check PNR / Train Route</h4>
                      <p className="text-[11px] text-slate-500 mt-1">Verify Indian Railways route and upcoming stations</p>
                    </button>
                    <Link
                      to="/explore"
                      className="p-4 rounded-2xl border border-slate-200 hover:border-maroon bg-white text-left transition group shadow-sm block"
                    >
                      <ShoppingBag size={20} className="text-maroon mb-2 group-hover:scale-110 transition" />
                      <h4 className="font-bold text-sm text-slate-900">Order Pure Jain Bhojan</h4>
                      <p className="text-[11px] text-slate-500 mt-1">Explore verified menus with Zero Onion & Garlic</p>
                    </Link>
                    <button
                      onClick={() => setActiveTab('family')}
                      className="p-4 rounded-2xl border border-slate-200 hover:border-maroon bg-white text-left transition group shadow-sm"
                    >
                      <Users size={20} className="text-maroon mb-2 group-hover:scale-110 transition" />
                      <h4 className="font-bold text-sm text-slate-900">Manage Co-Passengers</h4>
                      <p className="text-[11px] text-slate-500 mt-1">Save family member berths and food preferences</p>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: MY JOURNEY */}
              {activeTab === 'journey' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">My Train Journey & Route Timeline</h2>
                    <p className="text-xs text-slate-500">Track your train schedule, live delay status and select upcoming stations for food delivery</p>
                  </div>

                  {/* PNR Search Card */}
                  <div className="bg-cream/60 p-5 rounded-2xl border border-saffron/30 space-y-3">
                    <h3 className="font-bold text-sm text-maroon">Option A: Verify 10-Digit Indian Railways PNR</h3>
                    {pnrError && (
                      <div className="p-2.5 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
                        {pnrError}
                      </div>
                    )}
                    <form onSubmit={handleLookupPnr} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        maxLength={10}
                        required
                        value={pnrInput}
                        onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 10-digit PNR (e.g. 2415896321)..."
                        className="flex-1 px-3.5 py-2 text-xs font-mono font-bold tracking-wider border border-slate-300 rounded-xl focus:outline-none focus:border-maroon bg-white"
                      />
                      <button
                        type="submit"
                        disabled={pnrLoading}
                        className="px-5 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition disabled:opacity-50"
                      >
                        {pnrLoading ? 'Verifying...' : 'Lookup Journey'}
                      </button>
                    </form>
                  </div>

                  {/* PNR Route Timeline Display */}
                  {pnrResult && (
                    <div className="p-5 rounded-2xl border border-green-200 bg-white space-y-4 shadow-sm">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-3">
                        <div>
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded uppercase">
                            PNR Verified
                          </span>
                          <h4 className="text-base font-bold text-slate-900 mt-1">
                            {pnrResult.trainNumber} - {pnrResult.trainName}
                          </h4>
                          <p className="text-xs text-slate-500">
                            Route: {pnrResult.boardingStation} → {pnrResult.destinationStation} • Coach: {pnrResult.coach}, Berth: {pnrResult.seat}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-maroon mt-2 sm:mt-0">
                          Select an upcoming station to order food:
                        </span>
                      </div>

                      {/* Route Timeline */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
                        {pnrResult.route?.map((stn, i) => (
                          <div key={stn.stationCode} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1">
                            <span className="text-[10px] text-slate-400 block">Stop #{i + 1}</span>
                            <span className="font-bold text-sm text-slate-900 block">{stn.stationCode}</span>
                            <span className="text-[10px] text-slate-500 block truncate">{stn.stationName}</span>
                            <span className="text-[10px] font-bold text-maroon block">{stn.scheduledArrival}</span>
                            <Link
                              to={`/explore?stationCode=${stn.stationCode}&trainNumber=${pnrResult.trainNumber}&coach=${pnrResult.coach}&seat=${pnrResult.seat}`}
                              className="mt-1 block py-1 px-1.5 bg-maroon text-white font-bold text-[9px] rounded-lg shadow hover:bg-maroon-dark transition"
                            >
                              Order Food →
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Option B: Manual Train Entry */}
                  <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
                    <h3 className="font-bold text-sm text-maroon">Option B: Save Journey Manually</h3>
                    <form onSubmit={handleSaveJourney} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Train Number *</label>
                        <input
                          type="text"
                          required
                          value={manualTrain.trainNumber}
                          onChange={(e) => setManualTrain({ ...manualTrain, trainNumber: e.target.value })}
                          className="w-full p-2 border rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Train Name</label>
                        <input
                          type="text"
                          value={manualTrain.trainName}
                          onChange={(e) => setManualTrain({ ...manualTrain, trainName: e.target.value })}
                          className="w-full p-2 border rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Journey Date</label>
                        <input
                          type="date"
                          value={manualTrain.journeyDate}
                          onChange={(e) => setManualTrain({ ...manualTrain, journeyDate: e.target.value })}
                          className="w-full p-2 border rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Boarding Station Code</label>
                        <input
                          type="text"
                          value={manualTrain.boardingStation}
                          onChange={(e) => setManualTrain({ ...manualTrain, boardingStation: e.target.value.toUpperCase() })}
                          className="w-full p-2 border rounded-xl font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Destination Station Code</label>
                        <input
                          type="text"
                          value={manualTrain.destinationStation}
                          onChange={(e) => setManualTrain({ ...manualTrain, destinationStation: e.target.value.toUpperCase() })}
                          className="w-full p-2 border rounded-xl font-mono uppercase"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-slate-600 font-semibold mb-1">Coach</label>
                          <input
                            type="text"
                            value={manualTrain.coach}
                            onChange={(e) => setManualTrain({ ...manualTrain, coach: e.target.value })}
                            className="w-full p-2 border rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 font-semibold mb-1">Seat / Berth</label>
                          <input
                            type="text"
                            value={manualTrain.seat}
                            onChange={(e) => setManualTrain({ ...manualTrain, seat: e.target.value })}
                            className="w-full p-2 border rounded-xl"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-3 flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
                        >
                          Save Manual Journey Details
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Saved Journeys List */}
                  {journeys.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-bold text-sm text-slate-900">Saved Passenger Journeys</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {journeys.map((j) => (
                          <div key={j._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-maroon text-sm">{j.trainNumber} - {j.trainName}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                                {j.verificationStatus}
                              </span>
                            </div>
                            <p className="text-slate-500">Route: {j.boardingStation} → {j.destinationStation}</p>
                            <p className="text-slate-500">Coach: {j.coach} • Seat: {j.seat}</p>
                            <Link
                              to={`/explore?trainNumber=${j.trainNumber}&coach=${j.coach}&seat=${j.seat}`}
                              className="inline-block mt-2 font-bold text-maroon hover:underline text-xs"
                            >
                              Order Food for this Journey →
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: BOOK FOOD */}
              {activeTab === 'book-food' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">Book Pure Jain Food</h2>
                    <p className="text-xs text-slate-500">Select a major junction station to explore certified kitchens</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
                    {[
                      { code: 'NDLS', name: 'New Delhi Junction', state: 'Delhi' },
                      { code: 'BPL', name: 'Bhopal Junction', state: 'Madhya Pradesh' },
                      { code: 'ET', name: 'Itarsi Junction', state: 'Madhya Pradesh' },
                      { code: 'KOTA', name: 'Kota Junction', state: 'Rajasthan' },
                      { code: 'RTM', name: 'Ratlam Junction', state: 'Madhya Pradesh' },
                      { code: 'BRC', name: 'Vadodara Junction', state: 'Gujarat' },
                      { code: 'ST', name: 'Surat Junction', state: 'Gujarat' },
                      { code: 'BVI', name: 'Borivali (Mumbai)', state: 'Maharashtra' },
                      { code: 'MMCT', name: 'Mumbai Central', state: 'Maharashtra' },
                      { code: 'NGP', name: 'Nagpur Junction', state: 'Maharashtra' }
                    ].map((stn) => (
                      <Link
                        key={stn.code}
                        to={`/explore?stationCode=${stn.code}`}
                        className="p-4 rounded-2xl border border-slate-200 hover:border-maroon bg-white text-center hover:shadow-md transition group"
                      >
                        <span className="font-mono text-base font-bold text-maroon block group-hover:scale-105 transition">
                          {stn.code}
                        </span>
                        <span className="font-bold text-slate-800 text-xs block mt-1">{stn.name}</span>
                        <span className="text-[10px] text-slate-500 block">{stn.state}</span>
                        <span className="mt-2 inline-block px-2 py-0.5 bg-green-50 text-green-800 rounded font-bold text-[9px]">
                          Verified Kitchens Ready
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: MY ORDERS & TABS 5-6 (Upcoming & History) */}
              {(activeTab === 'orders' || activeTab === 'upcoming' || activeTab === 'history') && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b pb-3">
                    <div>
                      <h2 className="text-lg font-bold font-display text-maroon">
                        {activeTab === 'upcoming' ? 'Upcoming Train Deliveries' : activeTab === 'history' ? 'Past Order History' : 'All Train Meal Orders'}
                      </h2>
                      <p className="text-xs text-slate-500">Live delivery status, OTP verification codes and order receipts</p>
                    </div>

                    <div className="flex space-x-2 text-xs">
                      <button
                        onClick={() => setActiveTab('orders')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                          activeTab === 'orders' ? 'bg-maroon text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        All ({orders.length})
                      </button>
                      <button
                        onClick={() => setActiveTab('upcoming')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                          activeTab === 'upcoming' ? 'bg-maroon text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        Upcoming ({upcomingOrders.length})
                      </button>
                      <button
                        onClick={() => setActiveTab('history')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                          activeTab === 'history' ? 'bg-maroon text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        History ({pastOrders.length})
                      </button>
                    </div>
                  </div>

                  {/* List of Orders */}
                  {(() => {
                    const listToDisplay = activeTab === 'upcoming' ? upcomingOrders : activeTab === 'history' ? pastOrders : orders;
                    if (listToDisplay.length === 0) {
                      return (
                        <div className="p-12 text-center rounded-2xl border border-slate-200">
                          <ShoppingBag size={36} className="mx-auto text-slate-300 mb-2" />
                          <p className="text-xs font-semibold text-slate-700">No orders found in this section.</p>
                          <Link to="/explore" className="text-xs font-bold text-maroon hover:underline mt-2 inline-block">
                            Browse Pure Jain Menu →
                          </Link>
                        </div>
                      );
                    }
                    return (
                      <div className="space-y-4">
                        {listToDisplay.map((ord) => (
                          <div key={ord._id} className="p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                              <div>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  ord.orderStatus === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                                  ord.orderStatus === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                                  'bg-[#FCE8E8] text-[#8F2638]'
                                }`}>
                                  {ord.orderStatus.replace(/_/g, ' ')}
                                </span>
                                <h3 className="font-bold text-sm text-slate-900 mt-1">{ord.orderNumber}</h3>
                                <p className="text-xs text-slate-500">
                                  Train: <strong className="text-railBlue">{ord.trainNumber} - {ord.trainName}</strong>
                                </p>
                              </div>
                              <div className="sm:text-right">
                                <span className="text-base font-bold text-slate-900 block">
                                  ₹{((ord.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}
                                </span>
                                <span className="text-xs text-maroon font-semibold block">
                                  Coach {ord.coach} • Seat {ord.seat}
                                </span>
                              </div>
                            </div>

                            <div className="text-xs text-slate-600 bg-cream/40 p-3 rounded-xl space-y-1">
                              <p><strong>Delivery Station:</strong> {ord.deliveryStationCode}</p>
                              <p><strong>Items:</strong> {ord.items?.map(i => `${i.quantity}x ${i.foodName || 'Jain Meal'}`).join(', ')}</p>
                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() => setExpandedOrderId(expandedOrderId === ord._id ? null : ord._id)}
                                  className="text-[11px] font-bold text-railBlue hover:underline flex items-center space-x-1"
                                >
                                  <span>{expandedOrderId === ord._id ? 'Hide Price Summary' : 'View Order Price Summary (5 Rows)'}</span>
                                  <ChevronDown size={12} className={`transition-transform duration-200 ${expandedOrderId === ord._id ? 'rotate-180' : ''}`} />
                                </button>
                              </div>

                              {expandedOrderId === ord._id && (() => {
                                const dSummary = calculateOrderPriceSummary(ord.items || [], ord.coupon, {
                                  overrideDeliveryFeePaise: ord.pricing?.deliveryFeePaise,
                                  platformFeePaise: ord.pricing?.platformFeePaise || 0,
                                  feeGstPaise: ord.pricing?.feeGstPaise ?? ord.pricing?.taxPaise ?? 0,
                                  waivedReason: ord.pricing?.platformFeeSnapshot?.waivedReason || ''
                                });
                                return (
                                  <div className="mt-2 p-2.5 bg-white rounded-lg border border-slate-200 text-xs space-y-1.5 text-slate-600 font-medium animate-in fade-in duration-150">
                                    <div className="flex justify-between items-center">
                                      <span className="text-slate-700">MRP</span>
                                      <span className="font-mono font-bold text-slate-900">{dSummary.formatted.mrp}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-emerald-600 font-semibold">
                                      <span>Discount</span>
                                      <span className="font-mono font-bold">{dSummary.totalDiscountPaise > 0 ? dSummary.formatted.discount : '₹0.00'}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-slate-700">Sub Total</span>
                                      <span className="font-mono font-bold text-slate-900">{dSummary.formatted.subTotal}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-slate-700">Delivery Charges</span>
                                      <span className="font-mono font-bold text-slate-900">{dSummary.formatted.deliveryCharges}</span>
                                    </div>
                                    {(dSummary.platformFeePaise > 0 || dSummary.waivedReason) && (
                                      <div className="flex justify-between items-center">
                                        <span className="text-slate-700">Platform Fee</span>
                                        <span className="font-mono font-bold text-slate-900">{dSummary.formatted.platformFee}</span>
                                      </div>
                                    )}
                                    {dSummary.feeGstPaise > 0 && (
                                      <div className="flex justify-between items-center text-slate-500 text-[11px]">
                                        <span>GST on Platform Fee</span>
                                        <span className="font-mono font-semibold">{dSummary.formatted.feeGst}</span>
                                      </div>
                                    )}
                                    <div className="border-t border-[#F1D9DC] pt-1.5 flex justify-between items-baseline font-bold text-xs text-[#24151A]">
                                      <span>Grand Total Paid:</span>
                                      <span className="font-mono text-sm text-[#8F2638]">{dSummary.formatted.grandTotal}</span>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>

                            <div className="pt-2 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2">
                              <span className="text-[11px] text-slate-400">
                                Placed on: {new Date(ord.createdAt).toLocaleDateString()}
                              </span>
                              <div className="flex items-center space-x-2">
                                {['CONFIRMED', 'ASSIGNED'].includes(ord.orderStatus) && (
                                  <button
                                    onClick={() => handleCancelOrder(ord._id)}
                                    className="px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold"
                                  >
                                    Cancel Order
                                  </button>
                                )}
                                <Link
                                  to={`/orders/${ord._id}/track`}
                                  className="px-4 py-1.5 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
                                >
                                  Track Delivery & OTP →
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB 7: MY FAMILY & CO-PASSENGERS */}
              {activeTab === 'family' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b pb-3">
                    <div>
                      <h2 className="text-lg font-bold font-display text-maroon">My Family & Co-Passengers</h2>
                      <p className="text-xs text-slate-500">Save co-passengers for faster coach & berth ordering</p>
                    </div>
                    <button
                      onClick={() => setShowAddFamily(true)}
                      className="px-3.5 py-2 bg-maroon text-white rounded-xl font-bold text-xs shadow flex items-center space-x-1"
                    >
                      <Plus size={14} />
                      <span>Add Family Member</span>
                    </button>
                  </div>

                  {family.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl border border-slate-200">
                      <Users size={36} className="mx-auto text-slate-300 mb-2" />
                      <p className="text-xs font-semibold text-slate-700">No family members saved yet.</p>
                      <button
                        onClick={() => setShowAddFamily(true)}
                        className="text-xs font-bold text-maroon hover:underline mt-2 inline-block"
                      >
                        + Add First Member
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      {family.map((m) => (
                        <div key={m._id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2 flex flex-col justify-between">
                          <div className="space-y-1">
                            <div className="flex justify-between items-start">
                              <h4 className="font-bold text-sm text-slate-900">{m.name}</h4>
                              <button
                                onClick={() => handleDeleteMember(m._id)}
                                className="text-slate-400 hover:text-red-600 transition"
                                title="Remove member"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <p className="text-slate-500">{m.age} yrs • {m.gender} {m.phone ? `• ${m.phone}` : ''}</p>
                            <p className="text-slate-500">Preferred Coach {m.preferredCoach || 'B2'}, Seat {m.preferredSeat || '21'}</p>
                          </div>
                          <span className="inline-block px-2 py-0.5 bg-green-50 text-green-800 rounded font-semibold text-[10px] w-fit">
                            {m.foodPreference}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Family Member Modal */}
                  {showAddFamily && (
                    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border space-y-4 text-xs">
                        <div className="flex justify-between items-center border-b pb-2">
                          <h3 className="font-bold text-sm text-maroon">Add Family Co-Passenger</h3>
                          <button onClick={() => setShowAddFamily(false)} className="text-slate-400 hover:text-slate-600">
                            <X size={16} />
                          </button>
                        </div>
                        <form onSubmit={handleAddMember} className="space-y-3">
                          <div>
                            <label className="block text-slate-600 font-semibold mb-1">Full Name *</label>
                            <input
                              type="text"
                              required
                              value={newMember.name}
                              onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                              placeholder="e.g. Sarla Jain"
                              className="w-full border rounded-xl p-2.5"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-slate-600 font-semibold mb-1">Age</label>
                              <input
                                type="number"
                                value={newMember.age}
                                onChange={(e) => setNewMember({ ...newMember, age: parseInt(e.target.value, 10) })}
                                className="w-full border rounded-xl p-2.5"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-600 font-semibold mb-1">Gender</label>
                              <select
                                value={newMember.gender}
                                onChange={(e) => setNewMember({ ...newMember, gender: e.target.value })}
                                className="w-full border rounded-xl p-2.5 bg-white"
                              >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Child">Child</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="block text-slate-600 font-semibold mb-1">Dietary Vow / Preference</label>
                            <select
                              value={newMember.foodPreference}
                              onChange={(e) => setNewMember({ ...newMember, foodPreference: e.target.value })}
                              className="w-full border rounded-xl p-2.5 bg-white"
                            >
                              <option value="Pure Satvik">Pure Satvik (No Onion/Garlic/Roots)</option>
                              <option value="Temple Style">Temple Style</option>
                              <option value="Swamivatsalya">Swamivatsalya</option>
                              <option value="Fasting Food">Fasting Food (Vrat / Tithi)</option>
                              <option value="Less Oil / Less Spicy">Less Oil / Less Spicy (Senior)</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-slate-600 font-semibold mb-1">Coach</label>
                              <input
                                type="text"
                                value={newMember.preferredCoach}
                                onChange={(e) => setNewMember({ ...newMember, preferredCoach: e.target.value })}
                                placeholder="B2"
                                className="w-full border rounded-xl p-2.5"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-600 font-semibold mb-1">Seat</label>
                              <input
                                type="text"
                                value={newMember.preferredSeat}
                                onChange={(e) => setNewMember({ ...newMember, preferredSeat: e.target.value })}
                                placeholder="21"
                                className="w-full border rounded-xl p-2.5"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end space-x-2 pt-3 border-t">
                            <button
                              type="button"
                              onClick={() => setShowAddFamily(false)}
                              className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-2 bg-maroon text-white rounded-xl font-bold"
                            >
                              Save Member
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 8: FAVOURITE FOOD */}
              {activeTab === 'favorites' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">Saved Favourite Dishes</h2>
                    <p className="text-xs text-slate-500">Quick 1-click reordering for your favourite Satvik meals</p>
                  </div>

                  {favorites.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl border border-slate-200">
                      <Heart size={36} className="mx-auto text-slate-300 mb-2" />
                      <p className="text-xs font-semibold text-slate-700">No favourite dishes saved yet.</p>
                      <Link to="/explore" className="text-xs font-bold text-maroon hover:underline mt-2 inline-block">
                        Explore Dishes and click the Heart icon →
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {favorites.map((food) => (
                        <div key={food._id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2 flex flex-col justify-between">
                          <div>
                            <div className="h-32 rounded-xl bg-cream overflow-hidden mb-2">
                              <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
                            </div>
                            <h4 className="font-bold text-sm text-slate-900">{food.name}</h4>
                            <p className="text-xs text-maroon font-bold">
                              ₹{((food.discountPricePaise || food.pricePaise) / 100).toFixed(2)}
                            </p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{food.description}</p>
                          </div>
                          <Link
                            to={`/explore?foodId=${food._id}`}
                            className="w-full py-1.5 bg-maroon text-white font-bold text-xs rounded-xl shadow text-center hover:bg-maroon-dark transition block"
                          >
                            Order for Train →
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 9: WALLET & CREDITS */}
              {activeTab === 'wallet' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">Jain Rail Bhojan Passenger Wallet</h2>
                    <p className="text-xs text-slate-500">Future-ready digital credits for instant train refunds and zero-latency checkouts</p>
                  </div>

                  <div className="bg-gradient-to-br from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white p-6 rounded-3xl shadow-card space-y-4 max-w-md">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-xs uppercase tracking-wider text-[#FCE8E8]">Available Balance</span>
                      <Wallet size={24} className="text-[#F8D7DA]" />
                    </div>
                    <div className="text-3xl font-black font-display">
                      ₹0.00
                    </div>
                    <p className="text-xs font-medium text-[#FCE8E8]">
                      All cancelled train order refunds can be credited here instantly without banking clearance delays.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                    <h4 className="font-bold text-slate-800">Wallet Benefits:</h4>
                    <ul className="list-disc pl-5 space-y-1 text-slate-600">
                      <li>Instant refunds in under 60 seconds if train is diverted or cancelled.</li>
                      <li>One-click seamless checkout during fast train bookings.</li>
                      <li>Exclusive promotional cashbacks during Jain festival journeys.</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* TAB 10: COUPONS & OFFERS */}
              {activeTab === 'coupons' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">Available Coupons & Offers</h2>
                    <p className="text-xs text-slate-500">Apply these codes during checkout to enjoy exclusive discounts</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    {coupons.map((c, i) => (
                      <div key={i} className="p-4 rounded-2xl border border-[#F1D9DC] bg-[#FFF3F3] shadow-sm space-y-3 flex flex-col justify-between">
                        <div className="space-y-1">
                          <span className="px-2 py-0.5 bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8]/50 font-bold rounded text-[10px] uppercase">
                            {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${c.discountValue / 100} FLAT OFF`}
                          </span>
                          <h4 className="font-mono text-base font-bold text-[#8F2638] tracking-wider pt-1">{c.code}</h4>
                          <p className="text-[#66565A] text-[11px]">
                            {c.minOrderPaise ? `Min order ₹${c.minOrderPaise / 100}` : 'Valid on all train orders'}
                          </p>
                        </div>

                        <button
                          onClick={() => copyCouponCode(c.code)}
                          className="w-full py-1.5 bg-white border border-[#C94C5A] text-[#8F2638] hover:bg-[#C94C5A] hover:text-white rounded-xl font-bold transition flex items-center justify-center space-x-1"
                        >
                          {copiedCoupon === c.code ? (
                            <>
                              <Check size={13} className="text-green-600" />
                              <span>Code Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} />
                              <span>Copy Promo Code</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 11: COMPLAINTS & SUPPORT */}
              {activeTab === 'complaints' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b pb-3">
                    <div>
                      <h2 className="text-lg font-bold font-display text-maroon">Complaints & Grievance Tickets</h2>
                      <p className="text-xs text-slate-500">Directly resolve any delivery, food packaging or train delay issues</p>
                    </div>
                    <button
                      onClick={() => setShowAddTicket(true)}
                      className="px-3.5 py-2 bg-maroon text-white rounded-xl font-bold text-xs shadow flex items-center space-x-1"
                    >
                      <Plus size={14} />
                      <span>Raise Issue</span>
                    </button>
                  </div>

                  {tickets.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl border border-slate-200">
                      <CheckCircle2 size={36} className="mx-auto text-green-500 mb-2" />
                      <p className="text-xs font-semibold text-slate-700">No active complaints or tickets.</p>
                      <p className="text-[11px] text-slate-400 mt-1">If you encounter any delivery issue, raise a ticket here for priority resolution.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {tickets.map((t) => (
                        <div key={t._id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2 text-xs">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-mono text-[10px] text-slate-400 font-bold">{t.ticketNumber}</span>
                              <h4 className="font-bold text-sm text-slate-900 mt-0.5">{t.subject}</h4>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-saffron/30 text-maroon'
                            }`}>
                              {t.status}
                            </span>
                          </div>
                          <p className="text-slate-600">{t.description}</p>
                          <div className="text-[10px] text-slate-400 pt-1 border-t">
                            Category: {t.category} • Raised on: {new Date(t.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Raise Ticket Modal */}
                  {showAddTicket && (
                    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4 text-xs">
                        <div className="flex justify-between items-center border-b pb-2">
                          <h3 className="font-bold text-sm text-maroon">Raise Complaint Ticket</h3>
                          <button onClick={() => setShowAddTicket(false)} className="text-slate-400 hover:text-slate-600">
                            <X size={16} />
                          </button>
                        </div>
                        <form onSubmit={handleCreateTicket} className="space-y-3">
                          <div>
                            <label className="block text-slate-600 font-semibold mb-1">Issue Category *</label>
                            <select
                              value={newTicket.category}
                              onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                              className="w-full border rounded-xl p-2.5 bg-white"
                            >
                              <option value="Food Quality">Food Quality / Taste Discrepancy</option>
                              <option value="Dietary Ahimsa Breach">Dietary Ahimsa Breach</option>
                              <option value="Late Delivery">Delivery Runner Reached Late</option>
                              <option value="Coach Missed">Delivery Runner Missed Coach</option>
                              <option value="Packaging / Tamper">Packaging Torn / Tampered</option>
                              <option value="Payment / Refund">Payment / Refund Issue</option>
                              <option value="Other">Other Operational Concern</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-slate-600 font-semibold mb-1">Subject *</label>
                            <input
                              type="text"
                              required
                              value={newTicket.subject}
                              onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                              placeholder="Brief summary of the issue..."
                              className="w-full border rounded-xl p-2.5"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-600 font-semibold mb-1">Detailed Description *</label>
                            <textarea
                              rows={4}
                              required
                              value={newTicket.description}
                              onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                              placeholder="Describe what occurred, station name, train details..."
                              className="w-full border rounded-xl p-2.5"
                            />
                          </div>
                          <div className="flex justify-end space-x-2 pt-3 border-t">
                            <button
                              type="button"
                              onClick={() => setShowAddTicket(false)}
                              className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-2 bg-maroon text-white rounded-xl font-bold"
                            >
                              Submit Ticket
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 12: NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">Train & Dietary Notifications</h2>
                    <p className="text-xs text-slate-500">Live operational alerts regarding your journey and Satvik discipline</p>
                  </div>

                  <div className="space-y-3">
                    {notifications.map((n) => (
                      <div key={n.id} className="p-4 rounded-2xl border border-saffron/30 bg-cream/40 flex items-start space-x-3 text-xs">
                        <Bell size={18} className="text-maroon shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-slate-900">{n.title}</h4>
                          <p className="text-slate-600 mt-0.5">{n.message}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 13: MY PROFILE */}
              {activeTab === 'profile' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">Passenger Profile & Sacred Vows</h2>
                    <p className="text-xs text-slate-500">Manage your identity and customized dietary compliance preferences</p>
                  </div>

                  {profileSuccess && (
                    <div className="p-3 bg-green-50 text-green-800 text-xs rounded-xl border border-green-200">
                      {profileSuccess}
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-4 text-xs max-w-lg">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editProfile.name}
                        onChange={(e) => setEditProfile({ ...editProfile, name: e.target.value })}
                        className="w-full border rounded-xl p-2.5"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Mobile Number (Read Only)</label>
                      <input
                        type="text"
                        disabled
                        value={`+91 ${user.phone || ''}`}
                        className="w-full border rounded-xl p-2.5 bg-slate-100 text-slate-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
                      <input
                        type="email"
                        value={editProfile.email}
                        onChange={(e) => setEditProfile({ ...editProfile, email: e.target.value })}
                        className="w-full border rounded-xl p-2.5"
                      />
                    </div>

                    <div className="pt-2">
                      <span className="block text-slate-700 font-bold mb-2">My Dietary Vows:</span>
                      <div className="space-y-2 bg-cream/70 p-4 rounded-2xl border border-saffron/30">
                        {['Zero Onion & Garlic', 'Zero Underground Root Vegetables (Kandmool)', 'Temple Style Preparation', 'Fasting / Vrat Food Only'].map((pref) => (
                          <label key={pref} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              defaultChecked
                              className="rounded text-maroon focus:ring-maroon"
                            />
                            <span className="text-slate-800 font-medium">{pref}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="px-6 py-2.5 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition disabled:opacity-50"
                    >
                      {profileSaving ? 'Saving Changes...' : 'Save Profile Preferences'}
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 14: HELP & 24x7 HELPLINE */}
              {activeTab === 'help' && (
                <div className="space-y-6 text-xs">
                  <div>
                    <h2 className="text-lg font-bold font-display text-maroon">24x7 Train Control Desk & Support</h2>
                    <p className="text-slate-500">Need emergency assistance with a delayed train or food order? We are here 24 hours a day.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl border border-saffron/30 bg-cream/50 space-y-2">
                      <HeadphonesIcon size={24} className="text-maroon" />
                      <h4 className="font-bold text-sm text-slate-900">National Passenger Helpline</h4>
                      <p className="text-slate-600">Direct phone line for real-time train coach coordinates & delays</p>
                      <p className="font-bold text-base text-maroon pt-1">+91 98200 12345 / 1800-JAIN-MEAL</p>
                    </div>

                    <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2 shadow-sm">
                      <ShieldCheck size={24} className="text-green-700" />
                      <h4 className="font-bold text-sm text-slate-900">Ahimsa Quality Escalations</h4>
                      <p className="text-slate-600">Reach our head culinary inspector for food verification questions</p>
                      <p className="font-bold text-sm text-slate-800 pt-1">purity@pavitrajainmeals.com</p>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                    <h4 className="font-bold text-sm text-slate-900">Frequently Accessed Guides:</h4>
                    <ul className="space-y-1 text-maroon font-semibold">
                      <li><Link to="/faq" className="hover:underline">→ How to receive delivery during short 2-minute train halts?</Link></li>
                      <li><Link to="/cancellation-policy" className="hover:underline">→ What is the refund process if the train route is diverted?</Link></li>
                      <li><Link to="/jain-promise" className="hover:underline">→ Read our 10-point Sacred Jain Food Charter</Link></li>
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
