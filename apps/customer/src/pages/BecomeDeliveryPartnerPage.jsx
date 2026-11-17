import React, { useState } from 'react';
import api from '../services/api';
import { Bike, ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, Train } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BecomeDeliveryPartnerPage() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    city: '',
    stationCode: '',
    vehicleType: 'Two Wheeler',
    hasPlatformAccess: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await api.post('/customer/partner-inquiry', {
        partnerType: 'DELIVERY_PARTNER',
        name: formData.name,
        phone: formData.phone,
        city: formData.city,
        stationCode: formData.stationCode.toUpperCase(),
        kitchenOrVehicleDetails: `${formData.vehicleType} (Platform Access: ${formData.hasPlatformAccess ? 'Yes' : 'Assistance Needed'})`
      });

      if (res.success) {
        setSuccessResult(res.data);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider inline-flex items-center space-x-1">
          <Bike size={14} />
          <span>Platform Delivery Fleet</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          Become a Station Delivery Partner
        </h1>
        <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Join our trusted platform delivery team. Deliver fresh, sealed Jain food packages directly to passengers on railway coaches and earn high per-delivery commissions with daily payouts.
        </p>
      </div>

      {successResult ? (
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-green-200 shadow-xl text-center space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto text-2xl">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="text-xl font-bold font-display text-gray-900">Application Received!</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Thank you, <span className="font-bold text-gray-800">{successResult.name}</span>. Your application ID is:
          </p>
          <div className="p-3 bg-cream rounded-xl font-mono text-sm font-bold text-maroon border border-saffron/30">
            {successResult.inquiryId}
          </div>
          <p className="text-xs text-gray-500">
            Our station operations coordinator will call you to verify your platform access documentation and provide the delivery kit.
          </p>
          <div className="pt-2">
            <Link to="/" className="inline-block px-5 py-2.5 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition">
              Return to Homepage
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Form */}
          <div className="md:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-maroon font-display border-b pb-3">Delivery Partner Registration</h2>

            {errorMessage && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Your Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Ramesh Kumar Sharma"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Mobile Number (WhatsApp linked) *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">City / Town *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Kota, Bhopal, Vadodara"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Station Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={formData.stationCode}
                    onChange={(e) => setFormData({ ...formData, stationCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. KOTA, BPL, NDLS"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon uppercase font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Vehicle Type</label>
                <select
                  value={formData.vehicleType}
                  onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon bg-white"
                >
                  <option value="Two Wheeler">Motorcycle / Scooter</option>
                  <option value="Bicycle">Bicycle</option>
                  <option value="On Foot / Platform Runner">Platform Runner (Station Based)</option>
                </select>
              </div>

              <div className="p-3 bg-cream/70 rounded-xl border border-saffron/30 space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.hasPlatformAccess}
                    onChange={(e) => setFormData({ ...formData, hasPlatformAccess: e.target.checked })}
                    className="rounded text-maroon focus:ring-maroon"
                  />
                  <span className="text-[11px] text-gray-700 font-medium">
                    I have an active Railway Platform Ticket / Monthly Entry Pass, or need assistance acquiring one.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white font-bold text-xs rounded-xl shadow transition disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <span>{submitting ? 'Submitting Application...' : 'Register as Delivery Runner'}</span>
                <ArrowRight size={14} />
              </button>
            </form>
          </div>

          {/* Right Benefits & Flow */}
          <div className="md:col-span-5 space-y-4 text-xs">
            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-maroon font-display">Earnings & Benefits</h3>
              <ul className="space-y-2 text-gray-600 leading-relaxed">
                <li className="flex items-start space-x-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />
                  <span><strong>₹35 - ₹70 Per Meal Handover:</strong> Guaranteed high fee per train delivery with peak time incentives.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />
                  <span><strong>Accurate Train Tracking:</strong> Our app alerts you exactly when the train reaches outer signals.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />
                  <span><strong>Instant OTP Verification:</strong> Fast customer handoff via 4-digit passenger secure OTP.</span>
                </li>
              </ul>
            </div>

            <div className="bg-cream/80 p-6 rounded-3xl border border-saffron/30 space-y-3">
              <h3 className="font-bold text-sm text-maroon font-display">Required Documents</h3>
              <ul className="space-y-1.5 text-gray-700 leading-relaxed text-[11px]">
                <li>• Aadhaar Card or Driving License</li>
                <li>• Bank Account details or UPI ID for payouts</li>
                <li>• Smartphone with active internet connection</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

