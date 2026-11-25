import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  User,
  Bike,
  ShieldCheck,
  CreditCard,
  MapPin,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Phone,
  Mail,
  Building,
  FileText,
  Store,
  Globe,
  Camera,
  UploadCloud,
  Loader2,
  Sparkles,
  RefreshCw,
  Check
} from 'lucide-react';

export default function ProfileView() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const cardFileInputRef = useRef(null);

  const [partner, setPartner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  useEffect(() => {
    api.get('/delivery/profile')
      .then((res) => {
        if (res.success && res.data) {
          setPartner(res.data);
          try {
            localStorage.setItem('pjm_delivery_partner', JSON.stringify(res.data));
          } catch (e) {}
        }
      })
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('pjm_delivery_token');
    localStorage.removeItem('pjm_delivery_user');
    localStorage.removeItem('pjm_delivery_partner');
    navigate('/delivery/login');
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image size exceeds 10MB limit. Please upload a smaller image.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('folder', 'pavitra-jain-meals/delivery-partners');

      const uploadRes = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const photoUrl = uploadRes.data?.url || uploadRes.url;
      if (!photoUrl) {
        throw new Error('Image server did not return a valid URL.');
      }

      // Update partner profile with photo URL
      const updateRes = await api.put('/delivery/profile', {
        profilePhotoUrl: photoUrl
      });

      if (updateRes.success && updateRes.data) {
        setPartner(updateRes.data);
        try {
          localStorage.setItem('pjm_delivery_partner', JSON.stringify(updateRes.data));
        } catch (e) {}
        setUploadSuccess('Profile photo uploaded and synced successfully!');
        setTimeout(() => setUploadSuccess(''), 4500);
      }
    } catch (err) {
      console.error('Profile photo upload error:', err);
      setUploadError(err.message || 'Failed to upload photo. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cardFileInputRef.current) cardFileInputRef.current.value = '';
    }
  };

  if (loading || !partner) {
    return (
      <DeliveryLayout>
        <div className="py-20 text-center text-xs text-gray-400">Loading partner profile...</div>
      </DeliveryLayout>
    );
  }

  const isApproved = partner.status === 'APPROVED';
  const partnerPhoto = partner.profilePhotoUrl || partner.documents?.profilePhotoUrl || partner.user?.profilePhoto || null;

  return (
    <DeliveryLayout partnerInfo={partner}>
      <div className="space-y-5 md:space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg md:text-xl font-extrabold text-gray-900 font-display">
              Delivery Partner Profile
            </h1>
            <p className="text-xs text-gray-500">Fleet credentials, vehicle RC, bank payout account & platform coverage</p>
          </div>

          {/* Quick upload trigger in header */}
          <div>
            <button
              onClick={() => cardFileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#0284C7] hover:bg-sky-600 text-white shadow-xs transition"
            >
              {uploading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Camera size={14} />
                  <span>{partnerPhoto ? 'Update Photo' : 'Upload Profile Photo'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Success or Error Banners */}
        {uploadSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center space-x-2 shadow-2xs">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}
        {uploadError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center space-x-2 shadow-2xs">
            <AlertTriangle size={16} className="text-red-500 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {/* LEFT COLUMN: Profile Header & Station Coverage */}
          <div className="space-y-5">
            {/* Profile Header Card */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs text-center space-y-3.5">
              
              {/* Interactive Avatar with Photo & Camera Upload Badge */}
              <div className="relative inline-block mx-auto">
                {partnerPhoto ? (
                  <img
                    src={partnerPhoto}
                    alt={partner.fullName}
                    className="w-24 h-24 rounded-full object-cover border-4 border-sky-400 shadow-md mx-auto"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center mx-auto font-bold text-3xl font-display border-4 border-sky-200 shadow-md">
                    {partner.fullName?.charAt(0) || 'D'}
                  </div>
                )}

                {/* Floating Camera Upload Button on Avatar */}
                <label
                  className="absolute bottom-0 right-0 p-2 bg-[#0284C7] hover:bg-sky-600 text-white rounded-full shadow-lg cursor-pointer transition transform hover:scale-110 ring-2 ring-white"
                  title="Upload / Change Photo"
                >
                  <Camera size={14} />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />
                </label>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-gray-900">{partner.fullName}</h2>
                <p className="text-xs text-gray-500 font-mono mt-0.5">+91 {partner.user?.phone || 'Fleet Partner'}</p>
              </div>

              {/* Upload Action / Status Button */}
              <div className="flex items-center justify-center space-x-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="text-xs font-bold text-[#0284C7] hover:text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1 rounded-xl transition flex items-center space-x-1.5"
                >
                  <Camera size={13} />
                  <span>{partnerPhoto ? 'Change Photo' : 'Add Photo'}</span>
                </button>
              </div>

              <div className="pt-1">
                <span
                  className={`inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full text-xs font-bold ${
                    isApproved
                      ? 'bg-green-100 text-green-800 border border-green-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  {isApproved ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                  <span>Fleet Status: {partner.status.replace(/_/g, ' ')}</span>
                </span>
              </div>
            </div>

            {/* Station Coverage */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2">
                <MapPin size={16} className="text-railBlue" />
                <span>Operational Railway Stations</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {partner.preferredStations?.map((s) => (
                  <span key={s} className="px-3 py-1 bg-blue-50 border border-blue-200 text-railBlue font-bold text-xs rounded-xl shadow-2xs">
                    {s} Platform Hub
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-gray-400">
                Contact operations manager if you need to update your covered station zones.
              </p>
            </div>

            {/* Work Mode & Partnership */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2">
                {partner.workMode === 'RESTAURANT_SPECIFIC' ? (
                  <Store size={16} className="text-maroon" />
                ) : (
                  <Globe size={16} className="text-railBlue" />
                )}
                <span>Work Model & Partnership</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Fleet Type:</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    partner.workMode === 'RESTAURANT_SPECIFIC'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-blue-100 text-blue-900 border border-blue-300'
                  }`}>
                    {partner.workMode === 'RESTAURANT_SPECIFIC' ? 'Restaurant Dedicated' : 'City-Wide Independent'}
                  </span>
                </div>
                {partner.operatingCity && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Operating City:</span>
                    <span className="font-bold text-gray-900">{partner.operatingCity}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Working Hours:</span>
                  <span className="font-bold text-gray-900">{partner.workingHoursType || partner.serviceDetails?.preferredShifts || 'Flexible'}</span>
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-2xl text-xs md:text-sm flex items-center justify-center space-x-2 transition border border-red-200"
            >
              <LogOut size={16} />
              <span>Sign Out of Delivery Fleet</span>
            </button>
          </div>

          {/* RIGHT COLUMN: Official Fleet Profile Photo & Transit Details */}
          <div className="space-y-5">
            {/* OFFICIAL FLEET PROFILE PHOTO & PLATFORM ID CARD (Prominently placed on the right-hand side of the screen) */}
            <div className="bg-white p-5 rounded-2xl border border-sky-200/90 shadow-xs space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider">
                  <Camera size={16} className="text-[#0284C7]" />
                  <span>Official Fleet Profile Photo</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-[#0284C7]">
                  Platform ID Badge
                </span>
              </div>

              {/* Digital Platform ID Preview Badge */}
              <div className="bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white rounded-2xl p-4 shadow-sm border border-slate-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-start justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center space-x-2">
                    <img src="/logo.jpg" alt="Logo" className="w-6 h-6 rounded-md bg-white p-0.5" />
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                        IRCTC RAILWAY DISPATCH
                      </div>
                      <div className="text-[9px] text-gray-300">Certified Platform Delivery Partner</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                    ACTIVE
                  </span>
                </div>

                <div className="flex items-center space-x-4 pt-3.5">
                  <div className="relative shrink-0">
                    {partnerPhoto ? (
                      <img
                        src={partnerPhoto}
                        alt="Partner Badge"
                        className="w-18 h-18 rounded-xl object-cover border-2 border-amber-400/80 shadow-md"
                      />
                    ) : (
                      <div className="w-18 h-18 rounded-xl bg-slate-800 border-2 border-dashed border-sky-400/60 flex flex-col items-center justify-center text-sky-300 text-center p-1">
                        <Camera size={20} className="mb-0.5" />
                        <span className="text-[8px] font-bold">NO PHOTO</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="font-extrabold text-white text-sm tracking-tight">{partner.fullName}</div>
                    <div className="text-[11px] text-gray-300 font-mono">
                      ID: {partner._id?.slice(-8)?.toUpperCase() || 'PJM-FLEET'}
                    </div>
                    <div className="text-[10px] text-sky-300">
                      Vehicle: {partner.vehicle?.vehicleType || 'Motorcycle'} ({partner.vehicle?.vehicleNumber || 'Verified'})
                    </div>
                    <div className="text-[9px] text-gray-400">
                      Hubs: {partner.preferredStations?.slice(0, 3)?.join(', ') || 'Assigned Stations'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Upload / Replace Photo Drop Area */}
              <div>
                <label className="border-2 border-dashed border-sky-300 hover:border-sky-500 bg-sky-50/40 hover:bg-sky-50/80 rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-2 group block">
                  <input
                    ref={cardFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />

                  {uploading ? (
                    <div className="py-2 flex flex-col items-center space-y-1.5 text-xs font-bold text-[#0284C7]">
                      <Loader2 size={24} className="animate-spin" />
                      <span>Uploading to secure Cloudinary storage...</span>
                      <span className="text-[10px] text-gray-500 font-normal">Syncing across platform</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-11 h-11 rounded-full bg-sky-100 text-[#0284C7] flex items-center justify-center shadow-2xs group-hover:scale-105 transition">
                        <UploadCloud size={22} />
                      </div>
                      <div className="text-xs font-bold text-gray-800">
                        {partnerPhoto ? 'Click to Change Profile Photo' : 'Click to Upload Profile Photo'}
                      </div>
                      <p className="text-[10px] text-gray-500 max-w-xs">
                        Upload a clear front-facing portrait. PNG, JPG or WebP up to 10MB.
                      </p>
                    </>
                  )}
                </label>
              </div>

              {/* Official Guidelines Callout */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-2.5 text-[11px] text-amber-900 flex items-start space-x-2">
                <ShieldCheck size={16} className="text-amber-700 shrink-0 mt-0.5" />
                <span className="leading-tight">
                  This photo is displayed on train passenger live tracking and platform security gates for contactless coach food handovers.
                </span>
              </div>
            </div>

            {/* Vehicle Information */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3.5">
              <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2.5">
                <Bike size={16} className="text-maroon" />
                <span>Vehicle & Transit Clearance</span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 block font-medium">Vehicle Type</span>
                  <span className="font-bold text-gray-900 text-sm">{partner.vehicle?.vehicleType || 'Motorcycle'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-medium">Registration (RC)</span>
                  <span className="font-mono font-bold text-gray-900 text-sm">{partner.vehicle?.vehicleNumber || 'N/A'}</span>
                </div>
                <div className="col-span-2 pt-1">
                  <span className="text-[10px] text-gray-400 block font-medium">Driving License Number</span>
                  <span className="font-mono font-bold text-gray-900 text-sm">{partner.vehicle?.drivingLicenseNumber || 'Verified on file'}</span>
                </div>
              </div>
            </div>

            {/* Bank Details */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3.5">
              <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2.5">
                <CreditCard size={16} className="text-emerald-700" />
                <span>Bank Payout Account</span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 block font-medium">Beneficiary Name</span>
                  <span className="font-bold text-gray-900 text-sm">{partner.bankDetails?.accountHolder || partner.fullName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-medium">Bank Name</span>
                  <span className="font-bold text-gray-900 text-sm">{partner.bankDetails?.bankName || 'Direct IMPS Bank'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-medium">Account Number</span>
                  <span className="font-mono font-bold text-gray-900 text-sm">
                    {partner.bankDetails?.accountNumber
                      ? `•••• •••• ${partner.bankDetails.accountNumber.slice(-4)}`
                      : 'On file'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-medium">IFSC Code</span>
                  <span className="font-mono font-bold text-maroon text-sm">{partner.bankDetails?.ifsc || 'SBIN0001234'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DeliveryLayout>
  );
}
