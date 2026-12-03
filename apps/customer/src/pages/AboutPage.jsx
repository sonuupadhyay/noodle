import React from 'react';
import { Heart, MapPin, ShieldCheck } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-[#FCE8E8] border border-[#F1D9DC] rounded-full text-xs font-mono font-bold text-[#8F2638] uppercase tracking-wider">
          <Heart size={14} className="text-[#C94C5A]" />
          <span>Our Mission & Sacred Origin</span>
        </div>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-[#24151A]">
          About Noodle
        </h1>
        <p className="text-sm sm:text-base text-[#66565A] leading-relaxed">
          "Pure Jain Food, Delivered Fresh to Your Doorstep." Empowering families to discover verified Jain & Satvik restaurants across Indian cities without compromising on purity.
        </p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-[#F1D9DC] shadow-sm space-y-6 text-sm text-[#66565A] leading-relaxed">
        <p>
          For observant Jain families, ordering food online often comes with uncertainty around hidden onion, garlic, root vegetables, or shared non-Jain utensils. Finding trustworthy local restaurants that honor strict dietary purity can be difficult.
        </p>
        <p>
          <strong>Noodle</strong> was created to connect devotees of Satvik cuisine with certified Pure Jain restaurants and home kitchens in their neighborhood. Every partner restaurant executes a sworn compliance declaration before onboarding.
        </p>
        <ul className="space-y-2.5 pt-2">
          <li className="flex items-start gap-2">
            <ShieldCheck size={16} className="text-[#C94C5A] shrink-0 mt-0.5" />
            <span>Zero Onion, Zero Garlic, and Zero Root Vegetables guaranteed across certified dishes.</span>
          </li>
          <li className="flex items-start gap-2">
            <MapPin size={16} className="text-[#C94C5A] shrink-0 mt-0.5" />
            <span>Location-aware restaurant discovery matching serviceable localities and PIN codes.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
