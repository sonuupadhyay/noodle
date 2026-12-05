import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { subscribeToVendorUpdates } from '../services/socket';
import {
  Bike,
  User,
  UserPlus,
  Phone,
  Star,
  Search,
  RefreshCw,
  Power,
  CheckCircle2,
  AlertCircle,
  Clock,
  MapPin,
  ShieldCheck,
  ChevronRight,
  Eye,
  X,
  CreditCard,
  FileText,
  AlertTriangle,
  Store,
  Globe,
  Sparkles
} from 'lucide-react';

export default function VendorDeliveryPartners() {
  const navigate = useNavigate();
  const [partners, setPartners] = useState([]);
  const [registeredPartners, setRegisteredPartners] = useState([]);
  const [cityWidePartners, setCityWidePartners] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    registeredCount: 0,
    cityWideCount: 0,
    available: 0,
    busy: 0,
    offline: 0,
    inactive: 0
  });
  const [loading, setLoading] = useState(true);
  const [fleetSection, setFleetSection] = useState('REGISTERED'); // 'REGISTERED' | 'CITY_WIDE' | 'ALL'
  const [filterTab, setFilterTab] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'BUSY' | 'OFFLINE'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  // Registration Modal State
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [regForm, setRegForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    vehicleType: 'Motorcycle',
    vehicleNumber: '',
    drivingLicenseNumber: '',
    aadhaarNumber: '',
    servicePincodes: []
  });
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState('');

  const fetchPartners = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/vendor/delivery-partners');
      if (res.success && res.data) {
        setPartners(res.data.partners || []);
        setRegisteredPartners(res.data.registeredPartners || []);
        setCityWidePartners(res.data.cityWidePartners || []);
        setSummary(res.data.summary || {
          total: 0,
          registeredCount: 0,
          cityWideCount: 0,
          available: 0,
          busy: 0,
          offline: 0,
          inactive: 0
        });
      }
    } catch (err) {
      console.error('Failed to load delivery partners', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners(false);
    const interval = setInterval(() => fetchPartners(true), 8000);
    return () => clearInterval(interval);
  }, []);

  // Real-time socket sync
  useEffect(() => {
    const unsubscribe = subscribeToVendorUpdates((eventData) => {
      console.log('⚡ [VendorDeliveryPartners] Live update event:', eventData);
      fetchPartners(true);
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleToggleOnline = async (partnerId) => {
    setTogglingId(partnerId);
    try {
      const res = await api.put(`/vendor/delivery-partners/${partnerId}/toggle-online`);
      if (res.success) {
        fetchPartners(true);
      }
    } catch (err) {
      alert(err.message || 'Failed to toggle status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError('');
    if (!regForm.fullName.trim()) {
      setRegError('Full Name is required');
      return;
    }
    const cleanPhone = regForm.phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      setRegError('Valid 10-digit mobile number is required');
      return;
    }

    setRegistering(true);
    try {
      const res = await api.post('/vendor/delivery-partners', {
        ...regForm,
        phone: cleanPhone
      });
      if (res.success) {
        alert('Delivery partner registered and approved successfully!');
        setShowRegisterModal(false);
        setRegForm({
          fullName: '',
          phone: '',
          email: '',
          vehicleType: 'Motorcycle',
          vehicleNumber: '',
          drivingLicenseNumber: '',
          aadhaarNumber: '',
          servicePincodes: []
        });
        fetchPartners(false);
      }
    } catch (err) {
      setRegError(err.message || 'Registration failed');
    } finally {
      setRegistering(false);
    }
  };

  // Select list based on active section
  const baseList =
    fleetSection === 'REGISTERED'
      ? registeredPartners
      : fleetSection === 'CITY_WIDE'
      ? cityWidePartners
      : partners;

  const filteredPartners = baseList.filter((p) => {
    if (filterTab === 'AVAILABLE' && p.availabilityStatus !== 'Available') return false;
    if (filterTab === 'BUSY' && p.availabilityStatus !== 'Busy') return false;
    if (filterTab === 'OFFLINE' && p.availabilityStatus !== 'Offline') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = (p.fullName || '').toLowerCase().includes(q);
      const matchPhone = (p.phone || '').includes(q);
      const matchVeh = (p.vehicle?.vehicleNumber || '').toLowerCase().includes(q);
      const matchId = (p.partnerId || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchVeh && !matchId) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold font-display text-maroon">
              Delivery Partner Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200 uppercase tracking-wider">
              Dual-Fleet Network
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage your kitchen's registered delivery runners & dispatch on-demand city-wide runners
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => fetchPartners(false)}
            className="p-2 border border-gray-200 hover:bg-gray-100 text-gray-600 rounded-xl transition"
            title="Refresh Fleet"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={() => { setRegError(''); setShowRegisterModal(true); }}
            className="px-4 py-2 bg-gradient-to-r from-maroon to-maroon-dark hover:from-maroon-dark hover:to-maroon text-white font-bold rounded-xl shadow text-xs flex items-center space-x-1.5 transition active:scale-95"
          >
            <UserPlus size={15} />
            <span>Register Dedicated Partner</span>
          </button>
        </div>
      </div>

      {/* Summary Cards at Top */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Registered */}
        <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm space-y-1">
          <div className="flex justify-between items-center text-gray-500 text-xs">
            <span className="font-semibold">My Restaurant Fleet</span>
            <Store size={18} className="text-maroon" />
          </div>
          <p className="text-2xl font-black font-display text-gray-900">{summary.registeredCount || 0}</p>
          <span className="text-[10px] text-gray-400 block">Dedicated to your kitchen</span>
        </div>

        {/* City-Wide Independent Fleet */}
        <div className="bg-blue-50/50 p-4 rounded-3xl border border-blue-200 shadow-sm space-y-1">
          <div className="flex justify-between items-center text-[#8F2638] text-xs font-semibold">
            <span>City-Wide Network</span>
            <Globe size={18} className="text-[#8F2638]" />
          </div>
          <p className="text-2xl font-black font-display text-blue-950">{summary.cityWideCount || 0}</p>
          <span className="text-[10px] text-blue-700 block">On-demand city runners</span>
        </div>

        {/* Available Now */}
        <div className="bg-emerald-50/50 p-4 rounded-3xl border border-emerald-200 shadow-sm space-y-1">
          <div className="flex justify-between items-center text-emerald-800 text-xs font-semibold">
            <span className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Available Now</span>
            </span>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black font-display text-emerald-950">{summary.available}</p>
          <span className="text-[10px] text-emerald-700 block">Ready for immediate dispatch</span>
        </div>

        {/* Busy on Delivery */}
        <div className="bg-amber-50/50 p-4 rounded-3xl border border-amber-200 shadow-sm space-y-1">
          <div className="flex justify-between items-center text-amber-800 text-xs font-semibold">
            <span className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span>Busy on Delivery</span>
            </span>
            <Clock size={18} className="text-amber-600" />
          </div>
          <p className="text-2xl font-black font-display text-amber-950">{summary.busy}</p>
          <span className="text-[10px] text-amber-700 block">Handling platform deliveries</span>
        </div>
      </div>

      {/* DUAL-MODE PRIMARY SECTION TABS (Section A vs Section B) */}
      <div className="bg-gray-100 p-1 rounded-2xl flex flex-col sm:flex-row gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => { setFleetSection('REGISTERED'); setFilterTab('ALL'); }}
          className={`flex-1 py-2.5 px-4 rounded-xl transition flex items-center justify-center space-x-2 ${
            fleetSection === 'REGISTERED'
              ? 'bg-white text-maroon shadow-sm ring-1 ring-black/5 font-extrabold'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Store size={15} />
          <span>Section A: My Registered Delivery Partners ({summary.registeredCount || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => { setFleetSection('CITY_WIDE'); setFilterTab('ALL'); }}
          className={`flex-1 py-2.5 px-4 rounded-xl transition flex items-center justify-center space-x-2 ${
            fleetSection === 'CITY_WIDE'
              ? 'bg-white text-[#8F2638] shadow-sm ring-1 ring-black/5 font-extrabold'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Globe size={15} />
          <span>Section B: City-Wide Delivery Partners ({summary.cityWideCount || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => { setFleetSection('ALL'); setFilterTab('ALL'); }}
          className={`py-2.5 px-4 rounded-xl transition flex items-center justify-center space-x-1.5 ${
            fleetSection === 'ALL'
              ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5 font-extrabold'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <span>All ({summary.total})</span>
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div className="flex space-x-2 text-xs font-semibold overflow-x-auto pb-1">
          {[
            { id: 'ALL', label: `All (${baseList.length})` },
            { id: 'AVAILABLE', label: `Available (${baseList.filter((p) => p.availabilityStatus === 'Available').length})` },
            { id: 'BUSY', label: `Busy (${baseList.filter((p) => p.availabilityStatus === 'Busy').length})` },
            { id: 'OFFLINE', label: `Offline (${baseList.filter((p) => p.availabilityStatus === 'Offline').length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl transition ${
                filterTab === tab.id
                  ? 'bg-maroon text-white font-bold shadow'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, vehicle..."
            className="w-full pl-9 pr-3 py-2 border rounded-xl bg-white text-xs focus:outline-none focus:border-maroon"
          />
        </div>
      </div>

      {/* Section Explanatory Subtitle */}
      {fleetSection === 'REGISTERED' ? (
        <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center space-x-2">
            <Store size={16} className="text-maroon shrink-0" />
            <span>
              <strong>Dedicated Restaurant Fleet:</strong> These delivery partners specifically registered with your restaurant and only receive assignments from your kitchen.
            </span>
          </div>
        </div>
      ) : fleetSection === 'CITY_WIDE' ? (
        <div className="p-3 bg-[#FFF3F3] border border-[#F1D9DC] rounded-2xl flex items-center justify-between text-xs text-[#651B2B]">
          <div className="flex items-center space-x-2">
            <Globe size={16} className="text-[#8F2638] shrink-0" />
            <span>
              <strong>City-Wide Shared Fleet:</strong> Independent approved partners available across your city. You can book them on-demand if your dedicated fleet is busy.
            </span>
          </div>
          <button
            onClick={() => navigate('/vendor/orders?tab=ready')}
            className="px-3 py-1 bg-[#8F2638] text-white rounded-xl font-bold text-[11px] shadow hover:bg-[#651B2B] shrink-0 ml-2"
          >
            Dispatch to Order →
          </button>
        </div>
      ) : null}

      {/* Partners Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : baseList.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-dashed border-gray-200 space-y-3">
          <Bike size={48} className="mx-auto text-gray-300" />
          <p className="text-base font-bold text-gray-800">
            {fleetSection === 'REGISTERED'
              ? 'No Dedicated Restaurant Partners Registered'
              : 'No City-Wide Delivery Partners Active'}
          </p>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            {fleetSection === 'REGISTERED'
              ? 'Register your dedicated delivery partners to enable instant order assignment and doorstep dispatch.'
              : 'Approved city-wide runners operating in your city will automatically appear here when online.'}
          </p>
          {fleetSection === 'REGISTERED' && (
            <button
              onClick={() => { setRegError(''); setShowRegisterModal(true); }}
              className="px-5 py-2.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold shadow inline-flex items-center space-x-1.5 text-xs transition"
            >
              <UserPlus size={14} />
              <span>Register Dedicated Delivery Partner</span>
            </button>
          )}
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-3xl border border-gray-100">
          <p className="text-sm font-semibold text-gray-600">No delivery partners found matching this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPartners.map((partner) => {
            const isAvail = partner.availabilityStatus === 'Available';
            const isBusy = partner.availabilityStatus === 'Busy';
            const isOffline = partner.availabilityStatus === 'Offline';
            const isCityWide = partner.workMode === 'CITY_WIDE';

            return (
              <div
                key={partner._id}
                className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition text-xs"
              >
                <div>
                  {/* Card Top Banner */}
                  <div className="p-4 bg-gray-50/70 border-b border-gray-100 flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        {partner.profilePhotoUrl ? (
                          <img
                            src={partner.profilePhotoUrl}
                            alt={partner.fullName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-white shadow"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-maroon to-saffron text-white font-bold flex items-center justify-center text-sm shadow">
                            {partner.fullName?.charAt(0) || 'R'}
                          </div>
                        )}
                        <span
                          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${
                            partner.isOnline ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        ></span>
                      </div>

                      <div>
                        <div className="flex items-center space-x-1.5 flex-wrap">
                          <h3 className="font-bold text-gray-900 text-sm">{partner.fullName}</h3>
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border ${
                              isCityWide
                                ? 'bg-[#FFF3F3] text-[#8F2638] border-[#F1D9DC]'
                                : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                          >
                            {isCityWide ? 'City-Wide' : 'Dedicated'}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500 font-mono">{partner.partnerId}</p>
                        <a
                          href={`tel:${partner.phone}`}
                          className="text-[11px] text-maroon font-semibold hover:underline flex items-center space-x-1 mt-0.5"
                        >
                          <Phone size={10} />
                          <span>{partner.phone}</span>
                        </a>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          isAvail
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : isBusy
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : isOffline
                            ? 'bg-gray-200 text-gray-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {partner.availabilityStatus}
                      </span>
                      <span className="text-[10px] text-amber-600 font-bold block mt-1 flex items-center justify-end space-x-0.5">
                        <Star size={11} fill="currentColor" />
                        <span>{partner.rating}</span>
                      </span>
                    </div>
                  </div>

                  {/* Details Body */}
                  <div className="p-4 space-y-3">
                    {/* Vehicle & Service Pincodes */}
                    <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 space-y-1.5 text-[11px]">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400 text-[10px] uppercase font-bold">Vehicle</span>
                        <span className="font-bold text-gray-800">
                          {partner.vehicle?.vehicleType || 'Motorcycle'} {partner.vehicle?.vehicleNumber ? `• ${partner.vehicle.vehicleNumber}` : ''}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400 text-[10px] uppercase font-bold">Serving Areas / PINs</span>
                        <span className="font-mono font-bold text-[#8F2638]">
                          {(partner.servicePincodes?.length ? partner.servicePincodes : partner.serviceCities)?.join(', ') || 'Local Zone'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400 text-[10px] uppercase font-bold">Completed Drops</span>
                        <span className="font-bold text-green-700">
                          {partner.completedDeliveries || 0} orders
                        </span>
                      </div>
                    </div>

                    {/* Active Assignment (if busy) */}
                    {isBusy && partner.activeOrders && partner.activeOrders.length > 0 && (
                      <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 space-y-1 text-[11px]">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-amber-900 flex items-center space-x-1">
                            <Clock size={12} className="text-amber-700" />
                            <span>Active Order #{partner.activeOrders[0].orderNumber}</span>
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-200 text-amber-900">
                            {partner.activeOrders[0].orderStatus}
                          </span>
                        </div>
                        <p className="text-[10px] text-amber-800">
                          {partner.activeOrders[0].deliveryAddress?.locality || partner.activeOrders[0].deliveryAddress?.city || 'Doorstep delivery'} • {partner.activeOrders[0].deliveryAddress?.pincode || ''}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedPartner(partner)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold flex items-center space-x-1 text-[11px]"
                  >
                    <Eye size={12} />
                    <span>View Profile</span>
                  </button>

                  {isCityWide ? (
                    <button
                      onClick={() => navigate('/vendor/orders?tab=ready')}
                      className="px-3 py-1.5 bg-[#8F2638] hover:bg-[#651B2B] text-white rounded-xl font-bold flex items-center space-x-1 text-[11px] shadow"
                    >
                      <span>Book Runner</span>
                      <ChevronRight size={12} />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleToggleOnline(partner._id)}
                      disabled={togglingId === partner._id}
                      className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1 text-[11px] transition ${
                        partner.isOnline
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-200'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow'
                      }`}
                    >
                      <Power size={12} />
                      <span>{partner.isOnline ? 'Set Offline' : 'Set Online'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* REGISTER DELIVERY PARTNER MODAL */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-maroon font-display flex items-center space-x-1.5">
                  <UserPlus size={18} />
                  <span>Register Dedicated Kitchen Partner</span>
                </h3>
                <p className="text-[11px] text-gray-500">
                  Onboard a verified platform delivery runner directly linked to your restaurant
                </p>
              </div>
              <button onClick={() => setShowRegisterModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            {regError && (
              <div className="p-3 bg-red-50 text-red-800 rounded-xl border border-red-200 flex items-center space-x-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{regError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Partner Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={regForm.fullName}
                  onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                  className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Mobile Number (10 Digits) *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value.replace(/\D/g, '') })}
                    className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Email Address (Optional)</label>
                  <input
                    type="email"
                    placeholder="e.g. ramesh@gmail.com"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Vehicle Type *</label>
                  <select
                    value={regForm.vehicleType}
                    onChange={(e) => setRegForm({ ...regForm, vehicleType: e.target.value })}
                    className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                  >
                    <option value="Motorcycle">Motorcycle</option>
                    <option value="Scooter">Scooter</option>
                    <option value="EV">Electric 2-Wheeler (EV)</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="OnFoot">On Foot Platform Runner</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Vehicle Registration Number</label>
                  <input
                    type="text"
                    placeholder="e.g. MP 04 AB 1234"
                    value={regForm.vehicleNumber}
                    onChange={(e) => setRegForm({ ...regForm, vehicleNumber: e.target.value.toUpperCase() })}
                    className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Driving License Number</label>
                  <input
                    type="text"
                    placeholder="e.g. MP0420210012345"
                    value={regForm.drivingLicenseNumber}
                    onChange={(e) => setRegForm({ ...regForm, drivingLicenseNumber: e.target.value.toUpperCase() })}
                    className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Aadhaar Card Number</label>
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="12-digit Aadhaar"
                    value={regForm.aadhaarNumber}
                    onChange={(e) => setRegForm({ ...regForm, aadhaarNumber: e.target.value.replace(/\D/g, '') })}
                    className="w-full p-2.5 border rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-maroon"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-[11px]">
                ✓ Registered runners are automatically approved and linked to your kitchen for instant one-click order dispatch.
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registering}
                  className="px-5 py-2 bg-maroon hover:bg-maroon-dark text-white font-bold rounded-xl shadow flex items-center space-x-1"
                >
                  {registering ? <span>Registering...</span> : <span>Confirm & Approve Partner</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PARTNER DETAIL MODAL */}
      {selectedPartner && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-gray-900">{selectedPartner.fullName}</h3>
                <p className="text-[11px] text-gray-500 font-mono">{selectedPartner.partnerId}</p>
              </div>
              <button onClick={() => setSelectedPartner(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 bg-gray-50 rounded-xl space-y-1">
                <p><strong>Mobile Phone:</strong> {selectedPartner.phone}</p>
                <p>
                  <strong>Work Mode:</strong>{' '}
                  <span className="font-bold text-maroon">
                    {selectedPartner.workMode === 'CITY_WIDE' ? 'City-Wide Independent' : 'Restaurant Dedicated'}
                  </span>
                </p>
                <p><strong>Status:</strong> {selectedPartner.availabilityStatus}</p>
                <p><strong>Rating:</strong> {selectedPartner.rating} ★ ({selectedPartner.ratingCount || 0} reviews)</p>
                <p><strong>Completed Deliveries:</strong> {selectedPartner.completedDeliveries || 0}</p>
                <p><strong>Vehicle:</strong> {selectedPartner.vehicle?.vehicleType} ({selectedPartner.vehicle?.vehicleNumber || 'No plate recorded'})</p>
                <p><strong>Area / PIN Coverage:</strong> {(selectedPartner.servicePincodes?.length ? selectedPartner.servicePincodes : selectedPartner.serviceCities)?.join(', ') || 'City-wide'}</p>
              </div>

              {selectedPartner.activeOrders && selectedPartner.activeOrders.length > 0 && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-1">
                  <strong>Current Active Task:</strong>
                  <p>Order #{selectedPartner.activeOrders[0].orderNumber}</p>
                  <p>{selectedPartner.activeOrders[0].deliveryAddress?.street || 'Home Delivery'} • {selectedPartner.activeOrders[0].deliveryAddress?.city || ''}</p>
                  <p>Status: {selectedPartner.activeOrders[0].orderStatus}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                onClick={() => setSelectedPartner(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl"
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
