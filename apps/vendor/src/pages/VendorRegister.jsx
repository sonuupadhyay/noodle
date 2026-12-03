import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import {
  ChefHat,
  ShieldCheck,
  Building,
  FileText,
  CreditCard,
  Clock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Upload,
  Check,
  Camera,
  Image as ImageIcon,
  Eye,
  Trash2,
  FileCheck,
  X,
  ExternalLink,
  Landmark,
  Search,
  MapPin,
  Loader2,
  ChevronDown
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
import { compressImageFile, compressToDataUrl } from '../utils/imageCompressor';

export default function VendorRegister() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPhone = searchParams.get('phone') || '';
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Owner Details
    ownerName: '',
    phone: initialPhone,
    email: '',
    dob: '',
    profilePhoto: '',

    // Step 2: Kitchen Details
    kitchenName: '',
    kitchenType: 'Home Kitchen',
    kitchenDescription: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    latitude: '',
    longitude: '',
    kitchenPhotos: '',
    kitchenVideo: '',

    // Step 3: Jain Food Declaration
    noOnionGarlic: true,
    noRootVegetables: true,
    pureSatvik: true,
    separateUtensils: true,
    templeStyle: true,
    swamivatsalya: false,
    homemade: true,
    foodPrepPractices: 'Cooked fresh daily with pure cold-pressed groundnut oil, desi ghee and freshly grounded spices without any root extracts.',
    ingredientHandling: 'Ingredients stored in dedicated Satvik containers; zero entry of root vegetables or non-Jain produce into the premises.',
    contaminationPrevention: 'Completely segregated cooking vessels and serving containers reserved exclusively for Ahimsa Satvik meals.',
    signedDeclaration: false,

    // Step 4: Legal Documents & Uploads
    fssaiNumber: '',
    fssaiExpiry: '',
    fssaiPhoto: '',
    panNumber: '',
    panPhoto: '',
    gstNumber: '',
    gstPhoto: '',
    aadhaarNumber: '',

    // Step 5: Bank Details
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',

    // Step 6: Business Capacity
    dailyCapacity: 100,
    maxOrdersPerHour: 20,
    defaultPrepTimeMinutes: 25,
    minOrderValueRupees: 150,
    serviceCities: 'Indore, Bhopal',
    servicePincodes: '452001, 462001',
    openTime: '06:00',
    closeTime: '23:00',
    breakfastAvailable: true,
    lunchAvailable: true,
    dinnerAvailable: true,
    weeklyOff: 'None (Open 7 Days)'
  });

  const [uploadingField, setUploadingField] = useState(null);
  const [previewDocModal, setPreviewDocModal] = useState(null);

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

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  // State & City auto-detection and synchronization
  const handleVendorCityInput = (val) => {
    updateField('city', val);
    const detectedState = findStateForCity(val);
    if (detectedState) {
      updateField('state', detectedState);
    }
  };

  const handleVendorStateChange = (selectedState) => {
    updateField('state', selectedState);
    const stateCities = getCitiesForState(selectedState);
    if (formData.city && !stateCities.some((c) => c.toLowerCase() === formData.city.toLowerCase())) {
      if (stateCities.length > 0) {
        updateField('city', stateCities[0]);
      }
    }
  };

  // Real-time IFSC lookup & branch location resolver
  const handleIfscChange = async (val) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    updateField('ifsc', clean);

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
        // Automatically sync bankName if empty or user hasn't selected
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

  // Direct Cloudinary file upload helper with client-side compression & instant compact DataURL fallback
  const handleFileUpload = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    setError('');

    try {
      const isPdf = file.type === 'application/pdf';
      // Compress phone photos client-side in ~30ms down to ~100KB to prevent network timeouts
      const processedFile = isPdf ? file : await compressImageFile(file, 1280, 0.78);

      const uploadData = new FormData();
      uploadData.append('image', processedFile);
      uploadData.append('file', processedFile);
      uploadData.append('document', processedFile);
      uploadData.append('folder', 'jain-vendor-onboarding');

      const endpoint = isPdf ? '/upload/document' : '/upload/image';

      const res = await api.post(endpoint, uploadData, {
        timeout: 15000
      });

      if (res.success && res.data?.url) {
        updateField(field, res.data.url);
      } else {
        throw new Error(res.message || 'Upload did not return URL');
      }
    } catch (err) {
      console.warn('Backend upload error, using instant compact data URL fallback', err);
      try {
        const compactDataUrl = await compressToDataUrl(file, 1200, 0.75);
        updateField(field, compactDataUrl);
      } catch (readErr) {
        setError('Failed to process image file. Please try another image.');
      }
    } finally {
      setUploadingField(null);
    }
  };

  const handleNext = (e) => {
    e.preventDefault();
    setError('');

    // Step-by-step validations
    if (currentStep === 1) {
      if (!formData.ownerName || !formData.phone) {
        setError('Please enter Owner Name and 10-digit Mobile Number.');
        return;
      }
      if (formData.phone.length !== 10) {
        setError('Please enter a valid 10-digit mobile number.');
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.kitchenName || !formData.city || !formData.street) {
        setError('Please provide Kitchen Name, Street Address, and City.');
        return;
      }
    } else if (currentStep === 3) {
      if (!formData.signedDeclaration) {
        setError('You must accept and sign the Sacred Ahimsa Jain Food Declaration to proceed.');
        return;
      }
    } else if (currentStep === 4) {
      if (!formData.fssaiNumber) {
        setError('FSSAI License or Registration number is required for home food marketplace partner onboarding.');
        return;
      }
      if (!formData.profilePhoto) {
        setError('Please upload the Owner Photo (Passport size photo) to proceed.');
        return;
      }
      if (!formData.kitchenPhotos) {
        setError('Please upload the Kitchen Photo (Cooking area / hygiene setup) to proceed.');
        return;
      }
      if (!formData.panPhoto) {
        setError('Please upload the Owner PAN Card Photo to proceed.');
        return;
      }
      if (!formData.fssaiPhoto) {
        setError('Please upload the FSSAI License / Registration Certificate document to proceed.');
        return;
      }
    } else if (currentStep === 5) {
      if (!formData.accountHolder) {
        setError('Please enter the Account Holder Name as per bank passbook.');
        return;
      }
      if (!formData.bankName) {
        setError('Please enter your Bank Name.');
        return;
      }
      if (!formData.accountNumber) {
        setError('Please enter your Bank Account Number.');
        return;
      }
      if (!formData.confirmAccountNumber) {
        setError('Please enter the Confirm Account Number.');
        return;
      }
      if (formData.accountNumber !== formData.confirmAccountNumber) {
        setError('Account Number and Confirm Account Number do not match. Please re-enter carefully.');
        return;
      }
      if (!formData.ifsc) {
        setError('Please provide your Bank IFSC Code for order settlements.');
        return;
      }
      if (formData.ifsc.trim().length !== 11) {
        setError('Please enter a valid 11-character IFSC Code (e.g. SBIN0001234).');
        return;
      }
    }

    if (currentStep < 6) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');

    const payload = {
      phone: formData.phone,
      email: formData.email,
      kitchenName: formData.kitchenName,
      ownerName: formData.ownerName,
      kitchenType: formData.kitchenType,
      kitchenDescription: formData.kitchenDescription,
      dob: formData.dob,
      aadhaarNumber: formData.aadhaarNumber,
      profilePhoto: formData.profilePhoto,
      kitchenPhotos: formData.kitchenPhotos ? [formData.kitchenPhotos] : [],
      kitchenVideo: formData.kitchenVideo,
      address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        location: {
          type: 'Point',
          coordinates: [
            parseFloat(formData.longitude) || 77.4126,
            parseFloat(formData.latitude) || 23.2599
          ]
        }
      },
      fssaiNumber: formData.fssaiNumber,
      fssaiExpiry: formData.fssaiExpiry ? new Date(formData.fssaiExpiry) : undefined,
      fssaiPhoto: formData.fssaiPhoto,
      panNumber: formData.panNumber,
      panPhoto: formData.panPhoto,
      gstNumber: formData.gstNumber,
      gstPhoto: formData.gstPhoto,
      bankDetails: {
        accountHolder: formData.accountHolder || formData.ownerName,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifsc
      },
      serviceCities: formData.serviceCities.split(',').map(s => s.trim()).filter(Boolean),
      servicePincodes: formData.servicePincodes.split(',').map(s => s.trim()).filter(Boolean),
      jainDeclaration: {
        noOnionGarlic: formData.noOnionGarlic,
        noRootVegetables: formData.noRootVegetables,
        pureSatvik: formData.pureSatvik,
        separateUtensils: formData.separateUtensils,
        templeStyle: formData.templeStyle,
        swamivatsalya: formData.swamivatsalya,
        homemade: formData.homemade,
        signedByOwner: formData.signedDeclaration,
        foodPrepPractices: formData.foodPrepPractices,
        ingredientHandling: formData.ingredientHandling,
        contaminationPrevention: formData.contaminationPrevention
      },
      cookingCapacity: {
        dailyCapacity: parseInt(formData.dailyCapacity, 10) || 100,
        maxOrdersPerHour: parseInt(formData.maxOrdersPerHour, 10) || 20,
        defaultPrepTimeMinutes: parseInt(formData.defaultPrepTimeMinutes, 10) || 25,
        minOrderValueRupees: parseInt(formData.minOrderValueRupees, 10) || 150
      },
      operatingHours: {
        isOpen: true,
        openTime: formData.openTime,
        closeTime: formData.closeTime,
        breakfastAvailable: formData.breakfastAvailable,
        lunchAvailable: formData.lunchAvailable,
        dinnerAvailable: formData.dinnerAvailable,
        weeklyOff: formData.weeklyOff || 'None (Open 7 Days)'
      }
    };

    try {
      const res = await api.post('/vendor/register', payload, { timeout: 60000 });
      if (res.success) {
        setSuccess({
          kitchenName: formData.kitchenName,
          ownerName: formData.ownerName,
          phone: formData.phone,
          status: 'PENDING_VERIFICATION'
        });
      }
    } catch (err) {
      setError(err.message || 'Registration submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, title: 'Owner Details', icon: ChefHat },
    { num: 2, title: 'Kitchen Info', icon: Building },
    { num: 3, title: 'Ahimsa Vow', icon: ShieldCheck },
    { num: 4, title: 'FSSAI & Legal', icon: FileText },
    { num: 5, title: 'Bank Account', icon: CreditCard },
    { num: 6, title: 'Capacity & Slots', icon: Clock }
  ];

  return (
    <div className="min-h-screen bg-cream/40 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <img 
            src="/logo.jpg" 
            alt="Noodle Logo" 
            className="h-16 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-md border border-[#F1D9DC]" 
          />
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#8F2638]">
            Noodle Kitchen Partner Registration
          </h1>
          <p className="text-xs text-gray-600 max-w-lg mx-auto">
            Deliver pure Jain Satvik food to customers across your city. Fast onboarding, neighborhood delivery zones & guaranteed weekly settlements.
          </p>
        </div>

        {/* Multi-Step Stepper Progress Bar */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between min-w-[500px]">
            {steps.map((s, idx) => {
              const Icon = s.icon;
              const isPast = currentStep > s.num;
              const isCurrent = currentStep === s.num;
              return (
                <div key={s.num} className="flex items-center space-x-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition ${
                      isPast
                        ? 'bg-green-700 text-white'
                        : isCurrent
                        ? 'bg-maroon text-white ring-4 ring-saffron/30'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {isPast ? <Check size={14} /> : s.num}
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      isCurrent ? 'text-maroon font-bold' : isPast ? 'text-green-800' : 'text-gray-400'
                    }`}
                  >
                    {s.title}
                  </span>
                  {idx < steps.length - 1 && (
                    <div className={`h-0.5 w-6 sm:w-10 ${isPast ? 'bg-green-600' : 'bg-gray-200'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Feedback Alert */}
        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Registration Success View */}
        {success ? (
          <div className="bg-white p-8 sm:p-10 rounded-3xl border border-green-200 shadow-xl text-center space-y-4">
            <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto text-2xl">
              <CheckCircle2 size={36} />
            </div>
            <h2 className="text-xl font-bold font-display text-gray-900">Registration Dossier Submitted!</h2>
            <p className="text-xs text-gray-600 leading-relaxed max-w-md mx-auto">
              Thank you, <strong className="text-gray-900">{success.ownerName}</strong>. Your kitchen partnership application for <strong className="text-maroon">{success.kitchenName}</strong> has been logged in <span className="font-bold text-amber-700">PENDING_VERIFICATION</span> status.
            </p>
            <div className="p-3 bg-cream rounded-xl font-mono text-xs font-bold text-maroon border border-saffron/30 max-w-sm mx-auto">
              Status: PENDING_VERIFICATION {success.phone && `• Registered Phone: +91 ${success.phone}`}
            </div>
            <p className="text-xs text-gray-500">
              Our city quality auditor will visit your kitchen for the Ahimsa hygiene check within 24 to 48 hours.
            </p>
            <div className="pt-2 flex justify-center space-x-3">
              <Link
                to="/vendor/login"
                className="px-5 py-2.5 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
              >
                Go to Vendor Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleNext} className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 text-xs">
            {/* STEP 1: OWNER DETAILS */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-maroon font-display border-b pb-2">Step 1: Kitchen Owner Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Owner Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.ownerName}
                      onChange={(e) => updateField('ownerName', e.target.value)}
                      placeholder="e.g. Suresh Kumar Jain"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Mobile Number (10 digits) *</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={formData.phone}
                      onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit mobile"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon font-bold text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Email Address</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="kitchen@example.com"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Date of Birth (Optional)</label>
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => updateField('dob', e.target.value)}
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: KITCHEN DETAILS */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-maroon font-display border-b pb-2">Step 2: Kitchen Location & Facility</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-semibold mb-1">Kitchen / Business Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.kitchenName}
                      onChange={(e) => updateField('kitchenName', e.target.value)}
                      placeholder="e.g. Shri Mahavir Pure Jain Bhojanalaya"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Kitchen Type</label>
                    <select
                      value={formData.kitchenType}
                      onChange={(e) => updateField('kitchenType', e.target.value)}
                      className="w-full p-2.5 border rounded-xl bg-white"
                    >
                      <option value="Home Kitchen">Authentic Jain Home Kitchen</option>
                      <option value="Cloud Kitchen">Dedicated Satvik Cloud Kitchen</option>
                      <option value="Restaurant">Pure Vegetarian / Jain Restaurant</option>
                      <option value="Trust Kitchen">Dharamshala / Jain Trust Bhojanalaya</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-gray-700 font-semibold">State *</label>
                      <span className="text-[10px] font-bold text-railBlue bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                        All 28 States & 8 UTs
                      </span>
                    </div>
                    <select
                      value={formData.state}
                      onChange={(e) => handleVendorStateChange(e.target.value)}
                      className="w-full p-2.5 border rounded-xl bg-white focus:outline-none focus:border-maroon font-medium text-sm"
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
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-gray-700 font-semibold">City *</label>
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {formData.state ? `${getCitiesForState(formData.state).length} Cities in ${formData.state}` : 'All Cities'}
                      </span>
                    </div>
                    <input
                      type="text"
                      list="vendor-cities-list"
                      required
                      value={formData.city}
                      onChange={(e) => handleVendorCityInput(e.target.value)}
                      placeholder={formData.state ? `Select or type city in ${formData.state}...` : 'e.g. Bhopal, Jalandhar, Mumbai...'}
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon text-sm"
                    />
                    <datalist id="vendor-cities-list">
                      {(formData.state ? getCitiesForState(formData.state) : ALL_INDIAN_CITIES.map(c => c.city)).map((c) => (
                        <option key={c} value={c}>
                          {c} {formData.state ? '' : `(${ALL_INDIAN_CITIES.find(item => item.city === c)?.state || ''})`}
                        </option>
                      ))}
                    </datalist>
                  </div>

                  {/* Popular Cities in selected state */}
                  {formData.state && getCitiesForState(formData.state).length > 0 && (
                    <div className="sm:col-span-2 pt-0.5">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                        <span className="font-semibold text-gray-700">
                          Cities in {formData.state} ({getCitiesForState(formData.state).length} available):
                        </span>
                        <span className="text-[11px] text-gray-400">Click any city to quick-select</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-gray-50 rounded-xl border border-gray-200">
                        {getCitiesForState(formData.state).map((c) => {
                          const isSelected = (formData.city || '').toLowerCase() === c.toLowerCase();
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => handleVendorCityInput(c)}
                              className={`px-2.5 py-1 text-xs rounded-lg border transition ${
                                isSelected
                                  ? 'bg-maroon text-white border-maroon font-bold shadow-xs'
                                  : 'bg-white hover:bg-red-50 text-gray-700 border-gray-200 font-medium'
                              }`}
                            >
                              {c}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-semibold mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={formData.street}
                      onChange={(e) => updateField('street', e.target.value)}
                      placeholder="Shop 12, Main Market Road, Near Landmark"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Pincode</label>
                    <input
                      type="text"
                      value={formData.pincode}
                      onChange={(e) => updateField('pincode', e.target.value)}
                      placeholder="462001"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: JAIN FOOD DECLARATION */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b pb-2">
                  <h3 className="text-base font-bold text-maroon font-display">Step 3: Sacred Ahimsa Jain Food Declaration</h3>
                  <span className="text-[10px] font-bold text-green-800 bg-green-100 px-2 py-0.5 rounded">Strict Ahimsa</span>
                </div>

                <div className="bg-cream/60 p-4 rounded-2xl border border-saffron/30 space-y-3">
                  <p className="text-gray-700 text-[11px] leading-relaxed">
                    By submitting this registration, you affirm under legal and spiritual obligation that all meals cooked for customers will comply with the following vows:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center space-x-2 bg-white p-2.5 rounded-xl border border-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.noOnionGarlic}
                        onChange={(e) => updateField('noOnionGarlic', e.target.checked)}
                        className="rounded text-maroon focus:ring-maroon"
                      />
                      <span className="font-semibold text-gray-800">Zero Onion & Garlic (Alliums)</span>
                    </label>
                    <label className="flex items-center space-x-2 bg-white p-2.5 rounded-xl border border-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.noRootVegetables}
                        onChange={(e) => updateField('noRootVegetables', e.target.checked)}
                        className="rounded text-maroon focus:ring-maroon"
                      />
                      <span className="font-semibold text-gray-800">Zero Root Vegetables (Kandmool)</span>
                    </label>
                    <label className="flex items-center space-x-2 bg-white p-2.5 rounded-xl border border-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.separateUtensils}
                        onChange={(e) => updateField('separateUtensils', e.target.checked)}
                        className="rounded text-maroon focus:ring-maroon"
                      />
                      <span className="font-semibold text-gray-800">Segregated Cookware & Vessels</span>
                    </label>
                    <label className="flex items-center space-x-2 bg-white p-2.5 rounded-xl border border-gray-200">
                      <input
                        type="checkbox"
                        checked={formData.pureSatvik}
                        onChange={(e) => updateField('pureSatvik', e.target.checked)}
                        className="rounded text-maroon focus:ring-maroon"
                      />
                      <span className="font-semibold text-gray-800">100% Pure Satvik Ingredients</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Cross-Contamination Prevention Method *</label>
                  <textarea
                    rows={2}
                    value={formData.contaminationPrevention}
                    onChange={(e) => updateField('contaminationPrevention', e.target.value)}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>

                <div className="p-3 bg-red-50 rounded-xl border border-red-200">
                  <label className="flex items-start space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.signedDeclaration}
                      onChange={(e) => updateField('signedDeclaration', e.target.checked)}
                      className="mt-0.5 rounded text-maroon focus:ring-maroon"
                    />
                    <span className="text-[11px] text-red-900 font-medium">
                      I solemnly affirm that if any breach of Ahimsa principles is found in my kitchen, my account will be permanently blacklisted and reported to food safety authorities.
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* STEP 4: LEGAL DOCUMENTS & DOCUMENT UPLOADS */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-maroon font-display border-b pb-2">
                    Step 4: FSSAI License & Government Registrations
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Please provide your statutory registration numbers and upload verification document photos for admin audit.
                  </p>
                </div>

                {/* Text Inputs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">
                      FSSAI Registration / License Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fssaiNumber}
                      onChange={(e) => updateField('fssaiNumber', e.target.value)}
                      placeholder="14-digit FSSAI number"
                      className="w-full p-2.5 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">FSSAI Expiry Date</label>
                    <input
                      type="date"
                      value={formData.fssaiExpiry}
                      onChange={(e) => updateField('fssaiExpiry', e.target.value)}
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">PAN Card Number</label>
                    <input
                      type="text"
                      value={formData.panNumber}
                      onChange={(e) => updateField('panNumber', e.target.value.toUpperCase())}
                      placeholder="ABCDE1234F"
                      className="w-full p-2.5 border rounded-xl font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">GSTIN (Optional for small home kitchens)</label>
                    <input
                      type="text"
                      value={formData.gstNumber}
                      onChange={(e) => updateField('gstNumber', e.target.value.toUpperCase())}
                      placeholder="15-digit GSTIN"
                      className="w-full p-2.5 border rounded-xl font-mono uppercase"
                    />
                  </div>
                </div>

                {/* Document Upload Section - Exact Match of User Specifications */}
                <div className="pt-4 border-t border-gray-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                        <Camera size={16} className="text-maroon" />
                        <span>Required KYC & Premises Photographs</span>
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        Upload clear images or PDFs. Files are directly encrypted & stored on cloud CDN for admin verification.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-maroon bg-maroon/10 px-2.5 py-1 rounded-full">
                      Step 4 Audit Proofs
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* 1. Owner Photo */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.profilePhoto ? 'bg-emerald-50/50 border-emerald-300' : 'bg-gray-50/60 border-gray-200 hover:border-maroon/40'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-gray-900 text-xs">Owner Photo</span>
                            <span className="text-[10px] text-red-600 font-bold">*</span>
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">Passport-size recent photo of kitchen owner</p>
                        </div>
                        {formData.profilePhoto ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <Check size={11} strokeWidth={3} />
                            <span>Uploaded</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Required</span>
                        )}
                      </div>

                      {formData.profilePhoto ? (
                        <div className="flex items-center space-x-3 mt-2">
                          <div className="w-16 h-16 rounded-xl border border-emerald-300 overflow-hidden bg-white shrink-0 shadow-xs relative group cursor-pointer" onClick={() => setPreviewDocModal({ title: 'Owner Photo', url: formData.profilePhoto })}>
                            <img src={formData.profilePhoto} alt="Owner" className="w-full h-full object-cover group-hover:scale-105 transition" />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                              <Eye size={16} />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-[11px] font-semibold text-emerald-800 truncate">✓ Owner Photo Ready</p>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => setPreviewDocModal({ title: 'Owner Photo', url: formData.profilePhoto })}
                                className="text-[10px] font-bold text-blue-600 hover:underline"
                              >
                                View
                              </button>
                              <label className="text-[10px] font-bold text-gray-600 hover:text-maroon cursor-pointer">
                                <span>Change</span>
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload('profilePhoto', e.target.files[0])} />
                              </label>
                              <button
                                type="button"
                                onClick={() => updateField('profilePhoto', '')}
                                className="text-[10px] font-bold text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <label className="mt-2 block cursor-pointer">
                          <div className="border border-dashed border-gray-300 hover:border-maroon rounded-xl p-3 text-center bg-white hover:bg-cream/40 transition">
                            {uploadingField === 'profilePhoto' ? (
                              <div className="flex items-center justify-center space-x-2 text-maroon font-bold text-xs py-2">
                                <span className="animate-spin text-lg">⏳</span>
                                <span>Uploading Owner Photo...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center space-y-1 py-1">
                                <Upload size={18} className="text-gray-400" />
                                <span className="font-bold text-maroon text-xs">Choose Owner Photo</span>
                                <span className="text-[9.5px] text-gray-400">JPG, PNG up to 10MB</span>
                              </div>
                            )}
                          </div>
                          <input type="file" accept="image/*" className="hidden" disabled={uploadingField === 'profilePhoto'} onChange={(e) => handleFileUpload('profilePhoto', e.target.files[0])} />
                        </label>
                      )}
                    </div>

                    {/* 2. Kitchen Photo */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.kitchenPhotos ? 'bg-emerald-50/50 border-emerald-300' : 'bg-gray-50/60 border-gray-200 hover:border-maroon/40'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-gray-900 text-xs">Kitchen Photo</span>
                            <span className="text-[10px] text-red-600 font-bold">*</span>
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">Cooking area, utensils & hygiene setup</p>
                        </div>
                        {formData.kitchenPhotos ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <Check size={11} strokeWidth={3} />
                            <span>Uploaded</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Required</span>
                        )}
                      </div>

                      {formData.kitchenPhotos ? (
                        <div className="flex items-center space-x-3 mt-2">
                          <div className="w-16 h-16 rounded-xl border border-emerald-300 overflow-hidden bg-white shrink-0 shadow-xs relative group cursor-pointer" onClick={() => setPreviewDocModal({ title: 'Kitchen Photo', url: formData.kitchenPhotos })}>
                            <img src={formData.kitchenPhotos} alt="Kitchen" className="w-full h-full object-cover group-hover:scale-105 transition" />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                              <Eye size={16} />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-[11px] font-semibold text-emerald-800 truncate">✓ Kitchen Setup Photo Ready</p>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => setPreviewDocModal({ title: 'Kitchen Photo', url: formData.kitchenPhotos })}
                                className="text-[10px] font-bold text-blue-600 hover:underline"
                              >
                                View
                              </button>
                              <label className="text-[10px] font-bold text-gray-600 hover:text-maroon cursor-pointer">
                                <span>Change</span>
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload('kitchenPhotos', e.target.files[0])} />
                              </label>
                              <button
                                type="button"
                                onClick={() => updateField('kitchenPhotos', '')}
                                className="text-[10px] font-bold text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <label className="mt-2 block cursor-pointer">
                          <div className="border border-dashed border-gray-300 hover:border-maroon rounded-xl p-3 text-center bg-white hover:bg-cream/40 transition">
                            {uploadingField === 'kitchenPhotos' ? (
                              <div className="flex items-center justify-center space-x-2 text-maroon font-bold text-xs py-2">
                                <span className="animate-spin text-lg">⏳</span>
                                <span>Uploading Kitchen Photo...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center space-y-1 py-1">
                                <Upload size={18} className="text-gray-400" />
                                <span className="font-bold text-maroon text-xs">Choose Kitchen Photo</span>
                                <span className="text-[9.5px] text-gray-400">Cooking area photo (JPG/PNG)</span>
                              </div>
                            )}
                          </div>
                          <input type="file" accept="image/*" className="hidden" disabled={uploadingField === 'kitchenPhotos'} onChange={(e) => handleFileUpload('kitchenPhotos', e.target.files[0])} />
                        </label>
                      )}
                    </div>

                    {/* 3. Owner PAN Photo */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.panPhoto ? 'bg-emerald-50/50 border-emerald-300' : 'bg-gray-50/60 border-gray-200 hover:border-maroon/40'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-gray-900 text-xs">Owner PAN Photo</span>
                            <span className="text-[10px] text-red-600 font-bold">*</span>
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">Front side clear scan of Income Tax PAN Card</p>
                        </div>
                        {formData.panPhoto ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <Check size={11} strokeWidth={3} />
                            <span>Uploaded</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Required</span>
                        )}
                      </div>

                      {formData.panPhoto ? (
                        <div className="flex items-center space-x-3 mt-2">
                          <div className="w-16 h-16 rounded-xl border border-emerald-300 overflow-hidden bg-white shrink-0 shadow-xs relative group cursor-pointer" onClick={() => setPreviewDocModal({ title: 'Owner PAN Photo', url: formData.panPhoto })}>
                            <img src={formData.panPhoto} alt="PAN Card" className="w-full h-full object-cover group-hover:scale-105 transition" />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                              <Eye size={16} />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-[11px] font-semibold text-emerald-800 truncate">✓ PAN Card Proof Attached</p>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => setPreviewDocModal({ title: 'Owner PAN Photo', url: formData.panPhoto })}
                                className="text-[10px] font-bold text-blue-600 hover:underline"
                              >
                                View
                              </button>
                              <label className="text-[10px] font-bold text-gray-600 hover:text-maroon cursor-pointer">
                                <span>Change</span>
                                <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFileUpload('panPhoto', e.target.files[0])} />
                              </label>
                              <button
                                type="button"
                                onClick={() => updateField('panPhoto', '')}
                                className="text-[10px] font-bold text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <label className="mt-2 block cursor-pointer">
                          <div className="border border-dashed border-gray-300 hover:border-maroon rounded-xl p-3 text-center bg-white hover:bg-cream/40 transition">
                            {uploadingField === 'panPhoto' ? (
                              <div className="flex items-center justify-center space-x-2 text-maroon font-bold text-xs py-2">
                                <span className="animate-spin text-lg">⏳</span>
                                <span>Uploading PAN Card Photo...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center space-y-1 py-1">
                                <Upload size={18} className="text-gray-400" />
                                <span className="font-bold text-maroon text-xs">Choose Owner PAN Photo</span>
                                <span className="text-[9.5px] text-gray-400">Clear photo or scan (JPG, PNG, PDF)</span>
                              </div>
                            )}
                          </div>
                          <input type="file" accept="image/*,application/pdf" className="hidden" disabled={uploadingField === 'panPhoto'} onChange={(e) => handleFileUpload('panPhoto', e.target.files[0])} />
                        </label>
                      )}
                    </div>

                    {/* 4. FSSAI License Document / Photo */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.fssaiPhoto ? 'bg-emerald-50/50 border-emerald-300' : 'bg-gray-50/60 border-gray-200 hover:border-maroon/40'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-gray-900 text-xs">FSSAI License / Certificate</span>
                            <span className="text-[10px] text-red-600 font-bold">*</span>
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">FSSAI registration certificate or clearance slip</p>
                        </div>
                        {formData.fssaiPhoto ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <Check size={11} strokeWidth={3} />
                            <span>Uploaded</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Required</span>
                        )}
                      </div>

                      {formData.fssaiPhoto ? (
                        <div className="flex items-center space-x-3 mt-2">
                          <div className="w-16 h-16 rounded-xl border border-emerald-300 overflow-hidden bg-white shrink-0 shadow-xs relative group cursor-pointer flex items-center justify-center" onClick={() => setPreviewDocModal({ title: 'FSSAI Certificate', url: formData.fssaiPhoto })}>
                            {formData.fssaiPhoto.endsWith('.pdf') ? (
                              <FileText size={28} className="text-maroon" />
                            ) : (
                              <img src={formData.fssaiPhoto} alt="FSSAI" className="w-full h-full object-cover group-hover:scale-105 transition" />
                            )}
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                              <Eye size={16} />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-[11px] font-semibold text-emerald-800 truncate">✓ FSSAI Document Attached</p>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => setPreviewDocModal({ title: 'FSSAI Certificate', url: formData.fssaiPhoto })}
                                className="text-[10px] font-bold text-blue-600 hover:underline"
                              >
                                View
                              </button>
                              <label className="text-[10px] font-bold text-gray-600 hover:text-maroon cursor-pointer">
                                <span>Change</span>
                                <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFileUpload('fssaiPhoto', e.target.files[0])} />
                              </label>
                              <button
                                type="button"
                                onClick={() => updateField('fssaiPhoto', '')}
                                className="text-[10px] font-bold text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <label className="mt-2 block cursor-pointer">
                          <div className="border border-dashed border-gray-300 hover:border-maroon rounded-xl p-3 text-center bg-white hover:bg-cream/40 transition">
                            {uploadingField === 'fssaiPhoto' ? (
                              <div className="flex items-center justify-center space-x-2 text-maroon font-bold text-xs py-2">
                                <span className="animate-spin text-lg">⏳</span>
                                <span>Uploading FSSAI Document...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center space-y-1 py-1">
                                <Upload size={18} className="text-gray-400" />
                                <span className="font-bold text-maroon text-xs">Choose FSSAI Certificate</span>
                                <span className="text-[9.5px] text-gray-400">PDF or photo scan (up to 10MB)</span>
                              </div>
                            )}
                          </div>
                          <input type="file" accept="image/*,application/pdf" className="hidden" disabled={uploadingField === 'fssaiPhoto'} onChange={(e) => handleFileUpload('fssaiPhoto', e.target.files[0])} />
                        </label>
                      )}
                    </div>

                    {/* 5. GSTIN Photo (Optional) */}
                    <div className={`sm:col-span-2 p-4 rounded-2xl border transition-all ${formData.gstPhoto ? 'bg-emerald-50/50 border-emerald-300' : 'bg-gray-50/60 border-gray-200 hover:border-maroon/40'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-gray-900 text-xs">GSTIN photo (Optional)</span>
                            <span className="text-[10px] text-gray-400 font-normal">(Optional for small home kitchens)</span>
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5">GST Registration Certificate if applicable</p>
                        </div>
                        {formData.gstPhoto ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            <Check size={11} strokeWidth={3} />
                            <span>Uploaded</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-gray-500 bg-gray-200 px-2 py-0.5 rounded">Optional</span>
                        )}
                      </div>

                      {formData.gstPhoto ? (
                        <div className="flex items-center space-x-3 mt-2">
                          <div className="w-16 h-16 rounded-xl border border-emerald-300 overflow-hidden bg-white shrink-0 shadow-xs relative group cursor-pointer flex items-center justify-center" onClick={() => setPreviewDocModal({ title: 'GSTIN Certificate', url: formData.gstPhoto })}>
                            {formData.gstPhoto.endsWith('.pdf') ? (
                              <FileText size={28} className="text-maroon" />
                            ) : (
                              <img src={formData.gstPhoto} alt="GST" className="w-full h-full object-cover group-hover:scale-105 transition" />
                            )}
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                              <Eye size={16} />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-[11px] font-semibold text-emerald-800 truncate">✓ GSTIN Certificate Attached</p>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => setPreviewDocModal({ title: 'GSTIN Certificate', url: formData.gstPhoto })}
                                className="text-[10px] font-bold text-blue-600 hover:underline"
                              >
                                View
                              </button>
                              <label className="text-[10px] font-bold text-gray-600 hover:text-maroon cursor-pointer">
                                <span>Change</span>
                                <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFileUpload('gstPhoto', e.target.files[0])} />
                              </label>
                              <button
                                type="button"
                                onClick={() => updateField('gstPhoto', '')}
                                className="text-[10px] font-bold text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <label className="mt-2 block cursor-pointer">
                          <div className="border border-dashed border-gray-300 hover:border-maroon rounded-xl p-3 text-center bg-white hover:bg-cream/40 transition">
                            {uploadingField === 'gstPhoto' ? (
                              <div className="flex items-center justify-center space-x-2 text-maroon font-bold text-xs py-2">
                                <span className="animate-spin text-lg">⏳</span>
                                <span>Uploading GSTIN Certificate...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center space-y-1 py-1">
                                <Upload size={18} className="text-gray-400" />
                                <span className="font-bold text-maroon text-xs">Choose GSTIN Photo / PDF</span>
                                <span className="text-[9.5px] text-gray-400">Optional for registered firms (JPG, PNG, PDF)</span>
                              </div>
                            )}
                          </div>
                          <input type="file" accept="image/*,application/pdf" className="hidden" disabled={uploadingField === 'gstPhoto'} onChange={(e) => handleFileUpload('gstPhoto', e.target.files[0])} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: BANK DETAILS */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-maroon font-display border-b pb-2">Step 5: Bank Account for Order Settlements</h3>
                <p className="text-[11px] text-gray-500">
                  Your 80% net food earnings will be deposited automatically into this bank account on a weekly settlement cycle.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Account Holder Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.accountHolder}
                      onChange={(e) => updateField('accountHolder', e.target.value)}
                      placeholder="Name as per Bank Passbook / Cheque"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>

                  {/* Searchable & Selectable Indian Banks */}
                  <div className="relative space-y-1.5" ref={bankDropdownRef}>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="block text-gray-700 font-semibold">Bank Name *</label>
                      <span className="text-[10px] text-maroon font-bold bg-cream px-2 py-0.5 rounded-full border border-saffron/30">
                        All Indian Banks
                      </span>
                    </div>

                    {/* Primary Categorized Bank Select Dropdown */}
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-maroon">
                        <Landmark size={15} />
                      </div>
                      <select
                        required
                        value={formData.bankName}
                        onChange={(e) => {
                          updateField('bankName', e.target.value);
                          setIsBankDropdownOpen(false);
                        }}
                        className="w-full pl-9 pr-8 p-2.5 border rounded-xl focus:outline-none focus:border-maroon bg-white font-medium text-xs text-gray-800"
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

                    {/* Quick Search Filter & Popular Banks */}
                    <div className="pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-gray-500">
                        <span>Or select popular bank:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {POPULAR_BANKS.slice(0, 6).map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => {
                              updateField('bankName', b);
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
                  </div>

                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Account Number *</label>
                    <input
                      type="text"
                      required
                      value={formData.accountNumber}
                      onChange={(e) => updateField('accountNumber', e.target.value.replace(/\D/g, ''))}
                      placeholder="1234567890"
                      className="w-full p-2.5 border rounded-xl font-mono focus:outline-none focus:border-maroon"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-gray-700 font-semibold">Confirm Account Number *</label>
                      {formData.confirmAccountNumber && (
                        formData.accountNumber === formData.confirmAccountNumber ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            ✓ Numbers Match
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                            ✗ Mismatch
                          </span>
                        )
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      value={formData.confirmAccountNumber}
                      onChange={(e) => updateField('confirmAccountNumber', e.target.value.replace(/\D/g, ''))}
                      onPaste={(e) => {
                        e.preventDefault();
                        setError('For security, please manually type your account number to confirm.');
                      }}
                      placeholder="Re-enter bank account number"
                      className={`w-full p-2.5 border rounded-xl font-mono focus:outline-none ${
                        formData.confirmAccountNumber
                          ? formData.accountNumber === formData.confirmAccountNumber
                            ? 'border-emerald-500 bg-emerald-50/20 focus:border-emerald-600'
                            : 'border-red-400 bg-red-50/20 focus:border-red-500'
                          : 'focus:border-maroon'
                      }`}
                    />
                    {formData.confirmAccountNumber && formData.accountNumber !== formData.confirmAccountNumber && (
                      <p className="text-[10px] text-red-600 mt-1 font-medium">
                        Account numbers do not match. Please re-check carefully.
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-gray-700 font-semibold">IFSC Code *</label>
                      <span className="text-[10px] text-gray-400">11 characters (e.g. SBIN0001234)</span>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        maxLength={11}
                        required
                        value={formData.ifsc}
                        onChange={(e) => handleIfscChange(e.target.value)}
                        placeholder="E.G. SBIN0001234"
                        className="w-full p-2.5 border rounded-xl font-mono uppercase focus:outline-none focus:border-maroon"
                      />
                      {ifscLoading && (
                        <div className="absolute right-3 top-3 flex items-center space-x-1.5 text-maroon text-[11px] font-semibold">
                          <Loader2 size={13} className="animate-spin" />
                          <span>Verifying branch...</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* IFSC Verification Loading State */}
                  {ifscLoading && (
                    <div className="sm:col-span-2 p-3 bg-blue-50/60 border border-blue-200 rounded-xl flex items-center space-x-2 text-xs text-blue-800">
                      <Loader2 size={15} className="animate-spin text-[#1d4ed8] shrink-0" />
                      <span>Locating bank branch and verifying IFSC with Reserve Bank of India...</span>
                    </div>
                  )}

                  {/* IFSC Verification Error Alert */}
                  {ifscError && (
                    <div className="sm:col-span-2 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-xs text-red-700 animate-shake">
                      <AlertCircle size={15} className="text-red-600 shrink-0 mt-0.5" />
                      <span>{ifscError}</span>
                    </div>
                  )}

                  {/* IFSC VERIFIED BRANCH LOCATION CARD */}
                  {ifscDetails && !ifscLoading && (
                    <div className="sm:col-span-2 p-4 bg-emerald-50/90 border border-emerald-300 rounded-2xl space-y-2.5 text-xs shadow-xs animate-in fade-in duration-200">
                      {/* Notice if typo corrected or prefix resolved */}
                      {ifscDetails.isTypoCorrected && (
                        <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-center justify-between">
                          <div>
                            <span className="font-bold">Branch Found:</span> For entered code <strong>{ifscDetails.originalInput}</strong>, the official registered code is <strong>{ifscDetails.suggestedCode}</strong>.
                          </div>
                          <button
                            type="button"
                            onClick={() => updateField('ifsc', ifscDetails.suggestedCode)}
                            className="px-2.5 py-1 bg-amber-700 text-white font-bold rounded-lg text-[10px] hover:bg-amber-800 transition shrink-0 ml-2 shadow-xs"
                          >
                            Apply {ifscDetails.suggestedCode}
                          </button>
                        </div>
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start space-x-2">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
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
                        <span className="text-[10px] text-emerald-800 font-semibold mr-1">Settlement Rails:</span>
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

                  <div className="sm:col-span-2">
                    <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-200/80 text-[11px] text-blue-900 flex items-center space-x-2">
                      <span className="text-base">🔒</span>
                      <span>Bank details are encrypted and used solely for automatic weekly order earnings settlement.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 6: BUSINESS CAPACITY & SLOTS */}
            {currentStep === 6 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-[#8F2638] font-display border-b pb-2">Step 6: Cooking Capacity & Serviceable Areas</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Maximum Daily Meals Capacity</label>
                    <input
                      type="number"
                      value={formData.dailyCapacity}
                      onChange={(e) => updateField('dailyCapacity', e.target.value)}
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Max Orders Cooked Per Hour</label>
                    <input
                      type="number"
                      value={formData.maxOrdersPerHour}
                      onChange={(e) => updateField('maxOrdersPerHour', e.target.value)}
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Average Prep Time (Minutes)</label>
                    <input
                      type="number"
                      value={formData.defaultPrepTimeMinutes}
                      onChange={(e) => updateField('defaultPrepTimeMinutes', e.target.value)}
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Serviceable Cities (Comma separated)</label>
                    <input
                      type="text"
                      value={formData.serviceCities}
                      onChange={(e) => updateField('serviceCities', e.target.value)}
                      placeholder="Indore, Bhopal, Ujjain"
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Serviceable PIN Codes (Comma separated)</label>
                    <input
                      type="text"
                      value={formData.servicePincodes}
                      onChange={(e) => updateField('servicePincodes', e.target.value)}
                      placeholder="452001, 452010"
                      className="w-full p-2.5 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Kitchen Open Time</label>
                    <input
                      type="time"
                      value={formData.openTime}
                      onChange={(e) => updateField('openTime', e.target.value)}
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Kitchen Close Time</label>
                    <input
                      type="time"
                      value={formData.closeTime}
                      onChange={(e) => updateField('closeTime', e.target.value)}
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="pt-4 border-t flex justify-between items-center">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(prev => prev - 1)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition flex items-center space-x-1"
                >
                  <ArrowLeft size={14} />
                  <span>Previous Step</span>
                </button>
              ) : (
                <Link to="/vendor/login" className="text-gray-500 hover:text-maroon underline">
                  Back to Login
                </Link>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold transition shadow disabled:opacity-50 flex items-center space-x-1.5"
              >
                <span>{currentStep === 6 ? (submitting ? 'Submitting Dossier...' : 'Submit Application') : 'Continue →'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Document Full Preview Modal */}
      {previewDocModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 bg-maroon text-white flex items-center justify-between">
              <h3 className="font-bold text-sm font-display flex items-center space-x-2">
                <FileCheck size={18} />
                <span>Document Preview: {previewDocModal.title}</span>
              </h3>
              <button
                type="button"
                onClick={() => setPreviewDocModal(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-gray-50">
              {previewDocModal.url.endsWith('.pdf') ? (
                <div className="text-center p-8 space-y-3">
                  <FileText size={48} className="mx-auto text-maroon" />
                  <p className="font-bold text-sm text-gray-800">PDF Document Attached</p>
                  <a
                    href={previewDocModal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 px-4 py-2 bg-maroon text-white text-xs font-bold rounded-xl shadow"
                  >
                    <span>Open in New Tab</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              ) : (
                <img
                  src={previewDocModal.url}
                  alt={previewDocModal.title}
                  className="max-h-[70vh] w-auto max-w-full rounded-xl object-contain shadow-md"
                />
              )}
            </div>
            <div className="p-3 bg-white border-t flex justify-end space-x-2 text-xs">
              <a
                href={previewDocModal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 inline-flex items-center space-x-1"
              >
                <span>Open Full Size</span>
                <ExternalLink size={12} />
              </a>
              <button
                type="button"
                onClick={() => setPreviewDocModal(null)}
                className="px-4 py-1.5 bg-maroon text-white font-bold rounded-lg hover:bg-maroon-dark"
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

