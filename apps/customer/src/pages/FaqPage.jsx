import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Are all restaurants on Noodle 100% Pure Jain?',
    a: 'Every restaurant partner signs our Sacred Ahimsa Declaration and undergoes kitchen verification ensuring zero onion, zero garlic, zero root vegetables, and separate utensils for certified Jain dishes.'
  },
  {
    q: 'How do I check which Jain restaurants deliver to my home?',
    a: 'Use the Deliver To selector in the top header or Homepage to detect your GPS location or enter your city, locality, or 6-digit PIN code. Noodle only displays restaurants serviceable for your location.'
  },
  {
    q: 'Can I save multiple delivery addresses like Home and Office?',
    a: 'Yes! Save multiple delivery addresses in your Customer Dashboard or directly during Checkout and switch between them with one tap.'
  },
  {
    q: 'What payment methods are accepted?',
    a: 'Cash on Delivery (COD) is available across all serviceable restaurants, along with online payment methods when configured by the marketplace gateway.'
  },
  {
    q: 'How does doorstep OTP delivery work?',
    a: 'When your fresh Jain meal is packed for delivery, a unique 4-digit OTP is displayed in your Order Tracking page to confirm safe handover at your doorstep.'
  }
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-display font-black text-3xl text-[#24151A]">Frequently Asked Questions</h1>
        <p className="text-sm text-[#66565A]">Everything you need to know about ordering Pure Jain food on Noodle.</p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-[#F1D9DC] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-[#24151A]"
            >
              <span>{item.q}</span>
              <ChevronDown size={16} className={`text-[#8F2638] transition ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === idx && (
              <div className="px-6 pb-4 text-xs text-[#66565A] leading-relaxed border-t border-[#F1D9DC]/60 pt-3">
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
