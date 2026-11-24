import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import {
  Bike,
  User,
  ShieldCheck,
  CreditCard,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Building2,
  Phone,
  Mail,
  FileText,
  AlertCircle,
  Search,
  Landmark,
  Check,
  ChevronDown
} from 'lucide-react';
import { ALL_INDIAN_BANKS, POPULAR_BANKS, fetchIFSCDetails } from '../utils/bankData';

export default function DeliveryRegister() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableStations, setAvailableStations] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal
    fullName: '',
    phone: searchParams.get('phone') || '',
    email: '',
    address: '',
    city: '',
    pincode: '',

    // Step 2: Vehicle & ID
    vehicleType: 'Motorcycle',
    vehicleNumber: '',
    drivingLicenseNumber: '',
    aadhaarNumber: '',
    policeVerified: true,

    // Step 3: Bank Details
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',

    // Step 4: Service & Stations
    preferredStations: ['BPL'],
    preferredShifts: 'All Day Flexible',
    emergencyContactName: '',
    emergencyContactPhone: ''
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

  useEffect(() => {
    // Load station choices
    api.get('/delivery/stations')
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map((stn) => ({
            code: stn.code || stn.stationCode,
            name: stn.name || stn.stationName || stn.city,
            city: stn.city,
            state: stn.state
          })).filter((stn) => Boolean(stn.code));
          setAvailableStations(mapped);
        }
      })
      .catch((err) => console.log('Station load fallback'));
  }, []);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError('');
  };

  // Real-time IFSC lookup & branch location resolver
  const handleIfscChange = async (val) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    handleChange('ifsc', clean);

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
        // Automatically sync or pre-fill bankName if empty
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

  const handleStationToggle = (code) => {
    if (!code) return;
    setFormData((prev) => {
      const exists = prev.preferredStations.includes(code);
      return {
        ...prev,
        preferredStations: exists
          ? prev.preferredStations.filter((c) => c !== code)
          : [...prev.preferredStations, code]
      };
    });
  };

  const validateStep = (currentStep) => {
    if (currentStep === 1) {
      if (!formData.fullName.trim()) return 'Full name is required.';
      if (!formData.phone || formData.phone.length !== 10) return '10-digit mobile number is required.';
      if (!formData.city.trim()) return 'City is required.';
      if (!formData.pincode.trim()) return 'Pincode is required.';
    }
    if (currentStep === 2) {
      if (!formData.aadhaarNumber.trim()) return 'Aadhaar / Identity document number is required.';
      if (!formData.drivingLicenseNumber.trim()) return 'Driving License number is required.';
      if (!formData.vehicleNumber.trim()) return 'Vehicle registration number is required.';
    }
    if (currentStep === 3) {
      if (!formData.accountHolder.trim()) return 'Bank account holder name is required.';
      if (!formData.bankName.trim()) return 'Please select your Bank Name from the list.';
      if (!formData.accountNumber.trim()) return 'Bank account number is required.';
      if (!formData.confirmAccountNumber.trim()) return 'Please confirm your bank account number.';
      if (formData.accountNumber !== formData.confirmAccountNumber) {
        return 'Account Number and Confirm Account Number do not match. Please re-enter carefully.';
      }
      if (!formData.ifsc.trim() || formData.ifsc.trim().length !== 11) {
        return 'Valid 11-character Indian IFSC code is required (e.g. SBIN0001234).';
      }
    }
    if (currentStep === 4) {
      if (formData.preferredStations.length === 0) return 'Please select at least one railway delivery station.';
      if (!formData.emergencyContactPhone || formData.emergencyContactPhone.length < 10) {
        return 'Valid emergency contact number is required.';
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((prev) => prev + 1);
  };

  const handlePrev = () => {
    setError('');
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErr = validateStep(4);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        phone: formData.phone,
        email: formData.email,
        fullName: formData.fullName,
        address: {
          fullAddress: formData.address || '',
          city: formData.city || '',
          pincode: formData.pincode || ''
        },
        preferredStations: (formData.preferredStations || []).filter(Boolean),
        vehicle: {
          vehicleType: formData.vehicleType || 'Motorcycle',
          vehicleNumber: (formData.vehicleNumber || '').toUpperCase().trim(),
          drivingLicenseNumber: (formData.drivingLicenseNumber || '').toUpperCase().trim()
        },
        bankDetails: {
          accountHolder: formData.accountHolder || '',
          bankName: formData.bankName || '',
          accountNumber: formData.accountNumber || '',
          ifsc: (formData.ifsc || '').toUpperCase().trim()
        },
        documents: {
          aadhaarNumber: formData.aadhaarNumber || '',
          drivingLicenseNumber: (formData.drivingLicenseNumber || '').toUpperCase().trim(),
          vehicleRcNumber: (formData.vehicleNumber || '').toUpperCase().trim(),
          policeVerificationStatus: formData.policeVerified ? 'DECLARED_CLEAN' : 'NOT_SUBMITTED'
        },
        serviceDetails: {
          preferredShifts: formData.preferredShifts || 'All Day Flexible',
          emergencyContactName: formData.emergencyContactName || '',
          emergencyContactPhone: formData.emergencyContactPhone || ''
        }
      };

      const res = await api.post('/delivery/register', payload);

      if (res.success) {
        localStorage.setItem('pjm_delivery_token', res.data.token);
        localStorage.setItem('pjm_delivery_user', JSON.stringify(res.data.user));
        navigate('/delivery');
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.message || 'Failed to submit registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-cream via-slate-50 to-cream py-0 md:py-8 px-0 sm:px-4 flex flex-col justify-center items-center">
      <div className="w-full max-w-3xl bg-white md:rounded-3xl shadow-xl md:border border-gray-200 overflow-hidden flex flex-col min-h-screen md:min-h-0">
        {/* Top Banner */}
        <div className="bg-maroon p-5 md:p-6 text-white shadow-md text-center">
          <img
            src="/logo.jpg"
            alt="Jain Rail Bhojan"
            className="h-14 w-auto mx-auto object-contain rounded-xl bg-white p-1 border-2 border-saffron mb-2 shadow-sm"
          />
          <h1 className="text-lg md:text-xl font-bold font-display">Railway Delivery Fleet Onboarding</h1>
          <p className="text-xs text-saffron font-medium">Deliver Fresh Pure Jain Meals at Train Platforms</p>
        </div>

      {/* Stepper Progress */}
      <div className="bg-white border-b border-gray-200 px-6 py-3">
        <div className="flex items-center justify-between">
          {[
            { num: 1, label: 'Personal' },
            { num: 2, label: 'Vehicle' },
            { num: 3, label: 'Bank' },
            { num: 4, label: 'Station' }
          ].map((s) => (
            <div key={s.num} className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                  step === s.num
                    ? 'bg-maroon text-white ring-4 ring-maroon/20'
                    : step > s.num
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {step > s.num ? <CheckCircle2 size={15} /> : s.num}
              </div>
              <span className={`text-[10px] mt-1 font-semibold ${step === s.num ? 'text-maroon' : 'text-gray-400'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Step Form Container */}
      <div className="p-5 flex-1 overflow-y-auto">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center space-x-2 animate-shake">
            <AlertCircle size={16} className="shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Personal Details */}
        {step === 1 && (
          <div className="space-y-3.5">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-bold text-gray-900">Step 1: Rider Personal Details</h2>
              <p className="text-[11px] text-gray-500">Provide legal identification details for railway platform clearance.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Full Legal Name *</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                placeholder="e.g. Ramesh Kumar Jain"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="rider@example.com"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Residential Address *</label>
              <textarea
                rows={2}
                value={formData.address}
                onChange={(e) => handleChange('address', e.target.value)}
                placeholder="House No, Street, Landmark near Station"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">City / Base Station *</label>
                <input
                  type="text"
                  required
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  placeholder="e.g. Bhopal"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode *</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={formData.pincode}
                  onChange={(e) => handleChange('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="462001"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Identity & Vehicle Documents */}
        {step === 2 && (
          <div className="space-y-3.5">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-bold text-gray-900">Step 2: Identity & Vehicle Details</h2>
              <p className="text-[11px] text-gray-500">Required by Railway Police & Platform Administration.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Aadhaar / National ID Number *</label>
              <input
                type="text"
                maxLength={12}
                value={formData.aadhaarNumber}
                onChange={(e) => handleChange('aadhaarNumber', e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="12-digit Aadhaar Card number"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Driving License Number *</label>
              <input
                type="text"
                value={formData.drivingLicenseNumber}
                onChange={(e) => handleChange('drivingLicenseNumber', e.target.value.toUpperCase())}
                placeholder="e.g. MP0420180012345"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Vehicle Type *</label>
                <select
                  value={formData.vehicleType}
                  onChange={(e) => handleChange('vehicleType', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none bg-white font-medium"
                >
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Scooter">Scooter</option>
                  <option value="EV">Electric 2-Wheeler</option>
                  <option value="Bicycle">Bicycle (Platform Hub)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Vehicle RC Number *</label>
                <input
                  type="text"
                  value={formData.vehicleNumber}
                  onChange={(e) => handleChange('vehicleNumber', e.target.value.toUpperCase())}
                  placeholder="MP-04-AB-1234"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start space-x-2">
              <input
                type="checkbox"
                id="policeCheck"
                checked={formData.policeVerified}
                onChange={(e) => handleChange('policeVerified', e.target.checked)}
                className="mt-0.5 rounded text-maroon focus:ring-maroon"
              />
              <label htmlFor="policeCheck" className="text-[11px] text-gray-700 leading-tight">
                I declare no criminal record and consent to official Railway Police verification for platform passenger delivery access.
              </label>
            </div>
          </div>
        )}

        {/* STEP 3: Bank Account Details */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-bold text-gray-900">Step 3: Bank Payout Account</h2>
              <p className="text-[11px] text-gray-500">Direct weekly settlement of delivery payouts (₹35 / delivery + bonuses).</p>
            </div>

            {/* Account Holder Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Account Holder Name *</label>
              <input
                type="text"
                required
                value={formData.accountHolder}
                onChange={(e) => handleChange('accountHolder', e.target.value)}
                placeholder="Full name as per Bank Passbook / Cheque"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
              />
            </div>

            {/* Bank Name - All Banks in India Selection */}
            <div className="relative" ref={bankDropdownRef}>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">Bank Name *</label>
                <span className="text-[10px] text-gray-400">Select from all banks in India</span>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Landmark size={14} className="text-maroon" />
                </div>
                <input
                  type="text"
                  required
                  list="all-indian-banks-list"
                  value={formData.bankName}
                  onChange={(e) => {
                    handleChange('bankName', e.target.value);
                    setBankSearchQuery(e.target.value);
                    setIsBankDropdownOpen(true);
                  }}
                  onFocus={() => setIsBankDropdownOpen(true)}
                  placeholder="Select or type your bank name (e.g. State Bank of India, HDFC...)"
                  className="w-full pl-9 pr-8 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none bg-white font-medium"
                />
                <button
                  type="button"
                  onClick={() => setIsBankDropdownOpen(!isBankDropdownOpen)}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600"
                >
                  <ChevronDown size={14} className={`transition-transform duration-200 ${isBankDropdownOpen ? 'rotate-180 text-maroon' : ''}`} />
                </button>
              </div>

              {/* Native Datalist for universal browser autocomplete */}
              <datalist id="all-indian-banks-list">
                {ALL_INDIAN_BANKS.map((bank) => (
                  <option key={bank} value={bank} />
                ))}
              </datalist>

              {/* Quick Popular Banks Pills */}
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                <span className="text-[10px] text-gray-400 font-semibold py-0.5">Popular:</span>
                {POPULAR_BANKS.slice(0, 7).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      handleChange('bankName', b);
                      setIsBankDropdownOpen(false);
                    }}
                    className={`px-2 py-0.5 text-[10px] rounded-lg border transition ${
                      formData.bankName === b
                        ? 'bg-maroon text-white border-maroon font-bold'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200 font-medium'
                    }`}
                  >
                    {b.split('(')[0].trim()}
                  </button>
                ))}
              </div>

              {/* Searchable Dropdown List of All Indian Banks */}
              {isBankDropdownOpen && (
                <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-2xl shadow-xl max-h-56 overflow-y-auto divide-y divide-gray-50">
                  <div className="p-2 sticky top-0 bg-gray-50 border-b border-gray-100">
                    <div className="relative">
                      <Search size={12} className="absolute left-2.5 top-2 text-gray-400" />
                      <input
                        type="text"
                        value={bankSearchQuery}
                        onChange={(e) => setBankSearchQuery(e.target.value)}
                        placeholder="Search across all Indian banks..."
                        className="w-full pl-7 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-maroon"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="py-1">
                    {ALL_INDIAN_BANKS.filter((b) =>
                      b.toLowerCase().includes((bankSearchQuery || '').toLowerCase())
                    ).map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => {
                          handleChange('bankName', bank);
                          setIsBankDropdownOpen(false);
                          setBankSearchQuery('');
                        }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-cream/40 transition ${
                          formData.bankName === bank ? 'bg-cream text-maroon font-bold' : 'text-gray-800 font-medium'
                        }`}
                      >
                        <span className="truncate">{bank}</span>
                        {formData.bankName === bank && <Check size={13} className="text-maroon shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Account Number & Confirm Account Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Account Number *</label>
                <input
                  type="text"
                  required
                  value={formData.accountNumber}
                  onChange={(e) => handleChange('accountNumber', e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter Bank Account Number"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-700">Confirm Account Number *</label>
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
                  required
                  value={formData.confirmAccountNumber}
                  onChange={(e) => handleChange('confirmAccountNumber', e.target.value.replace(/\D/g, ''))}
                  placeholder="Re-enter Account Number"
                  className={`w-full px-3 py-2 text-xs border rounded-xl focus:outline-none font-mono ${
                    formData.confirmAccountNumber
                      ? formData.accountNumber === formData.confirmAccountNumber
                        ? 'border-emerald-500 bg-emerald-50/20 focus:border-emerald-600'
                        : 'border-red-400 bg-red-50/20 focus:border-red-500'
                      : 'border-gray-300 focus:border-maroon'
                  }`}
                />
              </div>
            </div>

            {/* IFSC Code Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">IFSC Code *</label>
                <span className="text-[10px] text-gray-400">11 characters (e.g. SBIN0001234)</span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  maxLength={11}
                  required
                  value={formData.ifsc}
                  onChange={(e) => handleIfscChange(e.target.value)}
                  placeholder="Enter 11-digit IFSC (e.g. SBIN0001234)"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none font-mono uppercase"
                />
                {ifscLoading && (
                  <div className="absolute right-3 top-2.5 flex items-center space-x-1.5 text-maroon text-[11px] font-semibold">
                    <Loader2 size={13} className="animate-spin" />
                    <span>Verifying...</span>
                  </div>
                )}
              </div>
            </div>

            {/* IFSC Verification Loading State */}
            {ifscLoading && (
              <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl flex items-center space-x-2 text-xs text-blue-800">
                <Loader2 size={15} className="animate-spin text-[#1d4ed8] shrink-0" />
                <span>Locating bank branch and verifying IFSC with Reserve Bank of India...</span>
              </div>
            )}

            {/* IFSC Verification Error Alert */}
            {ifscError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-xs text-red-700 animate-shake">
                <AlertCircle size={15} className="text-red-600 shrink-0 mt-0.5" />
                <span>{ifscError}</span>
              </div>
            )}

            {/* IFSC VERIFIED BRANCH LOCATION CARD */}
            {ifscDetails && !ifscLoading && (
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2.5 text-xs shadow-xs animate-in fade-in duration-200">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start space-x-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                      <Landmark size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-emerald-950 text-sm leading-snug">
                        {ifscDetails.bank}
                      </h4>
                      <p className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                        Branch: {ifscDetails.branch}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full shadow-2xs shrink-0 flex items-center gap-1">
                    <CheckCircle2 size={11} />
                    <span>RBI Verified</span>
                  </span>
                </div>

                {/* Physical Location Details */}
                <div className="pt-2 border-t border-emerald-200/70 text-[11px] text-gray-700 space-y-1.5">
                  <div className="flex items-start gap-1.5">
                    <MapPin size={13} className="text-emerald-700 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      <strong className="text-gray-900">Branch Address:</strong> {ifscDetails.address}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px] bg-white/70 p-2 rounded-xl border border-emerald-200/50">
                    <div>
                      <span className="text-gray-500 block text-[10px]">City / Centre</span>
                      <strong className="text-gray-900 font-semibold">{ifscDetails.city || 'N/A'}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[10px]">District</span>
                      <strong className="text-gray-900 font-semibold">{ifscDetails.district || 'N/A'}</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[10px]">State</span>
                      <strong className="text-gray-900 font-semibold">{ifscDetails.state || 'N/A'}</strong>
                    </div>
                  </div>

                  {ifscDetails.micr && (
                    <div className="text-[10px] text-gray-500 flex items-center space-x-1.5 pt-0.5">
                      <span>MICR Code:</span>
                      <strong className="font-mono text-gray-800 bg-emerald-100/60 px-1.5 py-0.5 rounded text-[10px]">
                        {ifscDetails.micr}
                      </strong>
                    </div>
                  )}
                </div>

                {/* Real-Time Payment Routing Protocols */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-emerald-200/60">
                  <span className="text-[10px] text-emerald-800 font-semibold mr-1">Payout Supported:</span>
                  {ifscDetails.imps && (
                    <span className="px-2 py-0.5 bg-white text-emerald-900 text-[9.5px] font-bold rounded-md border border-emerald-200 shadow-2xs">
                      ✓ Instant IMPS
                    </span>
                  )}
                  {ifscDetails.neft && (
                    <span className="px-2 py-0.5 bg-white text-emerald-900 text-[9.5px] font-bold rounded-md border border-emerald-200 shadow-2xs">
                      ✓ NEFT
                    </span>
                  )}
                  {ifscDetails.rtgs && (
                    <span className="px-2 py-0.5 bg-white text-emerald-900 text-[9.5px] font-bold rounded-md border border-emerald-200 shadow-2xs">
                      ✓ RTGS
                    </span>
                  )}
                  {ifscDetails.upi && (
                    <span className="px-2 py-0.5 bg-white text-emerald-900 text-[9.5px] font-bold rounded-md border border-emerald-200 shadow-2xs">
                      ✓ UPI Direct
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Railway Stations & Shift Coverage */}
        {step === 4 && (
          <div className="space-y-3.5">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-bold text-gray-900">Step 4: Railway Station Coverage</h2>
              <p className="text-[11px] text-gray-500">Select railway stations where you can deliver food to train coaches.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Select Operating Railway Stations *
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1 border border-gray-200 rounded-xl bg-gray-50/50">
                {(availableStations.length > 0
                  ? availableStations
                  : [
                      { code: 'BPL', name: 'Bhopal Junction' },
                      { code: 'NDLS', name: 'New Delhi' },
                      { code: 'KOTA', name: 'Kota Junction' },
                      { code: 'AGC', name: 'Agra Cantt' },
                      { code: 'JP', name: 'Jaipur Junction' },
                      { code: 'ET', name: 'Itarsi Junction' }
                    ]
                ).map((stn, idx) => {
                  const stationCode = stn.code || stn.stationCode;
                  const stationName = stn.name || stn.stationName || stn.city;
                  if (!stationCode) return null;
                  const selected = formData.preferredStations.includes(stationCode);

                  return (
                    <button
                      key={stationCode || `stn-${idx}`}
                      type="button"
                      onClick={() => handleStationToggle(stationCode)}
                      className={`p-2.5 text-left rounded-xl text-xs font-medium border transition flex items-center justify-between ${
                        selected
                          ? 'bg-maroon text-white border-maroon shadow-sm'
                          : 'bg-white text-gray-800 border-gray-200 hover:border-maroon/60'
                      }`}
                    >
                      <div className="min-w-0 pr-1">
                        <span className={`font-bold tracking-wide ${selected ? 'text-white' : 'text-gray-900'}`}>
                          {stationCode}
                        </span>
                        <p className={`text-[10px] truncate max-w-[110px] ${selected ? 'text-cream/90' : 'text-gray-500'}`}>
                          {stationName}
                        </p>
                      </div>
                      {selected ? (
                        <CheckCircle2 size={16} className="shrink-0 text-saffron" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-gray-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Preferred Shift</label>
              <select
                value={formData.preferredShifts}
                onChange={(e) => handleChange('preferredShifts', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none bg-white font-medium"
              >
                <option value="All Day Flexible">All Day Flexible (Max Order Volume)</option>
                <option value="Morning Shift">Morning (06:00 - 14:00)</option>
                <option value="Evening Shift">Evening (14:00 - 22:00)</option>
                <option value="Night Train Express">Night Train Express (22:00 - 06:00)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Emergency Contact Name *</label>
                <input
                  type="text"
                  value={formData.emergencyContactName}
                  onChange={(e) => handleChange('emergencyContactName', e.target.value)}
                  placeholder="Father / Spouse / Friend"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Emergency Phone *</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={formData.emergencyContactPhone}
                  onChange={(e) => handleChange('emergencyContactPhone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit number"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Buttons */}
      <div className="p-4 bg-white border-t border-gray-200 flex items-center justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={handlePrev}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center space-x-1"
          >
            <ArrowLeft size={14} />
            <span>Previous</span>
          </button>
        ) : (
          <Link
            to="/delivery/login"
            className="text-xs font-bold text-maroon hover:underline py-2"
          >
            Existing Partner? Sign In
          </Link>
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-5 py-2.5 rounded-xl bg-maroon hover:bg-maroon-dark text-white text-xs font-bold shadow flex items-center space-x-1.5 transition"
          >
            <span>Proceed to Step {step + 1}</span>
            <ArrowRight size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow flex items-center space-x-1.5 transition disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Registering Fleet Partner...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                <span>Submit for Verification</span>
              </>
            )}
          </button>
        )}
        </div>
      </div>
    </div>
  );
}

