import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { compressImageFile, compressToDataUrl } from '../utils/imageCompressor';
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
  ChevronDown,
  Store,
  Globe,
  Star,
  Clock,
  Sparkles,
  Camera,
  UploadCloud
} from 'lucide-react';
import { ALL_INDIAN_BANKS, POPULAR_BANKS, BANK_CATEGORIES, fetchIFSCDetails } from '../utils/bankData';
import {
  ALL_INDIAN_STATES,
  STATE_GROUPS,
  CITIES_BY_STATE,
  POPULAR_CITIES_BY_STATE,
  ALL_INDIAN_CITIES,
  findStateForCity,
  getCitiesForState
} from '../utils/indiaLocations';

export default function DeliveryRegister() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableAreas, setAvailableAreas] = useState([]);
  const [customPincodeInput, setCustomPincodeInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [liveStatus, setLiveStatus] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Registered Restaurants for Option A
  const [restaurantsList, setRestaurantsList] = useState([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(false);
  const [restaurantSearchQuery, setRestaurantSearchQuery] = useState('');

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
    profilePhotoUrl: '',

    // Step 3: Work Preferences (Dual-Mode)
    workMode: 'RESTAURANT_SPECIFIC', // 'RESTAURANT_SPECIFIC' | 'CITY_WIDE'
    selectedRestaurantIds: [],
    restaurantAgreementAccepted: false,
    operatingState: 'Madhya Pradesh',
    operatingCity: '',
    workingHoursType: 'FULL_TIME', // 'FULL_TIME' | 'PART_TIME' | 'Flexible'

    // Step 4: Bank Details
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',

    // Step 5: Service Areas & Shifts
    servicePincodes: [],
    serviceCities: [],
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
    // Load serviceable areas (cities & pincodes)
    api.get('/delivery/service-areas')
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setAvailableAreas(res.data);
        }
      })
      .catch(() => console.log('Service areas load fallback'));

    // Load available restaurants directory for work preference selection
    setRestaurantsLoading(true);
    api.get('/delivery/restaurants')
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setRestaurantsList(res.data);
        }
      })
      .catch((err) => console.log('Restaurants directory load error', err))
      .finally(() => setRestaurantsLoading(false));
  }, []);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError('');
  };

  const [photoUploading, setPhotoUploading] = useState(false);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    setPhotoUploading(true);
    setError('');
    try {
      const processedFile = await compressImageFile(file, 1280, 0.78);
      const form = new FormData();
      form.append('image', processedFile);
      form.append('file', processedFile);
      form.append('folder', 'noodle/delivery-partners');

      const res = await api.post('/upload/image', form, {
        timeout: 15000
      });
      const photoUrl = res.data?.url || res.url;
      if (photoUrl) {
        handleChange('profilePhotoUrl', photoUrl);
      }
    } catch (err) {
      console.warn('Photo upload failed over network, using compact base64 fallback:', err);
      try {
        const compactDataUrl = await compressToDataUrl(file, 1200, 0.75);
        handleChange('profilePhotoUrl', compactDataUrl);
      } catch (fallbackErr) {
        setError(err.message || 'Failed to process photo.');
      }
    } finally {
      setPhotoUploading(false);
    }
  };

  // Auto-detect and sync State & City
  const handleCityInput = (val, isStep1 = false) => {
    if (isStep1) {
      setFormData((prev) => ({
        ...prev,
        city: val,
        operatingCity: prev.operatingCity || val
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        operatingCity: val
      }));
    }
    setError('');

    // If city matches an Indian state, auto-sync operatingState
    const detectedState = findStateForCity(val);
    if (detectedState) {
      setFormData((prev) => ({ ...prev, operatingState: detectedState }));
    }
  };

  const handleStateChange = (selectedState) => {
    setFormData((prev) => {
      const stateCities = getCitiesForState(selectedState);
      const cityMatchesState = stateCities.some(
        (c) => c.toLowerCase() === (prev.operatingCity || '').toLowerCase()
      );
      return {
        ...prev,
        operatingState: selectedState,
        // If current city is not in selected state, preselect top popular city or retain
        operatingCity: cityMatchesState ? prev.operatingCity : (stateCities[0] || prev.operatingCity)
      };
    });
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

  const handlePincodeToggle = (pin) => {
    if (!pin) return;
    const cleaned = String(pin).trim();
    setFormData((prev) => {
      const exists = prev.servicePincodes.includes(cleaned);
      return {
        ...prev,
        servicePincodes: exists
          ? prev.servicePincodes.filter((p) => p !== cleaned)
          : [...prev.servicePincodes, cleaned]
      };
    });
  };

  const handleAddCustomPincode = () => {
    const cleaned = customPincodeInput.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      servicePincodes: prev.servicePincodes.includes(cleaned)
        ? prev.servicePincodes
        : [...prev.servicePincodes, cleaned]
    }));
    setCustomPincodeInput('');
    setError('');
  };

  const handleToggleRestaurant = (restaurantId) => {
    if (!restaurantId) return;
    setFormData((prev) => {
      const exists = prev.selectedRestaurantIds.includes(restaurantId);
      const updated = exists
        ? prev.selectedRestaurantIds.filter((id) => id !== restaurantId)
        : [...prev.selectedRestaurantIds, restaurantId];

      // Auto-sync service pincodes and cities from selected restaurants if available
      const selectedRests = restaurantsList.filter((r) => updated.includes(r._id));
      const restPincodes = new Set(prev.servicePincodes);
      const restCities = new Set(prev.serviceCities);
      selectedRests.forEach((r) => {
        (r.servicePincodes || []).forEach((pin) => restPincodes.add(String(pin).trim()));
        (r.serviceCities || (r.city ? [r.city] : [])).forEach((c) => restCities.add(c.trim()));
      });

      return {
        ...prev,
        selectedRestaurantIds: updated,
        servicePincodes: Array.from(restPincodes).filter(Boolean),
        serviceCities: Array.from(restCities).filter(Boolean)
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
      if (formData.workMode === 'RESTAURANT_SPECIFIC') {
        if (!formData.selectedRestaurantIds || formData.selectedRestaurantIds.length === 0) {
          return 'Please select at least one pure Jain restaurant to partner with.';
        }
        if (!formData.restaurantAgreementAccepted) {
          return 'Please confirm the agreement checkbox to partner with the selected restaurant(s).';
        }
      } else {
        const targetCity = formData.operatingCity || formData.city;
        if (!targetCity.trim()) {
          return 'Operating city is required for city-wide independent delivery partners.';
        }
      }
    }
    if (currentStep === 4) {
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
    if (currentStep === 5) {
      const effectivePincodes = formData.servicePincodes.length > 0
        ? formData.servicePincodes
        : (formData.pincode.trim().length === 6 ? [formData.pincode.trim()] : []);
      if (effectivePincodes.length === 0 && !formData.operatingCity && !formData.city) {
        return 'Please select or enter at least one serviceable PIN code.';
      }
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
    const validationErr = validateStep(5);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const finalPincodes = (formData.servicePincodes.length > 0
        ? formData.servicePincodes
        : (formData.pincode ? [formData.pincode.trim()] : [])
      ).filter(Boolean);
      const targetCity = formData.operatingCity || formData.city || '';
      const finalCities = (formData.serviceCities.length > 0
        ? formData.serviceCities
        : (targetCity ? [targetCity.trim()] : [])
      ).filter(Boolean);

      const payload = {
        phone: formData.phone,
        email: formData.email,
        fullName: formData.fullName,
        address: {
          fullAddress: formData.address || '',
          city: formData.city || '',
          pincode: formData.pincode || ''
        },
        servicePincodes: finalPincodes,
        serviceCities: finalCities,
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
          policeVerificationStatus: formData.policeVerified ? 'DECLARED_CLEAN' : 'NOT_SUBMITTED',
          profilePhotoUrl: formData.profilePhotoUrl || ''
        },
        profilePhotoUrl: formData.profilePhotoUrl || '',
        serviceDetails: {
          preferredShifts: formData.preferredShifts || 'All Day Flexible',
          emergencyContactName: formData.emergencyContactName || '',
          emergencyContactPhone: formData.emergencyContactPhone || ''
        },
        // Dual-Mode Work Preferences
        workMode: formData.workMode,
        selectedRestaurantIds: formData.workMode === 'RESTAURANT_SPECIFIC' ? formData.selectedRestaurantIds : [],
        restaurantAgreementAccepted: formData.workMode === 'RESTAURANT_SPECIFIC' ? formData.restaurantAgreementAccepted : false,
        operatingState: formData.operatingState || 'Madhya Pradesh',
        operatingCity: targetCity,
        workingHoursType: formData.workingHoursType || 'FULL_TIME'
      };

      const res = await api.post('/delivery/register', payload);

      if (res.success) {
        setIsSubmitted(true);
        setSubmittedData({
          fullName: formData.fullName,
          phone: formData.phone,
          workMode: formData.workMode,
          operatingCity: targetCity,
          pincodes: finalPincodes,
          vehicleNumber: formData.vehicleNumber
        });
        localStorage.removeItem('pjm_delivery_token');
        localStorage.removeItem('pjm_delivery_user');
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err) {
      const errMsg = (err?.message && err.message.toLowerCase().includes('timeout'))
        ? 'Connection timed out. Please check your network and click Submit to try again.'
        : (err?.message || 'Failed to submit registration. Please try again.');
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    const targetPhone = submittedData?.phone || formData.phone;
    if (!targetPhone) return;
    setCheckingStatus(true);
    setStatusMessage('');
    try {
      const res = await api.get(`/delivery/status?phone=${targetPhone}`);
      if (res.success && res.data) {
        setLiveStatus(res.data.status);
        if (res.data.status === 'APPROVED') {
          setStatusMessage('🎉 Congratulations! Your application has been approved by the Admin. You can now log in.');
        } else if (res.data.status === 'PENDING') {
          setStatusMessage('⏳ Your application is currently under review by the Super Admin team. Please check back shortly.');
        } else if (res.data.status === 'REJECTED') {
          setStatusMessage('❌ Your application was not approved by the Admin team. Please contact support.');
        } else {
          setStatusMessage(`Status: ${res.data.status}`);
        }
      }
    } catch (err) {
      setStatusMessage(err.message || 'Could not fetch status at this moment. Please try again.');
    } finally {
      setCheckingStatus(false);
    }
  };

  // Filter restaurants for Step 3
  const filteredRestaurants = restaurantsList.filter((r) => {
    if (!restaurantSearchQuery.trim()) return true;
    const q = restaurantSearchQuery.toLowerCase();
    const nameMatch = (r.kitchenName || '').toLowerCase().includes(q);
    const cityMatch = (r.city || '').toLowerCase().includes(q);
    const pincodeMatch = (r.servicePincodes || []).some((pin) => String(pin).toLowerCase().includes(q));
    return nameMatch || cityMatch || pincodeMatch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFAFA] via-[#FFF3F3] to-[#FFFAFA] py-0 md:py-8 px-0 sm:px-4 flex flex-col justify-center items-center">
      <div className="w-full max-w-3xl bg-white md:rounded-3xl shadow-xl md:border border-[#F1D9DC] overflow-hidden flex flex-col min-h-screen md:min-h-0">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-[#8F2638] to-[#C94C5A] p-5 md:p-6 text-white shadow-md text-center">
          <img
            src="/logo.jpg"
            alt="Noodle"
            className="h-14 w-auto mx-auto object-contain rounded-xl bg-white p-1 border-2 border-[#FCE8E8] mb-2 shadow-sm"
          />
          <h1 className="text-lg md:text-xl font-bold font-display">Delivery Partner Onboarding</h1>
          <p className="text-xs text-[#FCE8E8] font-medium">Deliver Fresh Pure Jain Meals to Customers&apos; Doorsteps</p>
        </div>

        {/* Stepper Progress - 5 Steps */}
        {!isSubmitted && (
          <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3">
            <div className="flex items-center justify-between">
              {[
                { num: 1, label: 'Personal' },
                { num: 2, label: 'Vehicle' },
                { num: 3, label: 'Work Mode' },
                { num: 4, label: 'Bank' },
                { num: 5, label: 'Areas' }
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
        )}

        {/* Main Step Form Container */}
        <div className="p-5 flex-1 overflow-y-auto">
          {isSubmitted ? (
            <div className="py-6 px-2 md:px-6 flex flex-col justify-center items-center text-center space-y-5 animate-in fade-in duration-300">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-700 rounded-3xl flex items-center justify-center shadow-md relative">
                <CheckCircle2 size={42} className="text-emerald-600" />
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow animate-pulse">
                  <Clock size={12} />
                </div>
              </div>

              <div>
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 mb-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <span>PENDING SUPER ADMIN REVIEW</span>
                </span>
                <h2 className="text-xl md:text-2xl font-bold font-display text-gray-900">
                  Application Submitted Successfully!
                </h2>
                <p className="text-xs text-gray-500 max-w-md mx-auto mt-1 leading-relaxed">
                  Your delivery partner application has reached the Super Admin review queue.
                  Our team is auditing your details, identity verification, vehicle records, and delivery zone coverage.
                </p>
              </div>

              {/* Applicant Summary Card */}
              <div className="w-full max-w-md bg-gray-50 rounded-2xl border border-gray-200 p-4 text-left space-y-2.5 text-xs shadow-2xs">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <span className="text-gray-500 font-medium">Applicant Name</span>
                  <span className="font-bold text-gray-900">{submittedData?.fullName || formData.fullName}</span>
                </div>
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <span className="text-gray-500 font-medium">Registered Mobile</span>
                  <span className="font-bold text-gray-900 font-mono">+91 {submittedData?.phone || formData.phone}</span>
                </div>
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <span className="text-gray-500 font-medium">Work Mode</span>
                  <span className="font-bold text-maroon">
                    {submittedData?.workMode === 'RESTAURANT_SPECIFIC' ? 'Restaurant-Specific Dedicated Fleet' : 'City-Wide Independent Fleet'}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <span className="text-gray-500 font-medium">Operating City</span>
                  <span className="font-bold text-gray-800">{submittedData?.operatingCity || formData.city}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-medium">PIN Code Coverage</span>
                  <div className="flex flex-wrap gap-1 justify-end">
                    {(submittedData?.pincodes || formData.servicePincodes || []).map((s) => (
                      <span key={s} className="px-1.5 py-0.5 bg-white border border-gray-300 rounded font-bold font-mono text-[10px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status message banner */}
              {statusMessage && (
                <div className={`w-full max-w-md p-3.5 rounded-xl text-xs font-semibold border flex items-center space-x-2 ${
                  liveStatus === 'APPROVED'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-blue-50 border-blue-200 text-blue-800'
                }`}>
                  {liveStatus === 'APPROVED' ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0" /> : <Clock size={16} className="text-blue-600 shrink-0" />}
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Verification Steps Note */}
              <div className="w-full max-w-md bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 text-[11px] text-amber-900 text-left space-y-1">
                <p className="font-bold flex items-center space-x-1.5">
                  <ShieldCheck size={14} className="text-amber-700" />
                  <span>Important: Login Allowed After Admin Approval</span>
                </p>
                <p className="text-gray-600 text-[10.5px] leading-relaxed">
                  For marketplace safety and customer trust, delivery partners cannot log in until verified and approved by the Super Admin. You can check your application status at any time below.
                </p>
              </div>

              {/* Actions */}
              <div className="w-full max-w-md flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={checkingStatus}
                  className="flex-1 py-2.5 px-4 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold shadow-2xs flex items-center justify-center space-x-2 transition disabled:opacity-50"
                >
                  {checkingStatus ? <Loader2 size={14} className="animate-spin text-maroon" /> : <Sparkles size={14} className="text-amber-600" />}
                  <span>Check Approval Status</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/delivery/login')}
                  className="flex-1 py-2.5 px-4 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center space-x-1.5 transition"
                >
                  <span>Go to Delivery Login</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ) : (
            <>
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
                <p className="text-[11px] text-gray-500">Provide legal identification details for doorstep delivery onboarding.</p>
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
                  placeholder="House No, Street, Locality, Landmark"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Base City *</label>
                  <input
                    type="text"
                    list="step1-all-cities"
                    required
                    value={formData.city}
                    onChange={(e) => handleCityInput(e.target.value, true)}
                    placeholder="e.g. Jalandhar, Bhopal, Mumbai..."
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none"
                  />
                  <datalist id="step1-all-cities">
                    {ALL_INDIAN_CITIES.map((c) => (
                      <option key={`${c.city}-${c.state}`} value={c.city}>
                        {c.city} ({c.state})
                      </option>
                    ))}
                  </datalist>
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
                <p className="text-[11px] text-gray-500">Required for rider verification and marketplace safety compliance.</p>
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
                    <option value="Bicycle">Bicycle (Local Zone)</option>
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

              {/* Profile Photo Upload */}
              <div className="p-3.5 bg-[#FFF3F3] border border-[#F1D9DC] rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-gray-800">
                    Profile Photo (Partner Delivery ID)
                  </label>
                  <span className="text-[10px] text-gray-400 font-medium">Optional (Can upload later)</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="relative shrink-0">
                    {formData.profilePhotoUrl ? (
                      <img
                        src={formData.profilePhotoUrl}
                        alt="Preview"
                        className="w-14 h-14 rounded-xl object-cover border-2 border-[#E8A0A8] shadow-2xs"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-white border border-dashed border-[#E8A0A8] flex items-center justify-center text-[#C94C5A] shadow-2xs">
                        <Camera size={20} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#C94C5A] hover:bg-[#A93647] text-white shadow-2xs cursor-pointer transition">
                      {photoUploading ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud size={14} />
                          <span>{formData.profilePhotoUrl ? 'Change Photo' : 'Upload Passport Photo'}</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoUpload}
                        disabled={photoUploading}
                      />
                    </label>
                    <p className="text-[10px] text-gray-500 mt-1">Clear front-facing photo for customer identification at doorstep.</p>
                  </div>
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
                  I declare no criminal record and consent to background verification for safe doorstep food delivery.
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: Work Details & Delivery Preferences (NEW DUAL-MODE STEP) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                  <Sparkles size={16} className="text-saffron" />
                  <span>Step 3: Work Details & Delivery Preferences</span>
                </h2>
                <p className="text-[11px] text-gray-500">
                  Choose how you want to work: direct dedicated tie-up with specific Jain restaurants OR city-wide independent runner network.
                </p>
              </div>

              {/* Mode Selector Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* OPTION A BUTTON */}
                <button
                  type="button"
                  onClick={() => handleChange('workMode', 'RESTAURANT_SPECIFIC')}
                  className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between ${
                    formData.workMode === 'RESTAURANT_SPECIFIC'
                      ? 'bg-maroon text-white border-maroon shadow-md ring-2 ring-maroon/20'
                      : 'bg-white text-gray-800 border-gray-200 hover:border-maroon/40 hover:bg-gray-50/80'
                  }`}
                >
                  <div className="flex items-start justify-between w-full mb-2">
                    <div className="flex items-center space-x-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        formData.workMode === 'RESTAURANT_SPECIFIC' ? 'bg-white/20 text-white' : 'bg-cream text-maroon'
                      }`}>
                        <Store size={18} />
                      </div>
                      <div>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold opacity-80 block">Option A</span>
                        <h3 className="font-bold text-xs leading-tight">Restaurant-Specific Partner</h3>
                      </div>
                    </div>
                    {formData.workMode === 'RESTAURANT_SPECIFIC' && (
                      <CheckCircle2 size={18} className="text-saffron shrink-0" />
                    )}
                  </div>
                  <p className={`text-[10.5px] leading-relaxed ${
                    formData.workMode === 'RESTAURANT_SPECIFIC' ? 'text-cream/90' : 'text-gray-500'
                  }`}>
                    Work dedicatedly with one or multiple chosen Jain restaurants. Receive orders exclusively from them.
                  </p>
                </button>

                {/* OPTION B BUTTON */}
                <button
                  type="button"
                  onClick={() => handleChange('workMode', 'CITY_WIDE')}
                  className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between ${
                    formData.workMode === 'CITY_WIDE'
                      ? 'bg-[#8F2638] text-white border-[#8F2638] shadow-md ring-2 ring-[#E8A0A8]'
                      : 'bg-white text-gray-800 border-gray-200 hover:border-[#C94C5A]/40 hover:bg-[#FFF3F3]/60'
                  }`}
                >
                  <div className="flex items-start justify-between w-full mb-2">
                    <div className="flex items-center space-x-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        formData.workMode === 'CITY_WIDE' ? 'bg-white/20 text-white' : 'bg-[#FCE8E8] text-[#8F2638]'
                      }`}>
                        <Globe size={18} />
                      </div>
                      <div>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold opacity-80 block">Option B</span>
                        <h3 className="font-bold text-xs leading-tight">City-Wide Independent Runner</h3>
                      </div>
                    </div>
                    {formData.workMode === 'CITY_WIDE' && (
                      <CheckCircle2 size={18} className="text-[#F8D7DA] shrink-0" />
                    )}
                  </div>
                  <p className={`text-[10.5px] leading-relaxed ${
                    formData.workMode === 'CITY_WIDE' ? 'text-white/90' : 'text-gray-500'
                  }`}>
                    Work across all registered pure Jain kitchens in your city. Shared on-demand delivery pool with flexible hours.
                  </p>
                </button>
              </div>

              {/* OPTION A DETAILS: RESTAURANT-SPECIFIC SELECTION */}
              {formData.workMode === 'RESTAURANT_SPECIFIC' && (
                <div className="space-y-3 p-4 bg-orange-50/40 border border-orange-200 rounded-2xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-orange-200/60 pb-2">
                    <div>
                      <h4 className="font-bold text-xs text-gray-900 flex items-center space-x-1.5">
                        <Store size={14} className="text-maroon" />
                        <span>Select Pure Jain Kitchen(s) to Partner With *</span>
                      </h4>
                      <p className="text-[10.5px] text-gray-500">
                        Select one or multiple kitchens where you will pick up food packages.
                      </p>
                    </div>
                    <span className="text-[10.5px] font-bold text-maroon bg-white px-2.5 py-1 rounded-lg border border-orange-200 shadow-2xs shrink-0">
                      {formData.selectedRestaurantIds.length} Selected
                    </span>
                  </div>

                  {/* Search bar for restaurants */}
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={restaurantSearchQuery}
                      onChange={(e) => setRestaurantSearchQuery(e.target.value)}
                      placeholder="Search kitchen by name, city or PIN code..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-300 rounded-xl bg-white focus:border-maroon focus:outline-none"
                    />
                  </div>

                  {/* Restaurant Cards Grid */}
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {restaurantsLoading ? (
                      <div className="py-8 text-center text-xs text-gray-400 flex items-center justify-center space-x-2">
                        <Loader2 size={16} className="animate-spin text-maroon" />
                        <span>Fetching registered Jain kitchens...</span>
                      </div>
                    ) : filteredRestaurants.length === 0 ? (
                      <div className="py-6 text-center text-xs text-gray-500 bg-white rounded-xl border">
                        No registered kitchens found matching "{restaurantSearchQuery}".
                      </div>
                    ) : (
                      filteredRestaurants.map((rest) => {
                        const isSelected = formData.selectedRestaurantIds.includes(rest._id);
                        return (
                          <div
                            key={rest._id}
                            onClick={() => handleToggleRestaurant(rest._id)}
                            className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-white border-maroon ring-2 ring-maroon/20 shadow-xs'
                                : 'bg-white hover:bg-gray-50 border-gray-200'
                            }`}
                          >
                            <div className="flex items-center space-x-3 min-w-0">
                              <img
                                src={rest.profilePhoto || '/logo.jpg'}
                                alt={rest.kitchenName}
                                className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0 bg-white"
                                onError={(e) => { e.target.src = '/logo.jpg'; }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center space-x-1.5 flex-wrap">
                                  <h5 className="font-bold text-xs text-gray-900 truncate">{rest.kitchenName}</h5>
                                  <span className="text-[9.5px] bg-green-50 text-green-700 font-bold px-1.5 py-0.2 rounded border border-green-200">
                                    ★ {rest.rating?.toFixed(1) || '4.9'}
                                  </span>
                                  <span className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded ${
                                    rest.isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                                  }`}>
                                    {rest.isOpen ? 'Open Now' : 'Closed'}
                                  </span>
                                </div>
                                <p className="text-[10px] text-gray-500 truncate mt-0.5">
                                  {rest.fullAddress || rest.city || 'Certified Jain Kitchen'}
                                </p>
                                <div className="flex items-center space-x-1 mt-1 flex-wrap gap-1">
                                  {(rest.servicePincodes || []).slice(0, 3).map((pin) => (
                                    <span key={pin} className="text-[9px] bg-[#FFF3F3] text-[#8F2638] font-extrabold px-1.5 py-0.2 rounded border border-[#F1D9DC]">
                                      {pin}
                                    </span>
                                  ))}
                                  <span className="text-[9px] text-emerald-700 font-bold flex items-center">
                                    ✓ Accepting Fleet
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition ${
                              isSelected ? 'bg-maroon text-white shadow-xs' : 'border border-gray-300'
                            }`}>
                              {isSelected && <Check size={13} />}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Mandatory Agreement Checkbox */}
                  <div className="pt-2 border-t border-orange-200/60">
                    <label className="flex items-start space-x-2 text-xs text-gray-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.restaurantAgreementAccepted}
                        onChange={(e) => handleChange('restaurantAgreementAccepted', e.target.checked)}
                        className="mt-0.5 rounded text-maroon focus:ring-maroon shrink-0"
                      />
                      <span className="text-[11px] leading-tight font-medium text-gray-700">
                        I agree to work as a delivery partner for the selected restaurant(s) and receive delivery assignments from them.
                      </span>
                    </label>
                  </div>

                  <div className="p-2.5 bg-white/80 border border-orange-200 rounded-xl text-[10.5px] text-gray-600 leading-relaxed">
                    <strong className="text-maroon">Restaurant Partner Rules:</strong> You will exclusively receive orders dispatched by your registered kitchen(s). Your dashboard will only display orders from these restaurants.
                  </div>
                </div>
              )}

              {/* OPTION B DETAILS: CITY-WIDE INDEPENDENT FLEET */}
              {formData.workMode === 'CITY_WIDE' && (
                <div className="space-y-3.5 p-4 bg-[#FFF3F3] border border-[#F1D9DC] rounded-2xl">
                  <div className="border-b border-[#F1D9DC] pb-2">
                    <h4 className="font-bold text-xs text-gray-900 flex items-center space-x-1.5">
                      <Globe size={14} className="text-[#8F2638]" />
                      <span>City-Wide Operating Network Coverage</span>
                    </h4>
                    <p className="text-[10.5px] text-gray-500">
                      Deliver across all participating Jain kitchens across neighborhoods in your operating city.
                    </p>
                  </div>

                  {/* State and City Selection */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Operating State */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-semibold text-gray-700">Operating State *</label>
                          <span className="text-[9.5px] font-bold text-[#8F2638] bg-[#FCE8E8] px-1.5 py-0.2 rounded-full border border-[#E8A0A8]">
                            All 28 States & 8 UTs
                          </span>
                        </div>
                        <select
                          value={formData.operatingState}
                          onChange={(e) => handleStateChange(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl bg-white font-medium focus:border-[#C94C5A] focus:outline-none"
                        >
                          <option value="">-- Select State / UT (All in India) --</option>
                          {STATE_GROUPS.map((grp) => (
                            <optgroup key={grp.group} label={`── ${grp.group} ──`}>
                              {grp.states.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </div>

                      {/* Operating City */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-semibold text-gray-700">Operating City *</label>
                          <span className="text-[9.5px] font-bold text-emerald-800 bg-emerald-100/70 px-1.5 py-0.2 rounded-full border border-emerald-200">
                            {formData.operatingState ? `${getCitiesForState(formData.operatingState).length} Cities in ${formData.operatingState}` : 'All Cities'}
                          </span>
                        </div>
                        
                        {/* Dual City Input with Datalist */}
                        <div className="relative">
                          <input
                            type="text"
                            list="operating-cities-list"
                            required
                            value={formData.operatingCity || formData.city}
                            onChange={(e) => handleCityInput(e.target.value, false)}
                            placeholder={formData.operatingState ? `Select or type city in ${formData.operatingState}...` : 'Type or select any Indian city...'}
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl bg-white font-medium focus:border-[#C94C5A] focus:outline-none"
                          />
                          <datalist id="operating-cities-list">
                            {(formData.operatingState ? getCitiesForState(formData.operatingState) : ALL_INDIAN_CITIES.map(c => c.city)).map((c) => (
                              <option key={c} value={c}>
                                {c} {formData.operatingState ? '' : `(${ALL_INDIAN_CITIES.find(item => item.city === c)?.state || ''})`}
                              </option>
                            ))}
                          </datalist>
                        </div>
                      </div>
                    </div>

                    {/* Quick Popular Cities Pills for Selected State */}
                    {formData.operatingState && getCitiesForState(formData.operatingState).length > 0 && (
                      <div className="pt-0.5">
                        <div className="flex items-center justify-between text-[10px] text-gray-500 mb-1">
                          <span className="font-semibold text-gray-700">
                            Cities in {formData.operatingState} ({getCitiesForState(formData.operatingState).length} available):
                          </span>
                          <span className="text-[9px] text-gray-400">Click any city to select</span>
                        </div>
                        <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-1.5 bg-white/90 rounded-xl border border-[#F1D9DC]">
                          {getCitiesForState(formData.operatingState).map((c) => {
                            const isSelected = (formData.operatingCity || formData.city || '').toLowerCase() === c.toLowerCase();
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => handleCityInput(c, false)}
                                className={`px-2 py-0.5 text-[10px] rounded-lg border transition ${
                                  isSelected
                                    ? 'bg-[#8F2638] text-white border-[#8F2638] font-bold shadow-2xs'
                                    : 'bg-white hover:bg-[#FCE8E8] text-gray-700 border-gray-200 font-medium'
                                }`}
                              >
                                {c}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Quick Popular States Pills */}
                    <div className="flex flex-wrap items-center gap-1 text-[10px] pt-0.5">
                      <span className="text-gray-400 font-semibold mr-0.5">Popular States:</span>
                      {['Punjab', 'Maharashtra', 'Madhya Pradesh', 'Delhi NCR', 'Uttar Pradesh', 'Gujarat', 'Rajasthan', 'Bihar', 'Karnataka', 'West Bengal'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStateChange(st)}
                          className={`px-2 py-0.5 rounded-md border text-[9.5px] transition ${
                            formData.operatingState === st
                              ? 'bg-maroon text-white border-maroon font-bold'
                              : 'bg-white text-gray-600 hover:bg-gray-50 border-gray-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Working Hours Selection */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Working Hours Commitment *</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'FULL_TIME', title: 'Full-Time', desc: '08:00 - 22:00' },
                        { id: 'PART_TIME', title: 'Part-Time', desc: 'Peak Meal Hours' },
                        { id: 'Flexible', title: 'Flexible', desc: 'Anytime On-Demand' }
                      ].map((hrs) => (
                        <button
                          key={hrs.id}
                          type="button"
                          onClick={() => handleChange('workingHoursType', hrs.id)}
                          className={`p-2.5 rounded-xl border text-center transition ${
                            formData.workingHoursType === hrs.id
                              ? 'bg-[#8F2638] text-white border-[#8F2638] font-bold shadow-xs'
                              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <span className="text-xs block font-bold">{hrs.title}</span>
                          <span className={`text-[9.5px] block mt-0.5 ${
                            formData.workingHoursType === hrs.id ? 'text-white/80' : 'text-gray-400'
                          }`}>
                            {hrs.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Explanation Banner */}
                  <div className="p-3 bg-white/90 border border-[#F1D9DC] rounded-xl text-[11px] text-gray-700 space-y-1">
                    <p className="font-semibold text-[#8F2638] flex items-center space-x-1">
                      <Sparkles size={12} />
                      <span>Shared City Delivery Pool</span>
                    </p>
                    <p className="text-[10.5px] leading-relaxed text-gray-600">
                      "As a city-wide delivery partner, you can receive delivery requests from different registered restaurants operating within your selected city. You have the flexibility to accept or reject requests in real-time."
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Bank Account Details */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h2 className="text-sm font-bold text-gray-900">Step 4: Bank Payout Account</h2>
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
              <div className="relative space-y-1.5" ref={bankDropdownRef}>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="block text-xs font-semibold text-gray-700">Bank Name *</label>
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
                    required
                    value={formData.bankName}
                    onChange={(e) => {
                      handleChange('bankName', e.target.value);
                      setIsBankDropdownOpen(false);
                    }}
                    className="w-full pl-9 pr-8 py-2 text-xs border border-gray-300 rounded-xl focus:border-maroon focus:outline-none bg-white font-medium text-gray-800"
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

                {/* Quick Popular Banks Pills */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[10px] text-gray-400 font-semibold py-0.5">Popular:</span>
                  {POPULAR_BANKS.slice(0, 6).map((b) => (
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
                <div className="p-4 bg-emerald-50/90 border border-emerald-300 rounded-2xl space-y-2.5 text-xs shadow-xs animate-in fade-in duration-200">
                  {ifscDetails.isTypoCorrected && (
                    <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-center justify-between">
                      <div>
                        <span className="font-bold">Branch Found:</span> For entered code <strong>{ifscDetails.originalInput}</strong>, the official registered code is <strong>{ifscDetails.suggestedCode}</strong>.
                      </div>
                      <button
                        type="button"
                        onClick={() => handleChange('ifsc', ifscDetails.suggestedCode)}
                        className="px-2.5 py-1 bg-amber-700 text-white font-bold rounded-lg text-[10px] hover:bg-amber-800 transition shrink-0 ml-2 shadow-xs"
                      >
                        Apply {ifscDetails.suggestedCode}
                      </button>
                    </div>
                  )}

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

          {/* STEP 5: Service Areas & Shift Coverage */}
          {step === 5 && (
            <div className="space-y-3.5">
              <div className="border-b border-gray-100 pb-2">
                <h2 className="text-sm font-bold text-gray-900">Step 5: Delivery Area &amp; PIN Code Coverage</h2>
                <p className="text-[11px] text-gray-500">Select PIN codes and neighborhoods where you will fulfill doorstep deliveries.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Add 6-Digit Serviceable PIN Code
                </label>
                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    maxLength={6}
                    value={customPincodeInput}
                    onChange={(e) => setCustomPincodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit PIN code (e.g. 462001)"
                    className="flex-1 px-3 py-2 text-xs border border-[#EBD0D4] rounded-xl focus:border-[#C94C5A] focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomPincode}
                    className="px-4 py-2 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold shadow-xs transition"
                  >
                    Add PIN
                  </button>
                </div>

                {formData.servicePincodes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {formData.servicePincodes.map((pin) => (
                      <span
                        key={pin}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8] rounded-lg text-xs font-mono font-bold"
                      >
                        <span>{pin}</span>
                        <button
                          type="button"
                          onClick={() => handlePincodeToggle(pin)}
                          className="text-[#8F2638] hover:text-[#651B2B] font-bold ml-1"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Or Select Active Marketplace Areas *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1 border border-gray-200 rounded-xl bg-gray-50/50">
                  {availableAreas.length === 0 ? (
                    <div className="col-span-full py-4 text-center text-xs text-gray-500">
                      Add your 6-digit operating PIN code above (e.g. {formData.pincode || 'your residential PIN code'}).
                    </div>
                  ) : (
                    availableAreas.flatMap((area, idx) =>
                      (area.pincodes && area.pincodes.length > 0 ? area.pincodes : [area.city]).map((pin, pIdx) => {
                        const code = String(pin).trim();
                        if (!code) return null;
                        const selected = formData.servicePincodes.includes(code);
                        return (
                          <button
                            key={`${code}-${idx}-${pIdx}`}
                            type="button"
                            onClick={() => handlePincodeToggle(code)}
                            className={`p-2.5 text-left rounded-xl text-xs font-medium border transition flex items-center justify-between ${
                              selected
                                ? 'bg-[#C94C5A] text-white border-[#C94C5A] shadow-sm'
                                : 'bg-white text-gray-800 border-gray-200 hover:border-[#C94C5A]/60'
                            }`}
                          >
                            <div className="min-w-0 pr-1">
                              <span className={`font-bold tracking-wide font-mono ${selected ? 'text-white' : 'text-gray-900'}`}>
                                {code}
                              </span>
                              <p className={`text-[10px] truncate max-w-[140px] ${selected ? 'text-[#FCE8E8]' : 'text-gray-500'}`}>
                                {area.city}
                              </p>
                            </div>
                            {selected ? (
                              <CheckCircle2 size={16} className="shrink-0 text-white" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-gray-300 shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )
                  )}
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
                  <option value="Late Night Express">Late Night Express (22:00 - 02:00)</option>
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
          </>
        )}
        </div>

        {/* Footer Navigation Buttons */}
        {!isSubmitted && (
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

            {step < 5 ? (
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
        )}
      </div>
    </div>
  );
}
