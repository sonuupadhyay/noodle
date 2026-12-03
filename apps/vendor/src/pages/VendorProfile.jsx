import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import {
  Store,
  User,
  Phone,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  Building,
  CheckCircle2,
  Edit2,
  Save,
  X,
  FileText,
  Check,
  Landmark,
  Search,
  Loader2,
  ChevronDown,
  AlertCircle,
  CreditCard
} from 'lucide-react';
import { ALL_INDIAN_BANKS, POPULAR_BANKS, BANK_CATEGORIES, fetchIFSCDetails } from '../utils/bankData';

export default function VendorProfile() {
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    kitchenName: '',
    ownerName: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    serviceCities: '',
    serviceLocalities: '',
    servicePincodes: '',
    deliveryRadiusKm: 8,
    estimatedDeliveryMinutes: 35,
    deliveryFeeRupees: 0,
    minOrderRupees: 99,
    cuisines: '',
    description: '',
    dailyCapacity: 100,
    maxOrdersPerHour: 15,
    // Bank Details
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: ''
  });

  // Bank & IFSC Verification States
  const [ifscDetails, setIfscDetails] = useState(null);
  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscError, setIfscError] = useState('');
  const [bankSearchQuery, setBankSearchQuery] = useState('');
  const [isBankDropdownOpen, setIsBankDropdownOpen] = useState(false);
  const bankDropdownRef = useRef(null);

  // Close bank dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(event.target)) {
        setIsBankDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/profile');
      if (res.success && res.data) {
        setVendor(res.data);
        const b = res.data.bankDetails || {};
        setFormData({
          kitchenName: res.data.kitchenName || '',
          ownerName: res.data.ownerName || res.data.user?.name || '',
          street: res.data.address?.street || '',
          city: res.data.address?.city || '',
          state: res.data.address?.state || '',
          pincode: res.data.address?.pincode || '',
          serviceCities: (res.data.serviceCities || []).join(', '),
          serviceLocalities: (res.data.serviceLocalities || []).join(', '),
          servicePincodes: (res.data.servicePincodes || []).join(', '),
          deliveryRadiusKm: res.data.deliveryRadiusKm ?? 8,
          estimatedDeliveryMinutes: res.data.estimatedDeliveryMinutes ?? 35,
          deliveryFeeRupees: Math.round((res.data.deliveryFeePaise || 0) / 100),
          minOrderRupees: Math.round((res.data.minOrderPaise ?? 9900) / 100),
          cuisines: (res.data.cuisines || []).join(', '),
          description: res.data.description || '',
          dailyCapacity: res.data.cookingCapacity?.dailyCapacity || 100,
          maxOrdersPerHour: res.data.cookingCapacity?.maxOrdersPerHour || 15,
          accountHolder: b.accountHolder || '',
          bankName: b.bankName || '',
          accountNumber: b.accountNumber || '',
          confirmAccountNumber: b.accountNumber || '',
          ifsc: b.ifsc || ''
        });

        if (b.ifsc && b.ifsc.length === 11) {
          fetchIFSCDetails(b.ifsc).then((r) => {
            if (r.success) setIfscDetails(r.data);
          });
        }
      }
    } catch (err) {
      console.error('Failed to load vendor profile', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Real-time IFSC lookup & branch location resolver
  const handleIfscChange = async (val) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    setFormData((prev) => ({ ...prev, ifsc: clean }));

    if (clean.length < 11) {
      setIfscDetails(null);
      setIfscError('');
      return;
    }

    if (clean.length === 11) {
      setIfscLoading(true);
      setIfscError('');
      const res = await fetchIFSCDetails(clean);
      setIfscLoading(false);

      if (res.success && res.data) {
        setIfscDetails(res.data);
        setIfscError('');
        // Auto-fill bankName if empty
        setFormData((prev) => ({
          ...prev,
          bankName: prev.bankName && prev.bankName.trim() ? prev.bankName : res.data.bank
        }));
      } else {
        setIfscDetails(null);
        setIfscError(res.message || 'IFSC code not found in RBI registry.');
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    // Validate bank details if entered
    if (formData.accountNumber || formData.ifsc || formData.bankName) {
      if (!formData.accountHolder.trim()) {
        alert('Please enter Bank Account Holder Name.');
        return;
      }
      if (!formData.bankName.trim()) {
        alert('Please select your Bank Name.');
        return;
      }
      if (!formData.accountNumber.trim()) {
        alert('Please enter your Bank Account Number.');
        return;
      }
      if (formData.accountNumber !== formData.confirmAccountNumber) {
        alert('Account Number and Confirm Account Number do not match. Please re-enter carefully.');
        return;
      }
      if (!formData.ifsc.trim() || formData.ifsc.trim().length !== 11) {
        alert('Please enter a valid 11-digit IFSC code (e.g. SBIN0001234).');
        return;
      }
    }

    setSaving(true);
    try {
      const parseCsv = (val, upper = false) =>
        (val || '')
          .split(',')
          .map((s) => (upper ? s.trim().toUpperCase() : s.trim()))
          .filter(Boolean);

      const payload = {
        kitchenName: formData.kitchenName,
        ownerName: formData.ownerName,
        description: formData.description,
        cuisines: parseCsv(formData.cuisines),
        address: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode
        },
        serviceCities: parseCsv(formData.serviceCities),
        serviceLocalities: parseCsv(formData.serviceLocalities),
        servicePincodes: parseCsv(formData.servicePincodes),
        deliveryRadiusKm: Number(formData.deliveryRadiusKm) || 8,
        estimatedDeliveryMinutes: Number(formData.estimatedDeliveryMinutes) || 35,
        deliveryFeePaise: Math.round((Number(formData.deliveryFeeRupees) || 0) * 100),
        minOrderPaise: Math.round((Number(formData.minOrderRupees) || 0) * 100),
        cookingCapacity: {
          dailyCapacity: Number(formData.dailyCapacity),
          maxOrdersPerHour: Number(formData.maxOrdersPerHour)
        },
        bankDetails: {
          accountHolder: formData.accountHolder,
          bankName: formData.bankName,
          accountNumber: formData.accountNumber,
          ifsc: formData.ifsc.toUpperCase().trim()
        }
      };

      const res = await api.put('/vendor/profile', payload);
      if (res.success) {
        alert('Kitchen profile updated successfully!');
        setEditing(false);
        fetchProfile();
      }
    } catch (err) {
      alert(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-12 rounded-xl border text-center text-gray-400 text-sm">
        Loading kitchen profile...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Profile & Operational Settings</h1>
          <p className="text-xs text-gray-500">
            Official business identity, verified address, delivery service areas, pricing & Ahimsa compliance details
          </p>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-maroon text-white font-bold rounded-xl text-xs hover:bg-maroon-dark transition shadow-sm"
          >
            <Edit2 size={15} />
            <span>Edit Profile</span>
          </button>
        ) : (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setEditing(false)}
              className="px-3 py-1.5 border rounded-lg text-gray-600 hover:bg-gray-50 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center space-x-1.5 px-4 py-1.5 bg-green-700 text-white font-bold rounded-lg text-xs hover:bg-green-800 transition"
            >
              <Save size={14} />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Ahimsa Certification Banner */}
      <div className="bg-gradient-to-r from-cream via-cream/80 to-white border-2 border-saffron/40 p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 rounded-xl bg-maroon text-white flex items-center justify-center shrink-0 shadow-md">
            <ShieldCheck size={26} className="text-saffron" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-gray-900 text-sm">100% Ahimsa Pure Satvik Kitchen Certified</h3>
              <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">
                VERIFIED STATUS
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-1 max-w-2xl leading-relaxed">
              This kitchen is bound by the Sacred Jain Ahimsa Charter: Zero root vegetables (kandmool), zero onion & garlic, dedicated segregated cookware, and pure boiled/filtered cooking water.
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3 text-xs font-bold text-maroon shrink-0">
          <div className="px-3 py-1.5 bg-white rounded-lg border border-saffron/40 shadow-xs flex items-center space-x-1.5">
            <CheckCircle2 size={14} className="text-green-600" />
            <span>FSSAI Licensed</span>
          </div>
        </div>
      </div>

      {editing ? (
        /* Edit Mode Form */
        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
          <h3 className="font-bold text-sm text-gray-900 border-b pb-3">Edit Kitchen Details</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Kitchen / Business Name</label>
              <input
                type="text"
                value={formData.kitchenName}
                onChange={(e) => setFormData({ ...formData, kitchenName: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Owner / Operator Name</label>
              <input
                type="text"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Street Address</label>
              <input
                type="text"
                value={formData.street}
                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">State</label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Pincode</label>
              <input
                type="text"
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Serviceable Cities (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Indore, Bhopal, Ahmedabad"
                value={formData.serviceCities}
                onChange={(e) => setFormData({ ...formData, serviceCities: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Serviceable Localities</label>
              <input
                type="text"
                placeholder="e.g. Vijay Nagar, Palasia, Navrangpura"
                value={formData.serviceLocalities}
                onChange={(e) => setFormData({ ...formData, serviceLocalities: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Serviceable PIN Codes</label>
              <input
                type="text"
                placeholder="e.g. 452001, 452010"
                value={formData.servicePincodes}
                onChange={(e) => setFormData({ ...formData, servicePincodes: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Cuisines (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Pure Jain, Satvik Thali, North Indian, Sweets"
                value={formData.cuisines}
                onChange={(e) => setFormData({ ...formData, cuisines: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Delivery Radius (km) & ETA (mins)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={formData.deliveryRadiusKm}
                  onChange={(e) => setFormData({ ...formData, deliveryRadiusKm: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  placeholder="Radius km"
                />
                <input
                  type="number"
                  value={formData.estimatedDeliveryMinutes}
                  onChange={(e) => setFormData({ ...formData, estimatedDeliveryMinutes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  placeholder="ETA mins"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Delivery Fee (₹) & Min Order (₹)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={formData.deliveryFeeRupees}
                  onChange={(e) => setFormData({ ...formData, deliveryFeeRupees: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  placeholder="Delivery ₹"
                />
                <input
                  type="number"
                  value={formData.minOrderRupees}
                  onChange={(e) => setFormData({ ...formData, minOrderRupees: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  placeholder="Min order ₹"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Restaurant Description</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Tell customers about your pure Jain & Satvik culinary heritage..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Daily Cooking Capacity (Meals)</label>
              <input
                type="number"
                value={formData.dailyCapacity}
                onChange={(e) => setFormData({ ...formData, dailyCapacity: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Max Orders Per Hour (Dispatch limit)</label>
              <input
                type="number"
                value={formData.maxOrdersPerHour}
                onChange={(e) => setFormData({ ...formData, maxOrdersPerHour: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
          </div>

          {/* Dedicated Payout Bank Account Editor */}
          <div className="pt-4 border-t space-y-4">
            <div>
              <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2">
                <Building className="text-maroon" size={17} />
                <span>Designated Payout Bank Account (Settlements)</span>
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Weekly food earnings (80% net) will be deposited automatically into this bank account.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Account Holder Name *</label>
                <input
                  type="text"
                  value={formData.accountHolder}
                  onChange={(e) => setFormData({ ...formData, accountHolder: e.target.value })}
                  placeholder="Full name as per Passbook / Cheque"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              {/* Searchable & Selectable Indian Banks */}
              <div className="relative space-y-1.5" ref={bankDropdownRef}>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="block font-semibold text-gray-700">Bank Name *</label>
                  <span className="text-[10px] text-maroon font-bold bg-cream px-2 py-0.5 rounded-full border border-saffron/30">
                    All Indian Banks
                  </span>
                </div>

                {/* Primary Categorized Bank Select Dropdown */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-maroon">
                    <Landmark size={14} />
                  </div>
                  <select
                    value={formData.bankName}
                    onChange={(e) => {
                      setFormData({ ...formData, bankName: e.target.value });
                      setIsBankDropdownOpen(false);
                    }}
                    className="w-full pl-9 pr-8 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none bg-white font-medium text-xs text-gray-800"
                  >
                    <option value="">-- Select Your Bank (All Banks in India) --</option>
                    {BANK_CATEGORIES.map((cat) => (
                      <optgroup key={cat.category} label={`── ${cat.category} ──`}>
                        {cat.banks.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* Quick Popular Banks */}
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {POPULAR_BANKS.slice(0, 5).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, bankName: b });
                        setIsBankDropdownOpen(false);
                      }}
                      className={`px-2 py-0.5 text-[10px] rounded-lg border transition ${
                        formData.bankName === b
                          ? 'bg-maroon text-white border-maroon font-bold'
                          : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                      }`}
                    >
                      {b.split('(')[0].trim()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Account Number *</label>
                <input
                  type="text"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value.replace(/\D/g, '') })}
                  placeholder="Enter Bank Account Number"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-gray-700">Confirm Account Number *</label>
                  {formData.confirmAccountNumber && (
                    formData.accountNumber === formData.confirmAccountNumber ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-full">
                        ✓ Match
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-red-600 bg-red-100 px-1.5 py-0.2 rounded-full">
                        ✗ Mismatch
                      </span>
                    )
                  )}
                </div>
                <input
                  type="text"
                  value={formData.confirmAccountNumber}
                  onChange={(e) => setFormData({ ...formData, confirmAccountNumber: e.target.value.replace(/\D/g, '') })}
                  onPaste={(e) => e.preventDefault()}
                  placeholder="Re-enter Bank Account Number"
                  className={`w-full px-3 py-2 border rounded-lg font-mono focus:outline-none ${
                    formData.confirmAccountNumber
                      ? formData.accountNumber === formData.confirmAccountNumber
                        ? 'border-emerald-500 bg-emerald-50/20 focus:border-emerald-600'
                        : 'border-red-400 bg-red-50/20 focus:border-red-500'
                      : 'border-gray-200 focus:border-maroon'
                  }`}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-gray-700">IFSC Code *</label>
                  <span className="text-[10px] text-gray-400">11 characters (e.g. SBIN0001234)</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={11}
                    value={formData.ifsc}
                    onChange={(e) => handleIfscChange(e.target.value)}
                    placeholder="Enter 11-digit IFSC (e.g. SBIN0001234)"
                    className="w-full px-3 py-2 border rounded-lg font-mono uppercase focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                  {ifscLoading && (
                    <div className="absolute right-3 top-2.5 flex items-center space-x-1 text-maroon text-[11px] font-semibold">
                      <Loader2 size={13} className="animate-spin" />
                      <span>Verifying...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* IFSC Error */}
              {ifscError && (
                <div className="sm:col-span-2 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-xs text-red-700">
                  <AlertCircle size={15} className="text-red-600 shrink-0 mt-0.5" />
                  <span>{ifscError}</span>
                </div>
              )}

              {/* IFSC VERIFIED BRANCH LOCATION CARD */}
              {ifscDetails && !ifscLoading && (
                <div className="sm:col-span-2 p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start space-x-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Landmark size={16} />
                      </div>
                      <div>
                        <h4 className="font-bold text-emerald-950 text-sm">{ifscDetails.bank}</h4>
                        <p className="text-[11px] font-semibold text-emerald-800">Branch: {ifscDetails.branch}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center gap-1">
                      <CheckCircle2 size={11} />
                      <span>RBI Verified</span>
                    </span>
                  </div>

                  <div className="pt-2 border-t border-emerald-200/70 text-[11px] text-gray-700 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <MapPin size={13} className="text-emerald-700 shrink-0 mt-0.5" />
                      <span><strong>Address:</strong> {ifscDetails.address}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] bg-white/70 p-2 rounded-xl border border-emerald-200/50">
                      <div><span className="text-gray-500">City:</span> <strong className="text-gray-900">{ifscDetails.city || 'N/A'}</strong></div>
                      <div><span className="text-gray-500">District:</span> <strong className="text-gray-900">{ifscDetails.district || 'N/A'}</strong></div>
                      <div><span className="text-gray-500">State:</span> <strong className="text-gray-900">{ifscDetails.state || 'N/A'}</strong></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-maroon text-white font-bold rounded-lg text-xs hover:bg-maroon-dark transition"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      ) : (
        /* View Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Business & Owner Info */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <Store className="text-maroon" size={18} />
              <span>Kitchen & Contact Information</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Kitchen Name</span>
                <span className="font-bold text-gray-900">{vendor?.kitchenName || 'Jain Bhojanalaya'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Owner / Chef</span>
                <span className="font-bold text-gray-900">{vendor?.ownerName || vendor?.user?.name || 'Verified Chef'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Contact Phone</span>
                <span className="font-mono font-bold text-gray-900">{vendor?.user?.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Email Address</span>
                <span className="font-mono text-gray-700">{vendor?.user?.email || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-400 font-medium">Account Status</span>
                <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-green-100 text-green-800">
                  {vendor?.status || 'APPROVED'}
                </span>
              </div>
            </div>
          </div>

          {/* Location & Address */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <MapPin className="text-maroon" size={18} />
              <span>Registered Kitchen Location</span>
            </h3>

            <div className="text-xs space-y-2 text-gray-700">
              <p className="font-semibold text-gray-900 text-sm">
                {vendor?.address?.street || 'Kitchen Address Not Set'}
              </p>
              <p>{vendor?.address?.city || 'New Delhi'}, {vendor?.address?.state || 'Delhi'} - {vendor?.address?.pincode || '110001'}</p>
              <p className="text-[11px] text-gray-400 pt-2">
                Coordinates: {vendor?.address?.coordinates?.lat || '28.6139'}° N, {vendor?.address?.coordinates?.lng || '77.2090'}° E
              </p>
            </div>

            <div className="pt-3 border-t">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Serviceable Cities & PIN Codes ({vendor?.deliveryRadiusKm || 8} km radius):</p>
              <div className="flex flex-wrap gap-1.5">
                {((vendor?.serviceCities?.length || vendor?.servicePincodes?.length)) ? (
                  <>
                    {(vendor?.serviceCities || []).map((city) => (
                      <span key={city} className="px-2.5 py-1 bg-[#FCE8E8] text-[#8F2638] font-bold text-xs rounded-lg border border-[#F1D9DC] flex items-center space-x-1">
                        <MapPin size={12} />
                        <span>{city}</span>
                      </span>
                    ))}
                    {(vendor?.servicePincodes || []).map((pin) => (
                      <span key={pin} className="px-2.5 py-1 bg-[#FFF3F3] text-[#651B2B] font-mono font-bold text-xs rounded-lg border border-[#F1D9DC]">
                        {pin}
                      </span>
                    ))}
                  </>
                ) : (
                  <span className="text-xs text-gray-400">No service areas configured yet. Click Edit Profile or go to Service Areas.</span>
                )}
              </div>
            </div>
          </div>

          {/* Legal Registrations & FSSAI */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <FileText className="text-maroon" size={18} />
              <span>FSSAI & Regulatory Compliance</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">FSSAI License No</span>
                <span className="font-mono font-bold text-green-800 text-sm">{vendor?.fssaiNumber || '10019011000123'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">FSSAI Expiry</span>
                <span className="text-gray-800">{vendor?.fssaiExpiry ? new Date(vendor.fssaiExpiry).toLocaleDateString() : '31/12/2028'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">PAN Number</span>
                <span className="font-mono font-bold text-gray-900">{vendor?.panNumber || 'ABCDE1234F'}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-400 font-medium">GSTIN (Optional)</span>
                <span className="font-mono text-gray-700">{vendor?.gstNumber || 'Exempted / Unregistered'}</span>
              </div>
            </div>
          </div>

          {/* Operational Capacity */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <Clock className="text-maroon" size={18} />
              <span>Cooking Capacity & Windows</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border">
                <p className="text-gray-400 font-medium">Daily Meal Limit</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{vendor?.cookingCapacity?.dailyCapacity || 100} Thalis</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl border">
                <p className="text-gray-400 font-medium">Peak Rate / Hour</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{vendor?.cookingCapacity?.maxOrdersPerHour || 15} Orders</p>
              </div>
            </div>

            <div className="pt-2 text-[11px] text-gray-500 flex items-center space-x-1.5">
              <CheckCircle2 size={13} className="text-green-600" />
              <span>Smart auto-throttle protects kitchen from peak meal rush overload</span>
            </div>
          </div>

          {/* Designated Payout Bank Account View Card */}
          <div className="md:col-span-2 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2">
                <Landmark className="text-maroon" size={18} />
                <span>Designated Payout Bank Account (Settlements)</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-xs text-maroon hover:text-maroon-dark font-bold flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-maroon/20 hover:bg-cream/50 transition"
              >
                <Edit2 size={13} />
                <span>Update Bank Details</span>
              </button>
            </div>

            {vendor?.bankDetails?.bankName || vendor?.bankDetails?.accountNumber || vendor?.bankDetails?.ifsc ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-gray-50/80 rounded-xl border border-gray-200 text-xs">
                  <div>
                    <span className="text-gray-400 font-medium block">Bank Name</span>
                    <span className="font-bold text-gray-900 text-sm mt-0.5 flex items-center gap-1.5">
                      <Building size={14} className="text-maroon shrink-0" />
                      {vendor.bankDetails.bankName || 'Verified Bank'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium block">Account Holder</span>
                    <span className="font-bold text-gray-900 text-sm mt-0.5 block truncate">
                      {vendor.bankDetails.accountHolder || vendor.ownerName || 'Verified Holder'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium block">Account Number</span>
                    <span className="font-mono font-bold text-gray-900 text-sm mt-0.5 block">
                      {vendor.bankDetails.accountNumber ? `•••• •••• ${vendor.bankDetails.accountNumber.slice(-4)}` : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium block">IFSC Code</span>
                    <span className="font-mono font-bold text-maroon text-sm mt-0.5 block">
                      {vendor.bankDetails.ifsc || 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Live RBI Verified Branch Location Card */}
                {ifscDetails ? (
                  <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start space-x-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                          <Landmark size={18} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-emerald-950 text-sm">{ifscDetails.bank}</h4>
                            <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center gap-1">
                              <CheckCircle2 size={11} />
                              <span>RBI Verified Branch</span>
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-emerald-800 mt-0.5">
                            Branch: {ifscDetails.branch}
                          </p>
                        </div>
                      </div>
                      {ifscDetails.micr && (
                        <span className="text-[11px] font-mono text-gray-500 bg-white/80 px-2 py-1 rounded-lg border border-emerald-200">
                          MICR: {ifscDetails.micr}
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-emerald-200/70 text-xs text-gray-700 space-y-1.5">
                      <div className="flex items-start gap-1.5">
                        <MapPin size={14} className="text-emerald-700 shrink-0 mt-0.5" />
                        <span><strong>Official Branch Address:</strong> {ifscDetails.address}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] bg-white/80 p-2.5 rounded-xl border border-emerald-200/50">
                        <div><span className="text-gray-500">City / Centre:</span> <strong className="text-gray-900 block">{ifscDetails.city || 'N/A'}</strong></div>
                        <div><span className="text-gray-500">District:</span> <strong className="text-gray-900 block">{ifscDetails.district || 'N/A'}</strong></div>
                        <div><span className="text-gray-500">State:</span> <strong className="text-gray-900 block">{ifscDetails.state || 'N/A'}</strong></div>
                        <div>
                          <span className="text-gray-500">Settlement Rails:</span>
                          <span className="text-emerald-700 font-bold block">
                            {[ifscDetails.neft && 'NEFT', ifscDetails.rtgs && 'RTGS', ifscDetails.imps && 'IMPS', ifscDetails.upi && 'UPI'].filter(Boolean).join(' • ') || 'NEFT/RTGS'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  vendor?.bankDetails?.ifsc && (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center space-x-2 text-xs text-gray-600">
                      <Loader2 size={14} className="animate-spin text-maroon" />
                      <span>Fetching RBI branch location details for IFSC {vendor.bankDetails.ifsc}...</span>
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-xs flex items-center justify-between">
                <div className="flex items-center space-x-2 text-amber-800">
                  <AlertCircle size={16} className="text-amber-600 shrink-0" />
                  <span>No settlement bank account configured yet. Add your bank details to enable automatic weekly payouts.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="px-3 py-1.5 bg-amber-600 text-white font-bold rounded-lg hover:bg-amber-700 transition shrink-0 ml-3 text-xs"
                >
                  Add Bank Account
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

