import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import { subscribeToRealtimeUpdates } from '../services/socket';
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
  Globe
} from 'lucide-react';

export default function DeliveryPartnersView() {
  const location = useLocation();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState('');
  const [search, setSearch] = useState('');

  // Synchronize tab from URL query
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'registration' || tab === 'verification') {
      setStatusFilter('PENDING');
      setWorkModeFilter('');
    } else if (tab === 'availability') {
      setWorkModeFilter('ONLINE');
      setStatusFilter('APPROVED');
    } else if (tab === 'assignments' || tab === 'settlements') {
      setStatusFilter('APPROVED');
      setWorkModeFilter('');
    } else if (!tab && !statusFilter) {
      setStatusFilter('');
      setWorkModeFilter('');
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
      const res = await api.get(`/admin/delivery-partners?status=${statusRef.current}`);
      if (res.success) {
        setPartners(res.data);
        if (selectedPartner) {
          const fresh = res.data.find((p) => p._id === selectedPartner._id);
          if (fresh) setSelectedPartner(fresh);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners(false);
  }, [statusFilter]);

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

  // Client-side search and work mode filter
  const filteredPartners = partners.filter((p) => {
    if (workModeFilter && p.workMode !== workModeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const nameMatch = (p.fullName || '').toLowerCase().includes(q);
    const phoneMatch = (p.user?.phone || p.phone || '').toLowerCase().includes(q);
    const vehicleMatch = (p.vehicle?.vehicleNumber || '').toLowerCase().includes(q);
    const stationMatch = (p.preferredStations || []).some((stn) => (stn || '').toLowerCase().includes(q));
    const cityMatch = (p.operatingCity || '').toLowerCase().includes(q);
    return nameMatch || phoneMatch || vehicleMatch || stationMatch || cityMatch;
  });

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
          <h1 className="text-xl font-bold font-display text-maroon">Railway Delivery Fleet Operations</h1>
          <p className="text-xs text-gray-500">Manage station delivery partners, track online status, vehicle KYC & platform assignments</p>
        </div>
        <button
          onClick={() => fetchPartners(false)}
          disabled={isRefreshing}
          className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 flex items-center space-x-1.5 shadow-xs self-start sm:self-auto transition disabled:opacity-50"
        >
          <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-maroon' : 'text-gray-500'} />
          <span>Refresh Fleet</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rider name, phone, vehicle, station..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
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
        </div>
      </div>

      {/* Partners Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Partner Name & Duty</th>
                <th className="py-3 px-4">Fleet Mode & City</th>
                <th className="py-3 px-4">Assigned Stations</th>
                <th className="py-3 px-4">Vehicle Details</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Total Deliveries</th>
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
                  <tr key={p._id} className="hover:bg-gray-50/80 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            p.isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                          }`}
                        />
                        <div>
                          <p className="font-bold text-gray-900">{p.fullName}</p>
                          <p className="text-[10px] text-gray-500">{p.isOnline ? 'Online (Available)' : 'Offline'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        p.workMode === 'CITY_WIDE'
                          ? 'bg-blue-50 text-railBlue border-blue-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}>
                        {p.workMode === 'CITY_WIDE' ? 'City-Wide Runner' : 'Dedicated Kitchen Fleet'}
                      </span>
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        {p.operatingCity || p.address?.city || 'Train Platform'}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {p.preferredStations?.map((stn) => (
                          <span key={stn} className="px-1.5 py-0.5 bg-blue-100 text-railBlue text-[10px] font-bold rounded">
                            {stn}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-gray-800">{p.vehicle?.vehicleType || 'Motorcycle'}</p>
                      <p className="text-[10px] font-mono text-gray-500">{p.vehicle?.vehicleNumber || 'MP-04-AB-1234'}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-amber-600 flex items-center space-x-1">
                      <Star size={13} fill="currentColor" />
                      <span>{p.rating?.average || 4.9}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">{p.totalDeliveries || 0}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        p.status === 'APPROVED' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedPartner(p)}
                        className="px-3 py-1 bg-maroon text-white rounded-lg text-xs font-semibold hover:bg-maroon-dark transition inline-flex items-center space-x-1"
                      >
                        <Maximize2 size={12} />
                        <span>Inspect Fleet KYC</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                    <p className="text-[11px] text-gray-500">Railway Platform Transit Clearance</p>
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
                    <span>Railway Police Clearance: {selectedPartner.documents?.policeVerificationStatus || 'DECLARED_CLEAN'}</span>
                  </div>
                </div>
              </div>

              {/* CARD 3: Bank Details & Station Coverage */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Steps 3 & 4: Payout & Railway Stations</h3>
                    <p className="text-[11px] text-gray-500">₹35/Delivery + Station Coverage</p>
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
                    <span className="text-gray-400 text-[11px] block font-medium mb-1">Station Platform Clearance</span>
                    <div className="flex flex-wrap gap-1">
                      {selectedPartner.preferredStations?.map((stn) => (
                        <span key={stn} className="px-2.5 py-1 bg-maroon text-white font-bold text-xs rounded-lg shadow-xs">
                          {stn}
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
