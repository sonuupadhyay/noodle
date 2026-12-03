import React, { useState } from 'react';
import api from '../services/api';
import { Bike, CheckCircle2, AlertCircle } from 'lucide-react';

export default function BecomeDeliveryPartnerPage() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    city: '',
    pincode: '',
    vehicleType: 'Two Wheeler'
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
        pincode: formData.pincode,
        kitchenOrVehicleDetails: formData.vehicleType
      });
      if (res.success) setSuccessResult(res.data);
    } catch (err) {
      setErrorMessage(err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FCE8E8] text-[#8F2638] text-xs font-bold uppercase">
          <Bike size={14} className="text-[#C94C5A]" /> Fleet Delivery Onboarding
        </span>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-[#24151A]">
          Become a Noodle Delivery Partner
        </h1>
        <p className="text-sm text-[#66565A]">
          Deliver fresh, sealed Pure Jain meals from neighborhood restaurants to homes in your city.
        </p>
      </div>

      {successResult ? (
        <div className="bg-white p-10 rounded-3xl border border-[#F1D9DC] text-center space-y-3">
          <CheckCircle2 size={42} className="mx-auto text-emerald-600" />
          <h2 className="font-bold text-xl text-[#24151A]">Application Submitted!</h2>
          <p className="text-xs text-[#66565A]">Inquiry ID: <strong className="font-mono text-[#8F2638]">{successResult.inquiryId}</strong>. Our fleet coordinator will reach out shortly.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-[#F1D9DC] shadow-sm space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-[#FCE8E8] text-[#8F2638] text-xs font-bold flex items-center gap-2">
              <AlertCircle size={15} /> {errorMessage}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required placeholder="Full Name *" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="10-Digit Mobile Number *" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="City *" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <input required placeholder="Preferred PIN Code *" value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value })} className="px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs" />
            <select value={formData.vehicleType} onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })} className="sm:col-span-2 px-4 py-3 rounded-xl border border-[#EBD0D4] text-xs">
              <option value="Two Wheeler">Two Wheeler (Motorcycle / Scooter)</option>
              <option value="Electric Two Wheeler">Electric Scooter (EV)</option>
              <option value="Bicycle">Bicycle</option>
            </select>
          </div>
          <button type="submit" disabled={submitting} className="w-full py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm">
            {submitting ? 'Submitting...' : 'Apply as Delivery Partner'}
          </button>
        </form>
      )}
    </div>
  );
}
