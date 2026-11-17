import React, { useState } from 'react';
import api from '../services/api';
import { ChefHat, ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, Building } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BecomeVendorPage() {
  const [formData, setFormData] = useState({
    name: '',
    kitchenName: '',
    phone: '',
    email: '',
    city: '',
    stationCode: '',
    fssaiLicense: '',
    declaration: false
  });
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.declaration) {
      setErrorMessage('Please accept the Sacred Ahimsa Jain Food Declaration.');
      return;
    }
    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await api.post('/customer/partner-inquiry', {
        partnerType: 'VENDOR',
        name: formData.name,
        phone: formData.phone,
        city: formData.city,
        stationCode: formData.stationCode.toUpperCase(),
        kitchenOrVehicleDetails: `${formData.kitchenName} (FSSAI: ${formData.fssaiLicense || 'In-Process'})`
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
          <ChefHat size={14} />
          <span>Vendor Kitchen Network</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          Become a Jain Food Partner
        </h1>
        <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Serve devout passengers with pure Satvik bhojan on Indian Railways. Expand your kitchen revenue with guaranteed pre-paid bulk and individual train orders.
        </p>
      </div>

      {successResult ? (
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-green-200 shadow-xl text-center space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto text-2xl">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="text-xl font-bold font-display text-gray-900">Application Submitted!</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Thank you, <span className="font-bold text-gray-800">{successResult.name}</span>. Your inquiry reference number is:
          </p>
          <div className="p-3 bg-cream rounded-xl font-mono text-sm font-bold text-maroon border border-saffron/30">
            {successResult.inquiryId}
          </div>
          <p className="text-xs text-gray-500">
            Our station onboarding manager will contact you within 24 hours to schedule the physical kitchen audit and Ahimsa verification.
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
            <h2 className="text-base font-bold text-maroon font-display border-b pb-3">Kitchen Partnership Application</h2>

            {errorMessage && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Owner / Manager Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Suresh Kumar Jain"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Kitchen / Restaurant Name *</label>
                <input
                  type="text"
                  required
                  value={formData.kitchenName}
                  onChange={(e) => setFormData({ ...formData, kitchenName: e.target.value })}
                  placeholder="e.g. Shri Mahavir Pure Jain Bhojanalaya"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                    placeholder="10-digit mobile"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="kitchen@example.com"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Bhopal"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Nearest Railway Station Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={formData.stationCode}
                    onChange={(e) => setFormData({ ...formData, stationCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. BPL, NDLS, KOTA"
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon uppercase font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">FSSAI License Number (if available)</label>
                <input
                  type="text"
                  value={formData.fssaiLicense}
                  onChange={(e) => setFormData({ ...formData, fssaiLicense: e.target.value })}
                  placeholder="14-digit FSSAI number"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div className="p-3 bg-cream/70 rounded-xl border border-saffron/30 space-y-2">
                <label className="flex items-start space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.declaration}
                    onChange={(e) => setFormData({ ...formData, declaration: e.target.checked })}
                    className="mt-0.5 rounded text-maroon focus:ring-maroon"
                  />
                  <span className="text-[11px] text-gray-700 leading-snug">
                    <strong className="text-maroon">Sacred Ahimsa Declaration:</strong> I solemnly declare that all food supplied to Jain Rail Bhojan will strictly contain Zero Onion, Zero Garlic, and Zero Root Vegetables, prepared in separate dedicated cookware.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white font-bold text-xs rounded-xl shadow transition disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <span>{submitting ? 'Submitting Application...' : 'Submit Food Partner Application'}</span>
                <ArrowRight size={14} />
              </button>
            </form>
          </div>

          {/* Right Benefits & Requirements */}
          <div className="md:col-span-5 space-y-4 text-xs">
            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-maroon font-display">Why Partner With Us?</h3>
              <ul className="space-y-2 text-gray-600 leading-relaxed">
                <li className="flex items-start space-x-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />
                  <span><strong>Zero Upfront Listing Fee:</strong> Start receiving train orders without any upfront setup costs.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />
                  <span><strong>Synchronized Train ETA:</strong> Food is pre-ordered with 60-90 minutes notice based on live railway GPS delay.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />
                  <span><strong>Weekly Payouts:</strong> Automated direct bank account settlements via our finance ledger.</span>
                </li>
              </ul>
            </div>

            <div className="bg-cream/80 p-6 rounded-3xl border border-saffron/30 space-y-3">
              <h3 className="font-bold text-sm text-maroon font-display">Mandatory Prerequisites</h3>
              <ul className="space-y-1.5 text-gray-700 leading-relaxed text-[11px]">
                <li>• Pure Satvik, strictly non-commercial tamsik kitchen</li>
                <li>• Active FSSAI Registration or readiness to apply</li>
                <li>• Kitchen located within 25 minutes of the target railway station</li>
                <li>• Food-grade sealed, tamper-proof packaging material</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

