import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
import DeliveryPartnerProfileModal from '../components/DeliveryPartnerProfileModal';
import DeliveryPaymentSettlementModal from '../components/DeliveryPaymentSettlementModal';
import { exportTableToCSV, exportTableToExcel } from '../utils/excelExport';
import {
  Bike,
  CheckCircle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Check,
  Ban,
  ShieldCheck,
  Star,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  FileText,
  Clock,
  X,
  Maximize2,
  RefreshCw,
  Sparkles,
  Store,
  Globe,
  History,
  FileDown,
  FileSpreadsheet
} from 'lucide-react';

export default function DeliveryPartnersView() {
  const location = useLocation();
  const [partners, setPartners] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filterOptions, setFilterOptions] = useState({ cities: [], pincodes: [], vehicleTypes: [] });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [pincodeFilter, setPincodeFilter] = useState('ALL');
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const [onlineFilter, setOnlineFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [profilePartnerId, setProfilePartnerId] = useState(null);
  const [profileInitialTab, setProfileInitialTab] = useState('overview');
  const [settlementDashboard, setSettlementDashboard] = useState(null);
  const [quickSettleItem, setQuickSettleItem] = useState(null);

  const currentUrlTab = new URLSearchParams(location.search).get('tab');
  const isSettlementsTab = currentUrlTab === 'settlements';

  // Synchronize tab from URL query
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'registration') {
      setStatusFilter('PENDING');
      setWorkModeFilter('');
      setOnlineFilter('ALL');
    } else if (tab === 'assignments' || tab === 'settlements') {
      setStatusFilter('APPROVED');
      setWorkModeFilter('');
      setOnlineFilter('ALL');
    } else if (!tab && !statusFilter) {
      setStatusFilter('');
      setWorkModeFilter('');
      setOnlineFilter('ALL');
    }
  }, [location.search]);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const statusRef = useRef(statusFilter);
  statusRef.current = statusFilter;
  const searchRef = useRef(search);
  searchRef.current = search;

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchPartners = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get('/admin/delivery-partners/directory', {
        params: {
          status: statusRef.current || 'ALL'
        }
      });
      if (res.success && res.data?.partners) {
        setPartners(res.data.partners);
        setSummary(res.data.summary || null);
        setFilterOptions(res.data.filterOptions || { cities: [], pincodes: [], vehicleTypes: [] });
        if (selectedPartner) {
          const fresh = res.data.partners.find((p) => p._id === selectedPartner._id);
          if (fresh) setSelectedPartner(fresh);
        }
      } else {
        const legacyRes = await api.get(`/admin/delivery-partners?status=${statusRef.current}`);
        if (legacyRes.success) {
          setPartners(legacyRes.data || []);
        }
      }
      if (new URLSearchParams(window.location.search).get('tab') === 'settlements') {
        const dashRes = await api.get('/admin/delivery-settlements/dashboard');
        if (dashRes.success) {
          setSettlementDashboard(dashRes.data);
        }
      }
    } catch (err) {
      try {
        const legacyRes = await api.get(`/admin/delivery-partners?status=${statusRef.current}`);
        if (legacyRes.success) setPartners(legacyRes.data || []);
      } catch (innerErr) {
        console.error(innerErr);
      }
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners(false);
  }, [statusFilter, location.search]);

  // Real-Time Socket.IO Synchronization
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeUpdates(() => {
      fetchPartners(true);
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Silent background polling every 4 seconds
  useEffect(() => {
    const poll = setInterval(() => {
      fetchPartners(true);
    }, 4000);
    return () => clearInterval(poll);
  }, []);

  // Escape key closes full screen audit
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedPartner(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStatusChange = async (partnerId, newStatus) => {
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/delivery-partners/${partnerId}/status`, { status: newStatus });
      if (res.success) {
        showToast(`Delivery Partner status updated to ${newStatus}`, 'success');
        if (selectedPartner && selectedPartner._id === partnerId) {
          setSelectedPartner((prev) => ({ ...prev, status: newStatus }));
        }
        fetchPartners(true);
      }
    } catch (err) {
      showToast(err.message || 'Status update failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Client-side search and work mode / city / pincode / vehicle / online filters
  const filteredPartners = partners.filter((p) => {
    if (workModeFilter && p.workMode !== workModeFilter) return false;
    if (cityFilter !== 'ALL' && (p.city || p.operatingCity || p.address?.city || '').toLowerCase() !== cityFilter.toLowerCase()) return false;
    if (pincodeFilter !== 'ALL' && !(p.servicePincodes || p.serviceCities || []).includes(pincodeFilter)) return false;
    if (vehicleFilter !== 'ALL' && (p.vehicleType || p.vehicle?.vehicleType || '').toLowerCase() !== vehicleFilter.toLowerCase()) return false;
    if (onlineFilter === 'ONLINE' && !p.isOnline) return false;
    if (onlineFilter === 'OFFLINE' && p.isOnline) return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const idMatch = (p.partnerCode || String(p._id)).toLowerCase().includes(q);
    const nameMatch = (p.fullName || '').toLowerCase().includes(q);
    const phoneMatch = (p.user?.phone || p.phone || p.maskedPhone || '').toLowerCase().includes(q);
    const vehicleMatch = (p.vehicle?.vehicleNumber || p.vehicleNumber || '').toLowerCase().includes(q);
    const areaMatch = [...(p.servicePincodes || []), ...(p.serviceCities || []), ...(p.serviceLocalities || [])].some((a) => (a || '').toLowerCase().includes(q));
    const cityMatch = (p.city || p.operatingCity || '').toLowerCase().includes(q);
    return idMatch || nameMatch || phoneMatch || vehicleMatch || areaMatch || cityMatch;
  });

  const handleExportDirectoryCSV = () => {
    exportTableToCSV(
      filteredPartners.map((p) => ({
        partnerId: p.partnerCode || p._id,
        fullName: p.fullName,
        phone: p.maskedPhone || p.user?.phone || '',
        email: p.maskedEmail || p.user?.email || '',
        city: p.city || p.operatingCity || '',
        serviceAreas: [...(p.servicePincodes || []), ...(p.serviceCities || [])].join(', '),
        vehicle: `${p.vehicleType || p.vehicle?.vehicleType || ''} (${p.vehicleNumber || p.vehicle?.vehicleNumber || ''})`,
        onlineStatus: p.isOnline ? 'Online' : 'Offline',
        dutyStatus: p.dutyStatus || '',
        totalAssigned: p.stats?.totalAssigned ?? p.totalDeliveries ?? 0,
        completed: p.stats?.completed ?? p.totalDeliveries ?? 0,
        cancelled: p.stats?.cancelled ?? 0,
        failed: p.stats?.failed ?? 0,
        rating: p.rating?.average ?? 4.9,
        totalEarningsRupees: ((p.stats?.totalEarningsPaise ?? p.earningsPaise?.total ?? 0) / 100).toFixed(2),
        pendingRupees: ((p.stats?.pendingEarningsPaise ?? p.earningsPaise?.pendingSettlement ?? 0) / 100).toFixed(2),
        settledRupees: ((p.stats?.settledEarningsPaise ?? p.earningsPaise?.paid ?? 0) / 100).toFixed(2),
        verificationStatus: p.status
      })),
      'Delivery_Partners_Directory.csv'
    );
  };

  const handleExportDirectoryExcel = () => {
    exportTableToExcel(
      filteredPartners.map((p) => ({
        partnerId: p.partnerCode || p._id,
        fullName: p.fullName,
        phone: p.maskedPhone || p.user?.phone || '',
        city: p.city || p.operatingCity || '',
        serviceAreas: [...(p.servicePincodes || []), ...(p.serviceCities || [])].join(', '),
        vehicle: `${p.vehicleType || p.vehicle?.vehicleType || ''} (${p.vehicleNumber || p.vehicle?.vehicleNumber || ''})`,
        onlineStatus: p.isOnline ? 'Online' : 'Offline',
        totalAssigned: p.stats?.totalAssigned ?? p.totalDeliveries ?? 0,
        completed: p.stats?.completed ?? p.totalDeliveries ?? 0,
        cancelled: p.stats?.cancelled ?? 0,
        failed: p.stats?.failed ?? 0,
        rating: p.rating?.average ?? 4.9,
        totalEarningsRupees: ((p.stats?.totalEarningsPaise ?? p.earningsPaise?.total ?? 0) / 100).toFixed(2),
        pendingRupees: ((p.stats?.pendingEarningsPaise ?? p.earningsPaise?.pendingSettlement ?? 0) / 100).toFixed(2),
        settledRupees: ((p.stats?.settledEarningsPaise ?? p.earningsPaise?.paid ?? 0) / 100).toFixed(2),
        verificationStatus: p.status
      })),
      'Delivery_Partners_Directory.xlsx',
      'Delivery Partners'
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-2 text-xs font-bold animate-slideDown border ${
          toast.type === 'error' ? 'bg-red-50 text-red-900 border-red-300' : 'bg-emerald-50 text-emerald-900 border-emerald-300'
        }`}>
          {toast.type === 'error' ? <AlertCircle size={16} className="text-red-600" /> : <CheckCircle2 size={16} className="text-emerald-600" />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[#8F2638]">Marketplace Delivery Fleet Operations & History</h1>
          <p className="text-xs text-gray-500">Click any delivery partner to inspect complete delivery history, customer & address details, chronological timelines, financial ledgers, and 3D analytics</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportDirectoryCSV}
            className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 flex items-center space-x-1.5 shadow-xs transition"
          >
            <FileDown size={14} className="text-gray-600" />
            <span>CSV</span>
          </button>
          <button
            onClick={handleExportDirectoryExcel}
            className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 flex items-center space-x-1.5 shadow-xs transition"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            onClick={() => fetchPartners(false)}
            disabled={isRefreshing}
            className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 flex items-center space-x-1.5 shadow-xs transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-maroon' : 'text-gray-500'} />
            <span>Refresh Fleet</span>
          </button>
        </div>
      </div>

      {/* Fleet Operational Summary KPI Strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-gray-500">Registered Partners</p>
            <p className="text-lg font-extrabold text-gray-900 mt-0.5">{summary.totalPartners}</p>
            <p className="text-[10px] text-emerald-700 font-semibold">{summary.approvedPartners} Approved</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-gray-500">Live Online Fleet</p>
            <p className="text-lg font-extrabold text-emerald-700 mt-0.5">{summary.onlinePartners}</p>
            <p className="text-[10px] text-gray-500">Active on duty</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-gray-500">Completed Deliveries</p>
            <p className="text-lg font-extrabold text-gray-900 mt-0.5">{summary.totalDeliveriesAll}</p>
            <p className="text-[10px] text-[#8F2638] font-semibold">{summary.activeDeliveriesNow} Active now</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-gray-500">Pending KYC Reviews</p>
            <p className="text-lg font-extrabold text-amber-700 mt-0.5">{summary.pendingVerification}</p>
            <p className="text-[10px] text-gray-500">Awaiting audit</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-gray-500">Total Partner Earnings</p>
            <p className="text-lg font-extrabold text-emerald-700 mt-0.5">₹{((summary.totalEarningsAllPaise || 0) / 100).toFixed(2)}</p>
            <p className="text-[10px] text-gray-500">Cumulative payout ledger</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <p className="text-[11px] font-medium text-gray-500">Pending Settlements</p>
            <p className="text-lg font-extrabold text-amber-700 mt-0.5">₹{((summary.pendingPayoutAllPaise || 0) / 100).toFixed(2)}</p>
            <p className="text-[10px] text-gray-500">Unsettled payable</p>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          <div className="relative w-full lg:w-96">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Partner Name, ID, mobile, city, vehicle, PIN code..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="flex items-center space-x-1.5">
              <Filter size={15} className="text-gray-400 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs border border-gray-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-maroon font-medium"
              >
                <option value="">All Partner Statuses</option>
                <option value="APPROVED">Approved Fleet</option>
                <option value="PENDING">Pending Review</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            <select
              value={workModeFilter}
              onChange={(e) => setWorkModeFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-maroon font-medium"
            >
              <option value="">All Fleet Modes</option>
              <option value="RESTAURANT_SPECIFIC">Restaurant-Specific Fleet</option>
              <option value="CITY_WIDE">City-Wide Independent Runners</option>
            </select>

            <select
              value={onlineFilter}
              onChange={(e) => setOnlineFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-maroon font-medium"
            >
              <option value="ALL">Online & Offline</option>
              <option value="ONLINE">Online Only</option>
              <option value="OFFLINE">Offline Only</option>
            </select>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-maroon font-medium"
            >
              <option value="ALL">All Cities</option>
              {filterOptions.cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              value={pincodeFilter}
              onChange={(e) => setPincodeFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-maroon font-medium"
            >
              <option value="ALL">All PIN Codes</option>
              {(filterOptions.pincodes || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            <select
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-maroon font-medium"
            >
              <option value="ALL">All Vehicles</option>
              {filterOptions.vehicleTypes.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Enriched Partners Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Partner & Contact</th>
                <th className="py-3 px-4">Fleet Mode, City & Area</th>
                <th className="py-3 px-4">Service PIN Codes</th>
                <th className="py-3 px-4">Vehicle Details</th>
                <th className="py-3 px-4">Delivery Metrics</th>
                <th className="py-3 px-4">Earnings & Payouts</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredPartners.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-gray-500 font-medium">
                    No delivery fleet partners found matching your search.
                  </td>
                </tr>
              ) : (
                filteredPartners.map((p) => (
                  <tr
                    key={p._id}
                    onClick={() => { setProfileInitialTab(isSettlementsTab ? 'earnings' : 'overview'); setProfilePartnerId(p._id); }}
                    className="hover:bg-[#FFF3F3] cursor-pointer transition"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2.5">
                        {p.profilePhotoUrl ? (
                          <img src={p.profilePhotoUrl} alt={p.fullName} className="w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#FCE8E8] text-[#8F2638] font-bold flex items-center justify-center shrink-0">
                            {p.fullName?.charAt(0) || 'P'}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${p.isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
                            <p className="font-bold text-gray-900">{p.fullName}</p>
                            {p.partnerCode && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">{p.partnerCode}</span>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {p.isOnline ? `Online (${p.dutyStatus || 'AVAILABLE'})` : 'Offline'} • {p.maskedPhone || 'N/A'}
                          </p>
                          <p className="text-[10px] text-gray-400">{p.maskedEmail || ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        p.workMode === 'CITY_WIDE'
                          ? 'bg-[#FCE8E8] text-[#8F2638] border-[#E8A0A8]'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}>
                        {p.workMode === 'CITY_WIDE' ? 'City-Wide Partner' : 'Dedicated Kitchen Fleet'}
                      </span>
                      <p className="text-[11px] font-semibold text-gray-700 mt-1">
                        {p.city || p.operatingCity || p.address?.city || 'Local Zone'}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate max-w-[150px]">
                        {(p.serviceAreas || p.serviceLocalities || []).join(', ')}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        {(p.servicePincodes?.length ? p.servicePincodes : p.serviceCities || []).map((area) => (
                          <span key={area} className="px-1.5 py-0.5 bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold rounded font-mono">
                            {area}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-gray-800">{p.vehicleType || p.vehicle?.vehicleType || 'Motorcycle'}</p>
                      <p className="text-[10px] font-mono text-gray-500">{p.vehicleNumber || p.vehicle?.vehicleNumber || 'N/A'}</p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 font-semibold text-amber-600">
                        <Star size={12} fill="currentColor" />
                        <span>{p.rating?.average || 4.9}</span>
                        <span className="text-gray-400 font-normal">• {p.stats?.totalAssigned ?? p.totalDeliveries ?? 0} total</span>
                      </div>
                      <p className="text-[10px] text-gray-600 mt-0.5">
                        <span className="text-emerald-700 font-bold">{p.stats?.completed ?? p.totalDeliveries ?? 0}</span> done •{' '}
                        <span className="text-rose-600">{p.stats?.cancelled ?? 0}</span> canc •{' '}
                        <span className="text-red-700">{p.stats?.failed ?? 0}</span> fail
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-emerald-700">₹{(((p.stats?.totalEarningsPaise ?? p.earningsPaise?.total ?? 0)) / 100).toFixed(2)}</p>
                      <p className="text-[10px] text-amber-700">Pend: ₹{(((p.stats?.pendingEarningsPaise ?? p.earningsPaise?.pendingSettlement ?? 0)) / 100).toFixed(2)}</p>
                      <p className="text-[10px] text-gray-500">Settled: ₹{(((p.stats?.settledEarningsPaise ?? p.earningsPaise?.paid ?? 0)) / 100).toFixed(2)}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        p.status === 'APPROVED' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5">
                        <button
                          onClick={() => { setProfileInitialTab(isSettlementsTab ? 'earnings' : 'history'); setProfilePartnerId(p._id); }}
                          className="px-2.5 py-1 bg-[#8F2638] text-white rounded-lg text-[11px] font-semibold hover:bg-[#651B2B] transition inline-flex items-center space-x-1"
                        >
                          <History size={12} />
                          <span>Operations & History</span>
                        </button>
                        <button
                          onClick={() => setSelectedPartner(p)}
                          className="px-2.5 py-1 bg-maroon text-white rounded-lg text-[11px] font-semibold hover:bg-maroon-dark transition inline-flex items-center space-x-1"
                        >
                          <Maximize2 size={12} />
                          <span>Inspect Fleet KYC</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DIRECT PENDING DELIVERIES SETTLEMENT QUEUE (Shown when ?tab=settlements) */}
      {isSettlementsTab && settlementDashboard && (
        <div className="bg-white rounded-xl border border-amber-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-amber-50/60 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-sm font-extrabold text-amber-950">
                Unpaid Deliveries Ready for Manual Settlement ({settlementDashboard.unpaidDeliveries?.length || 0})
              </h2>
              <p className="text-[11px] text-amber-800">
                Inspect delivery earnings and settle outstanding balances with verified Bank UTR & payment proof. Settling updates both portals immediately.
              </p>
            </div>
            <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Settled Total: ₹{((settlementDashboard.totals?.settledAmountPaise || 0) / 100).toFixed(2)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Partner</th>
                  <th className="py-2.5 px-4">Live Beneficiary Bank Details</th>
                  <th className="py-2.5 px-4">Delivery ID & Order #</th>
                  <th className="py-2.5 px-4">Locality & PIN</th>
                  <th className="py-2.5 px-4">Delivery Date</th>
                  <th className="py-2.5 px-4 text-right">Partner Earning</th>
                  <th className="py-2.5 px-4 text-right">Remaining Payable</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(settlementDashboard.unpaidDeliveries || []).map((ud) => (
                  <tr key={`${ud.orderId}_${ud.partnerMongoId}`} className="hover:bg-amber-50/30">
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-slate-900">{ud.partnerName}</span>
                      <span className="block font-mono text-[10px] text-slate-500">{ud.partnerId}</span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-slate-800 block">{ud.bankDetails?.accountHolder || ud.partnerName} • {ud.bankDetails?.bankName || 'Not Provided'}</span>
                      <span className="font-mono text-[10px] text-slate-700 select-all">
                        A/C: <b>{ud.bankDetails?.accountNumber || ud.bankDetails?.maskedAccountNumber || 'Not Provided'}</b> | IFSC: <b className="text-[#8F2638]">{ud.bankDetails?.ifsc || 'N/A'}</b>
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono font-bold text-slate-900">{ud.deliveryId}</span>
                      <span className="block font-mono text-[10px] text-[#8F2638]">{ud.orderNumber}</span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span>{ud.locality || ud.city || 'Local Delivery'}</span>
                      <span className="block text-[10px] text-slate-500">{ud.pincode || ''}</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {ud.deliveryDate ? new Date(ud.deliveryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold">₹{((ud.partnerEarningPaise || 0) / 100).toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-right font-extrabold text-amber-700">₹{((ud.remainingPayablePaise || 0) / 100).toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                        {ud.paymentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => setQuickSettleItem(ud)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition shadow-xs"
                      >
                        Settle Payment
                      </button>
                    </td>
                  </tr>
                ))}
                {(settlementDashboard.unpaidDeliveries || []).length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-emerald-700 font-semibold">
                      All delivered orders across approved partners are fully settled!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 11-TAB DELIVERY PARTNER HISTORY & FINANCIAL WORKSTATION MODAL */}
      {profilePartnerId && (
        <DeliveryPartnerProfileModal
          partnerId={profilePartnerId}
          initialTab={profileInitialTab}
          availablePartners={partners}
          onClose={() => { setProfilePartnerId(null); fetchPartners(true); }}
          onOpenKyc={(partnerObj) => {
            setProfilePartnerId(null);
            setSelectedPartner(partnerObj);
          }}
        />
      )}

      {/* QUICK SETTLE PAYMENT MODAL FROM ?tab=settlements */}
      {quickSettleItem && (
        <DeliveryPaymentSettlementModal
          partnerId={quickSettleItem.partnerMongoId}
          orderId={quickSettleItem.orderId}
          initialDelivery={quickSettleItem}
          partnerName={quickSettleItem.partnerName}
          onClose={() => setQuickSettleItem(null)}
          onSuccess={(payload) => {
            setQuickSettleItem(null);
            showToast(`Settlement ${payload?.settlement?.settlementId || ''} paid & synced in real time!`);
            fetchPartners(false);
          }}
        />
      )}

      {/* FULL-SCREEN EXECUTIVE FLEET PARTNER AUDIT WORKSTATION */}
      {selectedPartner && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col overflow-hidden animate-fadeIn">
          {/* Header */}
          <header className="bg-gradient-to-r from-maroon via-[#981528] to-maroon text-white px-6 py-3.5 border-b border-saffron/40 shadow-xl flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-4">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-saffron/30 flex items-center justify-center text-saffron shrink-0 shadow-inner">
                <Bike size={24} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] tracking-widest uppercase font-bold text-saffron bg-black/30 px-2 py-0.5 rounded">
                    Delivery Partner Audit
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    selectedPartner.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedPartner.status}
                  </span>
                  <span className="text-[10px] bg-white/20 text-cream px-2 py-0.5 rounded font-semibold">
                    {selectedPartner.vehicle?.vehicleType || 'Two-Wheeler'}
                  </span>
                </div>
                <h2 className="text-xl font-bold font-display text-white tracking-wide mt-0.5">
                  {selectedPartner.fullName}
                </h2>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setSelectedPartner(null)}
                className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border border-white/20"
              >
                <X size={16} />
                <span>Close (Esc)</span>
              </button>
            </div>
          </header>

          {/* Main Body */}
          <main className="flex-1 overflow-y-auto p-6 bg-slate-100 space-y-6">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* CARD 1: Rider Profile & KYC */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 1: Rider Identity & Verification</h3>
                    <p className="text-[11px] text-gray-500">Platform Identity & Contact</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Full Name</span>
                    <span className="font-bold text-gray-900 text-sm">{selectedPartner.fullName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Registered Phone</span>
                    <a href={`tel:${selectedPartner.user?.phone || selectedPartner.phone}`} className="font-bold text-maroon flex items-center space-x-1">
                      <Phone size={12} />
                      <span>{selectedPartner.user?.phone || selectedPartner.phone || 'N/A'}</span>
                    </a>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Aadhaar Card Number</span>
                    <span className="font-mono font-bold text-gray-900">{selectedPartner.documents?.aadhaarNumber || 'Verified on Registration'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Residential Address</span>
                    <p className="font-medium text-gray-800">{selectedPartner.address?.fullAddress || 'N/A'}</p>
                    <p className="text-gray-500 text-[11px]">{selectedPartner.address?.city} - {selectedPartner.address?.pincode}</p>
                  </div>
                </div>
              </div>

              {/* CARD 2: Vehicle & Driving License */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <Bike size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 2: Vehicle & Driving License</h3>
                    <p className="text-[11px] text-gray-500">Neighborhood Fleet Transit Clearance</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                    <span className="text-blue-900 font-bold text-[10px] uppercase block">Vehicle Registration (RC)</span>
                    <span className="font-mono font-bold text-gray-900 text-base mt-0.5 block">
                      {selectedPartner.vehicle?.vehicleNumber || selectedPartner.documents?.vehicleRcNumber || 'N/A'}
                    </span>
                    <span className="text-[11px] text-blue-700 block mt-1">
                      Vehicle Type: <strong className="text-gray-900">{selectedPartner.vehicle?.vehicleType || 'Motorcycle'}</strong>
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Driving License Number</span>
                    <span className="font-mono font-bold text-gray-900 text-sm">
                      {selectedPartner.vehicle?.drivingLicenseNumber || selectedPartner.documents?.drivingLicenseNumber || 'N/A'}
                    </span>
                  </div>

                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-[11px] flex items-center space-x-2">
                    <CheckCircle size={15} className="text-emerald-600 shrink-0" />
                    <span>Background Police Clearance: {selectedPartner.documents?.policeVerificationStatus || 'DECLARED_CLEAN'}</span>
                  </div>
                </div>
              </div>

              {/* CARD 3: Bank Details & Delivery Coverage */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Steps 3 & 4: Payout & Service Coverage</h3>
                    <p className="text-[11px] text-gray-500">Per-Delivery Payout + PIN / City Zones</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Bank Account Beneficiary</span>
                    <span className="font-bold text-gray-900">{selectedPartner.bankDetails?.accountHolder || selectedPartner.fullName}</span>
                    <p className="text-gray-600 text-[11px]">{selectedPartner.bankDetails?.bankName || 'Direct Account'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">Account Number</span>
                      <span className="font-mono font-bold text-gray-900">{selectedPartner.bankDetails?.accountNumber || '••••••••'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">IFSC</span>
                      <span className="font-mono font-bold text-maroon">{selectedPartner.bankDetails?.ifsc || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-1">
                    <span className="text-purple-900 font-bold text-[10px] uppercase block">Work Model & Distribution</span>
                    <span className="font-bold text-gray-900 text-xs block">
                      {selectedPartner.workMode === 'CITY_WIDE' ? 'City-Wide Independent Fleet' : 'Restaurant-Specific Dedicated Fleet'}
                    </span>
                    {selectedPartner.operatingCity && (
                      <p className="text-[11px] text-gray-600">
                        Operating Region: <strong>{selectedPartner.operatingCity}</strong>, {selectedPartner.operatingState || 'MP'}
                      </p>
                    )}
                    <p className="text-[11px] text-gray-600">
                      Commitment: <strong>{selectedPartner.workingHoursType || selectedPartner.serviceDetails?.preferredShifts || 'Flexible'}</strong>
                    </p>
                    {selectedPartner.selectedRestaurantIds && selectedPartner.selectedRestaurantIds.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[10px] text-gray-500 block">Associated Restaurants ({selectedPartner.selectedRestaurantIds.length}):</span>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {selectedPartner.selectedRestaurantIds.map((rid, idx) => (
                            <span key={idx} className="font-mono text-[9px] bg-white text-purple-900 px-1.5 py-0.5 rounded border border-purple-200">
                              {typeof rid === 'object' && rid?.kitchenName ? rid.kitchenName : `ID: ${String(rid).slice(-4)}`}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t">
                    <span className="text-gray-400 text-[11px] block font-medium mb-1">Assigned Service PINs & Cities</span>
                    <div className="flex flex-wrap gap-1">
                      {[...(selectedPartner.servicePincodes || []), ...(selectedPartner.serviceCities || [])].map((area) => (
                        <span key={area} className="px-2.5 py-1 bg-[#C94C5A] text-white font-bold text-xs rounded-lg shadow-xs">
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Shift & Emergency Contact</span>
                    <p className="font-semibold text-gray-800">{selectedPartner.serviceDetails?.preferredShifts || 'All Day Flexible'}</p>
                    <p className="text-[11px] text-gray-500">
                      Emergency: {selectedPartner.serviceDetails?.emergencyContactName || 'Family'} ({selectedPartner.serviceDetails?.emergencyContactPhone || 'On Record'})
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </main>

          {/* Footer Actions */}
          <footer className="bg-white border-t border-gray-200 px-6 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-gray-500">
              Delivery Partner ID: <span className="font-mono font-bold text-gray-700">{selectedPartner._id}</span>
            </div>
            <div className="flex items-center space-x-3">
              {selectedPartner.status === 'APPROVED' ? (
                <div className="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-2 border border-emerald-400/40">
                  <CheckCircle2 size={16} className="text-white animate-pulse" />
                  <span>✓ Approved Fleet Partner</span>
                </div>
              ) : (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedPartner._id, 'APPROVED')}
                  className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <CheckCircle size={16} />
                  <span>Approve Partner</span>
                </button>
              )}

              {selectedPartner.status !== 'SUSPENDED' && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedPartner._id, 'SUSPENDED')}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <Ban size={16} />
                  <span>Suspend Partner</span>
                </button>
              )}

              {selectedPartner.status !== 'REJECTED' && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedPartner._id, 'REJECTED')}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <XCircle size={16} />
                  <span>Reject</span>
                </button>
              )}

              <button
                onClick={() => setSelectedPartner(null)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition border border-gray-300"
              >
                Close
              </button>
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}
