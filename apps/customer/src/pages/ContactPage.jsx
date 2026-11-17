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
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="px-3 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider">
          24x7 Train Helpline
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          Contact Customer Care
        </h1>
        <p className="text-sm text-gray-600 max-w-xl mx-auto">
          Need assistance with an active train order, train delay update or special dietary request? We are here for you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
        {/* Contact Info */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-maroon font-display">Railway Operations Helpdesk</h2>
          <div className="space-y-4 text-gray-700">
            <div className="flex items-start space-x-3">
              <Phone size={18} className="text-maroon shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-gray-900">+91 98200 12345</p>
                <p className="text-gray-500">Toll Free: 1800-JAIN-MEAL (24x7 Operations)</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Mail size={18} className="text-maroon shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-gray-900">support@pavitrajainmeals.com</p>
                <p className="text-gray-500">For complaints & partner registrations</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <MapPin size={18} className="text-maroon shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-gray-900">Central Railway Operations Hub</p>
                <p className="text-gray-500">Platform Link Road, New Delhi Railway Station - 110001</p>
              </div>
            </div>
          </div>
        </div>

        {/* Inquiry Form */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-maroon font-display">Send a Message</h2>
          {submitted ? (
            <div className="p-6 bg-green-50 rounded-2xl border border-green-200 text-center space-y-2">
              <CheckCircle2 size={32} className="text-green-600 mx-auto" />
              <p className="font-bold text-green-900">Inquiry Received!</p>
              <p className="text-gray-600">Our customer executive will reach out to you within 15 minutes.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border rounded-xl p-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full border rounded-xl p-2 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Message or Train Details</label>
                <textarea
                  rows={3}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full border rounded-xl p-2"
                  placeholder="Mention PNR or train number if applicable..."
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-maroon text-white font-bold rounded-xl shadow hover:bg-maroon-dark transition"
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

