import React from 'react';
import { ShieldCheck, CheckCircle2, Heart, Award, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function JainPromisePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-bold text-xs rounded-full uppercase tracking-wider inline-block">
          Our Sacred Ahimsa Principles
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          The Pavitra Jain Food Promise
        </h1>
        <p className="text-sm text-slate-500 max-w-2xl mx-auto font-medium">
          Every train meal prepared on our platform adheres to the strictest dietary and spiritual vows of Jain dharma.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Zero Onion, Zero Garlic & Zero Leeks</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Strict avoidance of all tamsik alliums. Our kitchens never purchase or store onions or garlic in the preparation facility.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Zero Underground Root Vegetables (Kandmool)</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Complete absence of potatoes, carrots, radishes, beetroots, and ginger. We use raw banana, bottle gourd (lauki), and fresh tomatoes for rich gravies.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Dedicated Pure Utensils & Cold-Pressed Oils</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Food is cooked in segregated cookware reserved exclusively for Satvik meals, using pure desi ghee and virgin oils.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#F1D9DC] shadow-card hover:shadow-card-hover hover:border-[#E8A0A8] hover:-translate-y-0.5 transition-all duration-200 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-base">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">Vendor Declarations & Periodic Audits</h3>
          <p className="text-slate-500 leading-relaxed font-normal">
            Every vendor kitchen signs a legal compliance affidavit and undergoes unannounced food audits to guarantee compliance with Jain ethical standards.
          </p>
        </div>
      </div>

      <div className="text-center pt-4">
        <Link
          to="/explore"
          className="inline-flex items-center space-x-2 px-7 py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white rounded-xl font-bold text-xs shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] hover:-translate-y-0.5 active:scale-95 transition-all"
        >
          <span>Order Verified Jain Food on Route</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
