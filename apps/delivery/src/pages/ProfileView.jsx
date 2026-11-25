import React, { useState, useEffect } from 'react';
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
  Globe
} from 'lucide-react';

export default function ProfileView() {
  const navigate = useNavigate();
  const [partner, setPartner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/delivery/profile')
      .then((res) => {
        if (res.success) setPartner(res.data);
      })
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('pjm_delivery_token');
    localStorage.removeItem('pjm_delivery_user');
    navigate('/delivery/login');
  };

  if (loading || !partner) {
    return (
      <DeliveryLayout>
        <div className="py-20 text-center text-xs text-gray-400">Loading partner profile...</div>
      </DeliveryLayout>
    );
  }

  const isApproved = partner.status === 'APPROVED';

  return (
    <DeliveryLayout partnerInfo={partner}>
      <div className="space-y-5 md:space-y-6">
        <div>
          <h1 className="text-lg md:text-xl font-extrabold text-gray-900 font-display">
            Delivery Partner Profile
          </h1>
          <p className="text-xs text-gray-500">Fleet credentials, vehicle RC, bank payout account & platform coverage</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {/* LEFT COLUMN: Profile Header & Station Coverage */}
          <div className="space-y-5">
            {/* Profile Header Card */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-maroon/10 text-maroon flex items-center justify-center mx-auto font-bold text-2xl font-display border-2 border-saffron shadow-xs">
                {partner.fullName?.charAt(0) || 'D'}
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-gray-900">{partner.fullName}</h2>
                <p className="text-xs text-gray-500 font-mono mt-0.5">+91 {partner.user?.phone || 'Fleet Partner'}</p>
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

          {/* RIGHT COLUMN: Vehicle & Bank Details */}
          <div className="space-y-5">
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

