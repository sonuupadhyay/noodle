import React, { useState } from 'react';
import { Phone, Mail, MapPin, Send, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', phone: '', category: 'Order Complaint', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-bold text-xs rounded-full uppercase tracking-wider inline-block">
          24x7 Train Helpline
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          Contact Customer Care
        </h1>
        <p className="text-sm text-slate-500 max-w-xl mx-auto font-medium">
          Need assistance with an active train order, train delay update or special dietary request? We are here for you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
        {/* Contact Info */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-card space-y-6">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">Railway Operations Helpdesk</h2>
          <div className="space-y-4 text-slate-600 font-medium">
            <div className="flex items-start space-x-3.5">
              <Phone size={18} className="text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-mono font-bold text-sm text-slate-900">+91 98200 12345</p>
                <p className="text-slate-500">Toll Free: 1800-JAIN-MEAL (24x7 Operations)</p>
              </div>
            </div>
            <div className="flex items-start space-x-3.5">
              <Mail size={18} className="text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-slate-900">support@pavitrajainmeals.com</p>
                <p className="text-slate-500">For complaints & partner registrations</p>
              </div>
            </div>
            <div className="flex items-start space-x-3.5">
              <MapPin size={18} className="text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-slate-900">Central Railway Operations Hub</p>
                <p className="text-slate-500">Platform Link Road, New Delhi Railway Station - 110001</p>
              </div>
            </div>
          </div>
        </div>

        {/* Inquiry Form */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-card space-y-4">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">Send a Message</h2>
          {submitted ? (
            <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-2">
              <CheckCircle2 size={32} className="text-emerald-600 mx-auto" />
              <p className="font-bold text-emerald-900 text-sm">Inquiry Received!</p>
              <p className="text-slate-600">Our customer executive will reach out to you within 15 minutes.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Priyank Jain"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Message or Train Details</label>
                <textarea
                  rows={3}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 focus:bg-white focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10 transition"
                  placeholder="Mention PNR or train number if applicable..."
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-full text-xs shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition"
              >
                Send Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
