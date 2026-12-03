import React from 'react';
import { Phone, Mail, MapPin, ShieldCheck, MessageSquare } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCE8E8] text-[#8F2638] text-xs font-bold uppercase tracking-wider">
          <MessageSquare size={14} className="text-[#C94C5A]" /> Customer Support
        </span>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-[#24151A]">Contact Noodle Support</h1>
        <p className="text-sm text-[#66565A]">
          Need assistance with your food order, restaurant partnership, or Jain dietary certification? Our support team is ready to help.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-2">
          <Phone size={20} className="text-[#C94C5A]" />
          <h3 className="font-bold text-sm text-[#24151A]">Helpline</h3>
          <p className="text-xs font-mono font-bold text-[#8F2638]">+91 98200 12345</p>
          <p className="text-xs text-[#66565A]">Daily 7:00 AM – 11:00 PM</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-2">
          <Mail size={20} className="text-[#C94C5A]" />
          <h3 className="font-bold text-sm text-[#24151A]">Email Support</h3>
          <p className="text-xs font-mono font-bold text-[#8F2638]">support@noodlejain.com</p>
          <p className="text-xs text-[#66565A]">Response within 24 hours</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-2">
          <MapPin size={20} className="text-[#C94C5A]" />
          <h3 className="font-bold text-sm text-[#24151A]">Head Office</h3>
          <p className="text-xs text-[#66565A]">MG Road Central Hub, Indore - 452001</p>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] text-xs text-[#66565A] flex items-center gap-3">
        <ShieldCheck size={18} className="text-[#8F2638] shrink-0" />
        <span>Logged-in customers can raise live order tickets directly from the Customer Dashboard.</span>
      </div>
    </div>
  );
}
