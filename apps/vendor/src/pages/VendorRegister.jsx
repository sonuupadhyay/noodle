import React, { useState, useEffect } from 'react';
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
  Check
} from 'lucide-react';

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
    contaminationPrevention: 'Completely segregated cooking vessels and serving containers reserved exclusively for Ahimsa train meals.',
    signedDeclaration: false,

    // Step 4: Legal Documents
    fssaiNumber: '',
    fssaiExpiry: '',
    panNumber: '',
    gstNumber: '',
    aadhaarNumber: '',

    // Step 5: Bank Details
    accountHolder: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',

    // Step 6: Business Capacity
    dailyCapacity: 100,
    maxOrdersPerHour: 20,
    defaultPrepTimeMinutes: 25,
    minOrderValueRupees: 150,
    deliveryStations: 'BPL, ET',
    openTime: '06:00',
    closeTime: '23:00',
    breakfastAvailable: true,
    lunchAvailable: true,
    dinnerAvailable: true,
    weeklyOff: 'None (Open 7 Days)'
  });

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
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
        setError('FSSAI License or Registration number is required for railway passenger food delivery.');
        return;
      }
    } else if (currentStep === 5) {
      if (!formData.accountNumber || !formData.ifsc) {
        setError('Please provide Bank Account Number and IFSC Code for order settlements.');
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
      panNumber: formData.panNumber,
      gstNumber: formData.gstNumber,
      bankDetails: {
        accountHolder: formData.accountHolder || formData.ownerName,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifsc
      },
      deliveryStations: formData.deliveryStations.split(',').map(s => s.trim().toUpperCase()).filter(Boolean),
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
      const res = await api.post('/vendor/register', payload);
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
            alt="Jain Rail Bhojan Logo" 
            className="h-16 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-md border border-saffron/40" 
          />
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-maroon">
            Jain Kitchen Partner Registration
          </h1>
          <p className="text-xs text-gray-600 max-w-lg mx-auto">
            Deliver pure Jain Satvik food to train passengers across Indian Railway stations. Fast onboarding, dedicated coach dispatch & guaranteed settlements.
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
              Our regional railway station auditor will visit your kitchen for the Ahimsa hygiene check within 24 to 48 hours.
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
                    <label className="block text-gray-700 font-semibold mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="e.g. Bhopal"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-gray-700 font-semibold mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={formData.street}
                      onChange={(e) => updateField('street', e.target.value)}
                      placeholder="Near Railway Station Platform 1, Station Road"
                      className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">State</label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      placeholder="Madhya Pradesh"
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
                    By submitting this registration, you affirm under legal and spiritual obligation that all meals cooked for train passengers will comply with the following vows:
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

            {/* STEP 4: LEGAL DOCUMENTS */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-maroon font-display border-b pb-2">Step 4: FSSAI License & Government Registrations</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">FSSAI Registration / License Number *</label>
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
                      placeholder="As per bank passbook"
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.bankName}
                      onChange={(e) => updateField('bankName', e.target.value)}
                      placeholder="e.g. State Bank of India, HDFC"
                      className="w-full p-2.5 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">Account Number *</label>
                    <input
                      type="text"
                      required
                      value={formData.accountNumber}
                      onChange={(e) => updateField('accountNumber', e.target.value)}
                      placeholder="Bank account number"
                      className="w-full p-2.5 border rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">IFSC Code *</label>
                    <input
                      type="text"
                      required
                      value={formData.ifsc}
                      onChange={(e) => updateField('ifsc', e.target.value.toUpperCase())}
                      placeholder="e.g. SBIN0001234"
                      className="w-full p-2.5 border rounded-xl font-mono uppercase"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 6: BUSINESS CAPACITY & SLOTS */}
            {currentStep === 6 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-maroon font-display border-b pb-2">Step 6: Cooking Capacity & Railway Station Coverage</h3>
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
                    <label className="block text-gray-700 font-semibold mb-1">Delivery Stations (Comma separated)</label>
                    <input
                      type="text"
                      value={formData.deliveryStations}
                      onChange={(e) => updateField('deliveryStations', e.target.value.toUpperCase())}
                      placeholder="BPL, ET, NGP"
                      className="w-full p-2.5 border rounded-xl uppercase font-mono"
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
    </div>
  );
}

