import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, ShieldCheck, CheckCircle2, ArrowRight, UtensilsCrossed } from 'lucide-react';

export default function HowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Set Your Delivery Location',
      desc: 'Detect your current location with GPS or choose your city, locality, and PIN code to find nearby restaurants.',
      icon: MapPin
    },
    {
      num: '02',
      title: 'Browse Top Local Menus',
      desc: 'Filter restaurants by cuisine, Pure Veg preference, ratings, offers, and fastest delivery time.',
      icon: Search
    },
    {
      num: '03',
      title: 'Customize & Order Hot',
      desc: 'Browse full menus, customize Thalis, biryanis, or combos, add to cart, and check out seamlessly to any saved address.',
      icon: UtensilsCrossed
    },
    {
      num: '04',
      title: 'Sealed Fast Doorstep Delivery',
      desc: 'Kitchens cook your meal fresh to order, seal it hygienically, and deliver straight to your doorstep with live OTP handover.',
      icon: ShieldCheck
    }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="inline-block px-3.5 py-1 rounded-full bg-[#FCE8E8] text-[#8F2638] text-xs font-bold uppercase tracking-wider">
          Seamless Doorstep Delivery
        </span>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-[#24151A]">
          How Noodle Works
        </h1>
        <p className="text-sm text-[#66565A]">
          Four simple steps to hot, delicious meals delivered right to your doorstep.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.num} className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-[#FCE8E8] text-[#8F2638] flex items-center justify-center">
                  <Icon size={20} />
                </div>
                <span className="font-mono font-black text-2xl text-[#E8A0A8]">{s.num}</span>
              </div>
              <h3 className="font-bold text-base text-[#24151A]">{s.title}</h3>
              <p className="text-xs text-[#66565A] leading-relaxed">{s.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm shadow-sm transition"
        >
          <span>Explore Restaurants Now</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
