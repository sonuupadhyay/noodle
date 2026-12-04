import React, { useState } from 'react';
import api from '../services/api';
import { ChefHat, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BecomeVendorPage() {
  const [formData, setFormData] = useState({
    name: '',
    kitchenName: '',
    phone: '',
    email: '',
    city: '',
    locality: '',
    pincode: '',
    fssaiLicense: '',
    declaration: false
  });
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.declaration) {
      setErrorMessage('Please accept the Partner Hygiene & Food Safety Declaration.');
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
        locality: formData.locality,
        pincode: formData.pincode,
        kitchenOrVehicleDetails: `${formData.kitchenName} (FSSAI: ${formData.fssaiLicense || 'In-Process'})`
      });
      if (res.success) setSuccessResult(res.data);
    } catch (err) {
      setErrorMessage(err.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-[#FCE8E8] border border-[#F1D9DC] rounded-full text-xs font-mono font-bold text-[#8F2638] uppercase tracking-wider">
          <ChefHat size={14} className="text-[#C94C5A]" />
          <span>Restaurant & Kitchen Onboarding</span>
        </div>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-[#24151A]">
          Partner With Noodle Marketplace
        </h1>
        <p className="text-sm text-[#66565A] max-w-2xl mx-auto">
          Reach thousands of hungry customers near you and get delicious meals delivered hot to their doorstep.
        </p>
      </div>

      {successResult ? (
        <div className="bg-white p-10 rounded-3xl border border-[#F1D9DC] text-center space-y-4">
          <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
          <h2 className="font-bold text-2xl text-[#24151A]">Application Received!</h2>
          <p className="text-xs text-[#66565A]">
            Reference ID: <strong className="font-mono text-[#8F2638]">{successResult.inquiryId}</strong>. Our partner verification team will contact you within 24 hours.
          </p>
          <a
            href="https://jaintrainfood-x12g.vercel.app/vendor/register"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C94C5A] text-white font-bold text-xs"
          >
            <span>Open Vendor Registration Portal</span>
            <ArrowRight size={14} />
          </a>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-[#F1D9DC] shadow-sm space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-[#FCE8E8] text-[#8F2638] text-xs font-bold flex items-center gap-2">
              <AlertCircle size={15} /> {errorMessage}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required placeholder="Restaurant / Kitchen Name *" value={formData.kitchenName} onChange={(e) => setFormData({ ...formData, kitchenName: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="Owner Full Name *" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="10-Digit Mobile Number *" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input placeholder="Email Address" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="City *" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="Locality & PIN Code *" value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input placeholder="FSSAI License Number" value={formData.fssaiLicense} onChange={(e) => setFormData({ ...formData, fssaiLicense: e.target.value })} className="sm:col-span-2 px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#66565A] cursor-pointer pt-1">
            <input type="checkbox" checked={formData.declaration} onChange={(e) => setFormData({ ...formData, declaration: e.target.checked })} className="mt-0.5 rounded text-[#C94C5A]" />
            <span>
              <strong>Partner Hygiene &amp; Quality Declaration:</strong> Our kitchen maintains clean food-prep standards, fresh ingredients, and tamper-evident packaging for every order.
            </span>
          </label>

          <button type="submit" disabled={submitting} className="w-full py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm">
            {submitting ? 'Submitting Inquiry...' : 'Submit Food Partner Application'}
          </button>
        </form>
      )}
    </div>
  );
}
