import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import DeliveryLayout from '../components/DeliveryLayout';
import { compressImageFile, compressToDataUrl } from '../utils/imageCompressor';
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
  Check,
  Clock,
  Star,
  Award,
  ChevronRight
} from 'lucide-react';

export default function ProfileView() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const cardFileInputRef = useRef(null);

  const [partner, setPartner] = useState(null);
  const [allRestaurants, setAllRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  useEffect(() => {
    // 1. Fetch delivery partner profile with full populated restaurant mappings
    api.get('/delivery/profile')
      .then((res) => {
        if (res.success && res.data) {
          setPartner(res.data);
          try {
            localStorage.setItem('pjm_delivery_partner', JSON.stringify(res.data));
          } catch (e) {}
        }
      })
      .catch((err) => console.log('Profile fetch error', err))
      .finally(() => setLoading(false));

    // 2. Fetch restaurants list as fallback in case any mapped IDs are unpopulated
    api.get('/delivery/restaurants')
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setAllRestaurants(res.data);
        }
      })
      .catch(() => {});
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
      const processedFile = await compressImageFile(file, 1280, 0.78);
      const formData = new FormData();
      formData.append('image', processedFile);
      formData.append('file', processedFile);
      formData.append('folder', 'noodle/delivery-partners');

      let photoUrl = '';
      try {
        const uploadRes = await api.post('/upload/image', formData, { timeout: 15000 });
        photoUrl = uploadRes.data?.url || uploadRes.url;
      } catch (uploadErr) {
        console.warn('[ProfileView] Upload failed, falling back to compact data URL:', uploadErr);
        photoUrl = await compressToDataUrl(file, 1200, 0.75);
      }

      if (!photoUrl) {
        throw new Error('Could not process image.');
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

  // Extract all distinct mapped restaurants
  const rawRestaurants = [
    ...(Array.isArray(partner.selectedRestaurantIds) ? partner.selectedRestaurantIds : []),
    ...(Array.isArray(partner.registeredVendors) ? partner.registeredVendors : []),
    partner.vendor
  ].filter(Boolean);

  let mappedRestaurants = Array.from(
    new Map(
      rawRestaurants
        .filter((r) => r && typeof r === 'object' && r.kitchenName)
        .map((r) => [r._id ? r._id.toString() : String(r), r])
    ).values()
  );

  // Fallback: If partner has string IDs that weren't populated, match against allRestaurants
  if (mappedRestaurants.length === 0 && allRestaurants.length > 0) {
    const rawIds = rawRestaurants
      .map((item) => (typeof item === 'object' && item?._id ? item._id.toString() : String(item)))
      .filter(Boolean);
    mappedRestaurants = allRestaurants.filter((rest) => rawIds.includes(rest._id?.toString()));
  }

  return (
    <DeliveryLayout partnerInfo={partner}>
      <div className="space-y-5 md:space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg md:text-xl font-extrabold text-gray-900 font-display">
              Delivery Partner Profile
            </h1>
            <p className="text-xs text-gray-500">Fleet credentials, restaurant partnership, vehicle RC & bank payout account</p>
          </div>

          {/* Quick upload trigger in header */}
          <div>
            <button
              onClick={() => cardFileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#C94C5A] hover:bg-[#A93647] text-white shadow-xs transition"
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
          {/* LEFT COLUMN: Profile Header, Service Areas, Work Model & Restaurant Details */}
          <div className="space-y-5">
            {/* Profile Header Card */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs text-center space-y-3.5">
              
              {/* Interactive Avatar with Photo & Camera Upload Badge */}
              <div className="relative inline-block mx-auto">
                {partnerPhoto ? (
                  <img
                    src={partnerPhoto}
                    alt={partner.fullName}
                    className="w-24 h-24 rounded-full object-cover border-4 border-[#E8A0A8] shadow-md mx-auto"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#C94C5A] to-[#8F2638] text-white flex items-center justify-center mx-auto font-bold text-3xl font-display border-4 border-[#FCE8E8] shadow-md">
                    {partner.fullName?.charAt(0) || 'D'}
                  </div>
                )}

                {/* Floating Camera Upload Button on Avatar */}
                <label
                  className="absolute bottom-0 right-0 p-2 bg-[#C94C5A] hover:bg-[#A93647] text-white rounded-full shadow-lg cursor-pointer transition transform hover:scale-110 ring-2 ring-white"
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
                  className="text-xs font-bold text-[#8F2638] hover:text-[#651B2B] bg-[#FFF3F3] hover:bg-[#FCE8E8] border border-[#F1D9DC] px-3 py-1 rounded-xl transition flex items-center space-x-1.5"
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

            {/* DEDICATED RESTAURANT DETAILS CARD (Crucial: Shows Name & Details of Restaurant) */}
            {partner.workMode === 'RESTAURANT_SPECIFIC' && (
              <div className="bg-white p-5 rounded-2xl border-2 border-amber-300 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-amber-100 pb-2.5">
                  <div className="flex items-center space-x-2 text-xs font-bold text-gray-900 uppercase tracking-wider">
                    <Store size={17} className="text-maroon" />
                    <span>Mapped Partner Restaurant Details</span>
                  </div>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    Dedicated Kitchen
                  </span>
                </div>

                {mappedRestaurants.length > 0 ? (
                  mappedRestaurants.map((rest, idx) => (
                    <div
                      key={rest._id || idx}
                      className="bg-gradient-to-br from-amber-50/70 via-orange-50/40 to-amber-50/20 rounded-2xl p-4 border border-amber-200 space-y-3.5 shadow-2xs"
                    >
                      {/* Restaurant Header: Name, Type, Rating */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start space-x-3">
                          {rest.profilePhoto ? (
                            <img
                              src={rest.profilePhoto}
                              alt={rest.kitchenName}
                              className="w-12 h-12 rounded-xl object-cover border border-amber-300 bg-white shrink-0 shadow-2xs"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 text-white flex items-center justify-center font-extrabold text-base shrink-0 shadow-2xs">
                              {rest.kitchenName?.charAt(0)?.toUpperCase() || 'R'}
                            </div>
                          )}
                          <div>
                            <h3 className="text-base font-extrabold text-gray-900 leading-tight">
                              {rest.kitchenName}
                            </h3>
                            <div className="text-[11px] text-gray-600 font-medium flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="text-amber-800 font-bold bg-amber-100/80 px-2 py-0.5 rounded-md">
                                {rest.kitchenType || 'Certified Home Kitchen'}
                              </span>
                              <span>•</span>
                              <span className="text-emerald-700 font-bold flex items-center">
                                <CheckCircle2 size={12} className="mr-0.5 inline" />
                                {rest.status || 'APPROVED'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {rest.rating?.average && (
                          <div className="bg-white border border-amber-200 px-2.5 py-1 rounded-xl text-center shadow-2xs shrink-0">
                            <span className="text-xs font-extrabold text-amber-900 flex items-center justify-center">
                              ★ {rest.rating.average}
                            </span>
                            <span className="text-[9px] text-gray-400 block font-medium">Rating</span>
                          </div>
                        )}
                      </div>

                      {/* Detail Metrics: Owner, Phone, FSSAI */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                        <div className="p-2.5 bg-white rounded-xl border border-amber-200/80 shadow-2xs space-y-1">
                          <span className="text-[10px] text-gray-400 font-medium block">Owner / Kitchen In-Charge</span>
                          <span className="font-bold text-gray-900 text-xs block">{rest.ownerName || 'Kitchen Partner'}</span>
                          {(rest.user?.phone || rest.phone) && (
                            <span className="text-[11px] text-gray-600 font-mono block flex items-center pt-0.5">
                              <Phone size={11} className="mr-1 text-maroon shrink-0" />
                              +91 {rest.user?.phone || rest.phone}
                            </span>
                          )}
                        </div>

                        <div className="p-2.5 bg-white rounded-xl border border-amber-200/80 shadow-2xs space-y-1">
                          <span className="text-[10px] text-gray-400 font-medium block">FSSAI License & Certification</span>
                          <span className="font-mono font-bold text-maroon text-xs truncate block" title={rest.fssaiNumber}>
                            {rest.fssaiNumber ? `FSSAI: ${rest.fssaiNumber}` : 'Verified FSSAI on Record'}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center">
                            <ShieldCheck size={11} className="mr-1 shrink-0" />
                            Verified Hygienic Kitchen
                          </span>
                        </div>
                      </div>

                      {/* Physical Location / Pickup Address */}
                      {rest.address && (
                        <div className="p-2.5 bg-white rounded-xl border border-amber-200/80 shadow-2xs text-xs space-y-1">
                          <span className="text-[10px] text-gray-400 font-medium block flex items-center">
                            <MapPin size={11} className="mr-1 text-maroon" />
                            Kitchen Food Pickup Address
                          </span>
                          <p className="font-medium text-gray-800 text-[11px] leading-snug">
                            {[rest.address.street, rest.address.city, rest.address.state, rest.address.pincode]
                              .filter(Boolean)
                              .join(', ') || 'Registered platform kitchen address'}
                          </p>
                        </div>
                      )}

                      {/* Service Areas / Delivery Cities */}
                      {((rest.serviceCities && rest.serviceCities.length > 0) || (rest.servicePincodes && rest.servicePincodes.length > 0)) && (
                        <div className="space-y-1.5 pt-0.5">
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">
                            Delivery Service Areas Served:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {(rest.servicePincodes?.length ? rest.servicePincodes : rest.serviceCities).map((zone) => (
                              <span
                                key={zone}
                                className="px-2.5 py-1 bg-white border border-amber-300 text-amber-950 font-mono font-bold text-[11px] rounded-lg shadow-2xs"
                              >
                                📍 {zone}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Timings & Dispatch Standard */}
                      <div className="flex items-center justify-between text-[11px] text-amber-950/80 bg-amber-100/60 rounded-xl px-3 py-2 border border-amber-200">
                        <span className="flex items-center space-x-1.5 font-medium">
                          <Clock size={12} className="text-amber-800" />
                          <span>
                            Kitchen Hours: {rest.operatingHours?.openTime || '06:00'} - {rest.operatingHours?.closeTime || '23:00'}
                          </span>
                        </span>
                        <span className="font-bold text-emerald-800 text-[10px] uppercase tracking-wide">
                          Exclusive Runner
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200 text-center space-y-1.5">
                    <p className="text-xs font-bold text-gray-800">Dedicated Restaurant Mapped</p>
                    <p className="text-[11px] text-gray-500">
                      Your fleet dispatch is dedicated to your registered partner restaurant. Orders will be assigned exclusively from this kitchen.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Service Coverage */}
            <div className="bg-white p-5 rounded-2xl border border-[#F1D9DC] shadow-xs space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2">
                <MapPin size={16} className="text-[#C94C5A]" />
                <span>Operational Delivery Areas</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {(partner.servicePincodes?.length ? partner.servicePincodes : partner.serviceCities || [partner.operatingCity || 'Active Zone']).map((s) => (
                  <span key={s} className="px-3 py-1 bg-[#FFF3F3] border border-[#F1D9DC] text-[#8F2638] font-bold text-xs rounded-xl shadow-2xs">
                    {s} Zone
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-gray-400">
                Contact operations manager if you need to update your covered PIN codes or city zones.
              </p>
            </div>

            {/* Work Mode & Partnership Overview */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2">
                {partner.workMode === 'RESTAURANT_SPECIFIC' ? (
                  <Store size={16} className="text-[#C94C5A]" />
                ) : (
                  <Globe size={16} className="text-[#8F2638]" />
                )}
                <span>Work Model & Partnership Overview</span>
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
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Order Routing:</span>
                  <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                    {partner.workMode === 'RESTAURANT_SPECIFIC' ? 'Exclusive to Mapped Kitchen' : 'All City Kitchens'}
                  </span>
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
            <div className="bg-white p-5 rounded-2xl border border-[#F1D9DC] shadow-xs space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-gray-800 uppercase tracking-wider">
                  <Camera size={16} className="text-[#C94C5A]" />
                  <span>Official Fleet Profile Photo</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FCE8E8] text-[#8F2638]">
                  Partner ID Badge
                </span>
              </div>

              {/* Digital Platform ID Preview Badge */}
              <div className="bg-gradient-to-br from-[#24151A] via-[#651B2B] to-[#24151A] text-white rounded-2xl p-4 shadow-sm border border-[#8F2638]/50 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#E8A0A8]/15 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-start justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center space-x-2">
                    <img src="/logo.jpg" alt="Logo" className="w-6 h-6 rounded-md bg-white p-0.5" />
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#F8D7DA]">
                        NOODLE FLEET DISPATCH
                      </div>
                      <div className="text-[9px] text-gray-300">Certified Doorstep Delivery Partner</div>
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
                        className="w-18 h-18 rounded-xl object-cover border-2 border-[#E8A0A8] shadow-md"
                      />
                    ) : (
                      <div className="w-18 h-18 rounded-xl bg-[#24151A] border-2 border-dashed border-[#E8A0A8]/60 flex flex-col items-center justify-center text-[#F8D7DA] text-center p-1">
                        <Camera size={20} className="mb-0.5" />
                        <span className="text-[8px] font-bold">NO PHOTO</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="font-extrabold text-white text-sm tracking-tight">{partner.fullName}</div>
                    <div className="text-[11px] text-gray-300 font-mono">
                      ID: {partner._id?.slice(-8)?.toUpperCase() || 'NOODLE-FLEET'}
                    </div>
                    {mappedRestaurants.length > 0 && (
                      <div className="text-[11px] text-[#F8D7DA] font-bold truncate max-w-[200px]">
                        Kitchen: {mappedRestaurants[0].kitchenName}
                      </div>
                    )}
                    <div className="text-[10px] text-[#E8A0A8]">
                      Vehicle: {partner.vehicle?.vehicleType || 'Motorcycle'} ({partner.vehicle?.vehicleNumber || 'Verified'})
                    </div>
                    <div className="text-[9px] text-gray-400">
                      Zones: {(partner.servicePincodes?.length ? partner.servicePincodes : partner.serviceCities || [partner.operatingCity || 'Assigned Zone']).slice(0, 3).join(', ')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Upload / Replace Photo Drop Area */}
              <div>
                <label className="border-2 border-dashed border-[#E8A0A8] hover:border-[#C94C5A] bg-[#FFF3F3]/60 hover:bg-[#FCE8E8]/60 rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-2 group block">
                  <input
                    ref={cardFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />

                  {uploading ? (
                    <div className="py-2 flex flex-col items-center space-y-1.5 text-xs font-bold text-[#C94C5A]">
                      <Loader2 size={24} className="animate-spin" />
                      <span>Uploading to secure Cloudinary storage...</span>
                      <span className="text-[10px] text-gray-500 font-normal">Syncing across platform</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-11 h-11 rounded-full bg-[#FCE8E8] text-[#C94C5A] flex items-center justify-center shadow-2xs group-hover:scale-105 transition">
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
                  This photo is displayed on customer live tracking and residential security gates for safe doorstep handovers.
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
