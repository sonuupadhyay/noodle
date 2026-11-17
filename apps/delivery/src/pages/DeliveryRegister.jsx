import React, { useState, useEffect } from 'react';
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
  AlertCircle
} from 'lucide-react';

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
    ifsc: '',

    // Step 4: Service & Stations
    preferredStations: ['BPL'],
    preferredShifts: 'All Day Flexible',
    emergencyContactName: '',
    emergencyContactPhone: ''
  });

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
      if (!formData.accountNumber.trim()) return 'Bank account number is required.';
      if (!formData.ifsc.trim()) return 'Valid IFSC code is required.';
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
          <div className="space-y-3.5">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-bold text-gray-900">Step 3: Bank Payout Account</h2>
              <p className="text-[11px] text-gray-500">Direct weekly settlement of delivery payouts (₹35 / delivery + bonuses).</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Account Holder Name *</label>
              <input
                type="text"
                value={formData.accountHolder}
                onChange={(e) => handleChange('accountHolder', e.target.value)}
                placeholder="Name as per Passbook / Cheque"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Bank Name</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => handleChange('bankName', e.target.value)}
                placeholder="State Bank of India / HDFC Bank"
                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Account Number *</label>
                <input
                  type="password"
                  value={formData.accountNumber}
                  onChange={(e) => handleChange('accountNumber', e.target.value.replace(/\D/g, ''))}
                  placeholder="Account number"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">IFSC Code *</label>
                <input
                  type="text"
                  maxLength={11}
                  value={formData.ifsc}
                  onChange={(e) => handleChange('ifsc', e.target.value.toUpperCase())}
                  placeholder="SBIN0001234"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none font-mono"
                />
              </div>
            </div>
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

