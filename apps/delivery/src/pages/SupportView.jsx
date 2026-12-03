import React, { useState } from 'react';
import api from '../services/api';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  LifeBuoy,
  PhoneCall,
  AlertTriangle,
  Send,
  CheckCircle2,
  ShieldAlert,
  Loader2
} from 'lucide-react';

export default function SupportView() {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('DELIVERY_DELAY');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setLoading(true);
    try {
      const res = await api.post('/delivery/support/tickets', {
        subject,
        category,
        message
      });
      if (res.success) {
        setSuccess(true);
        setSubject('');
        setMessage('');
      }
    } catch (err) {
      alert(err.message || 'Failed to submit ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DeliveryLayout>
      <div className="space-y-5 md:space-y-6">
        <div>
          <h1 className="text-lg md:text-xl font-extrabold text-gray-900 font-display">
            Fleet Support & SOS Helpline
          </h1>
          <p className="text-xs text-gray-500">24x7 Operations dispatch, emergency contacts & exception reporting</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {/* LEFT COLUMN: Emergency Helplines & Dispatch Desk */}
          <div className="space-y-5">
            {/* Emergency Helpline Numbers */}
            <div className="bg-[#FFF3F3] border border-[#F1D9DC] rounded-2xl p-5 space-y-3.5 shadow-xs">
              <div className="flex items-center space-x-2 text-[#8F2638] font-bold text-xs uppercase tracking-wider">
                <ShieldAlert size={18} />
                <span>Emergency Helplines</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <a
                  href="tel:112"
                  className="p-3.5 bg-white rounded-xl border border-[#F1D9DC] flex items-center justify-between shadow-2xs hover:shadow-xs transition"
                >
                  <div>
                    <span className="font-bold text-gray-900 text-sm">National Emergency</span>
                    <p className="text-[11px] text-gray-400">Police, Fire &amp; Medical</p>
                  </div>
                  <span className="font-bold text-[#C94C5A] font-mono text-base">112</span>
                </a>

                <a
                  href="tel:108"
                  className="p-3.5 bg-white rounded-xl border border-[#F1D9DC] flex items-center justify-between shadow-2xs hover:shadow-xs transition"
                >
                  <div>
                    <span className="font-bold text-gray-900 text-sm">Road Ambulance</span>
                    <p className="text-[11px] text-gray-400">Medical Assistance</p>
                  </div>
                  <span className="font-bold text-[#C94C5A] font-mono text-base">108</span>
                </a>
              </div>
            </div>

            {/* Direct Super Admin Dispatch Desk */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center space-x-2 text-[#C94C5A] font-bold text-xs uppercase tracking-wider border-b border-gray-100 pb-2">
                <PhoneCall size={16} />
                <span>Central Operations Desk</span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                If a delivery address is unreachable, building access is restricted, or the customer phone is switched off, submit an incident ticket on the right. Operations will verify and update the order state.
              </p>
              <div className="p-3 bg-[#FCE8E8]/60 rounded-xl border border-[#F1D9DC] text-[#651B2B] text-xs flex items-center space-x-2 font-medium">
                <CheckCircle2 size={16} className="text-[#C94C5A] shrink-0" />
                <span>Dispatch Desk Active 24x7 across all serviceable city zones.</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Create Ticket Form */}
          <div className="bg-white p-5 md:p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
            <h2 className="text-xs md:text-sm font-bold text-gray-800 uppercase tracking-wider">
              Submit Operational Support Ticket
            </h2>

            {success && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded-xl flex items-center space-x-2 animate-fadeIn shadow-xs">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span className="font-semibold">Ticket logged with Super Admin Operations. Team will call you shortly.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Issue Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-xl text-xs bg-white font-medium focus:border-[#C94C5A] focus:outline-none"
                >
                  <option value="DELIVERY_DELAY">Traffic / Road Delay</option>
                  <option value="VENDOR_ISSUE">Kitchen Delay / Packaging Defect</option>
                  <option value="CUSTOMER_UNREACHABLE">Customer Unreachable at Address</option>
                  <option value="PAYOUT_QUERY">Wallet / Settlement Discrepancy</option>
                  <option value="OTHER">Other Operational Assistance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="w-full p-2.5 border border-gray-300 rounded-xl text-xs focus:border-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Message / Details *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what occurred, locality, order ID..."
                  className="w-full p-2.5 border border-gray-300 rounded-xl text-xs focus:border-maroon focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow flex items-center justify-center space-x-2 transition"
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    <Send size={14} />
                    <span>Submit Ticket to Dispatch</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </DeliveryLayout>
  );
}

