import React from 'react';
import { ShieldCheck, CheckCircle2, Heart, Award, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function JainPromisePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-bold text-xs rounded-full uppercase tracking-wider inline-block">
          Quality &amp; Food Safety First
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          The Noodle Quality &amp; Hygiene Promise
        </h1>
        <p className="text-sm text-slate-500 max-w-2xl mx-auto font-medium">
          Every partner restaurant on Noodle commits to clean kitchens, fresh ingredients, and reliable doorstep delivery.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Freshly Cooked to Order</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Dishes are prepared hot only after your order is placed, using fresh produce, authentic spices, and food-grade oils.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Tamper-Evident Sealed Packaging</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Every order is sealed securely inside food-safe containers before pickup so your meal reaches your home intact and spilling-free.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Strict Kitchen Hygiene Standards</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Restaurants follow FSSAI food-safety standards, regular sanitization protocols, and clean food handling across prep counters.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Verified Delivery &amp; OTP Handover</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Live order tracking and a 4-digit delivery verification OTP ensure fast, accountable handover right at your doorstep.
          </p>
        </div>
      </div>

      <div className="text-center pt-4">
        <Link
          to="/restaurants"
          className="inline-flex items-center space-x-2 px-7 py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white rounded-xl font-bold text-xs shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] hover:-translate-y-0.5 active:scale-95 transition-all"
        >
          <span>Explore Top Restaurants</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
