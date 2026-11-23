import React from 'react';
import { Train, Search, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function HowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Enter PNR or Train Details',
      desc: 'Provide your 10-digit Indian Railways PNR or search by train number. Our system connects with railway services to identify your journey route.'
    },
    {
      num: '02',
      title: 'Select Your Delivery Station',
      desc: 'Browse eligible upcoming railway stops along your route. You can compare menus and estimated arrival times for each station.'
    },
    {
      num: '03',
      title: 'Choose Pure Jain Satvik Dishes',
      desc: 'Pick pure Satvik thalis, khichdi, fasting food or snacks from audited and certified Jain home kitchens.'
    },
    {
      num: '04',
      title: 'Pay Securely Online',
      desc: 'Pay instantly via UPI, Card or Netbanking. You will receive an immediate order confirmation and receipt.'
    },
    {
      num: '05',
      title: 'Fresh Preparation Synchronized with Train ETA',
      desc: 'The kitchen cooks your meal fresh, tracking live train delay updates so that the food is warm upon the train’s arrival.'
    },
    {
      num: '06',
      title: 'Direct Seat Delivery with Secure OTP',
      desc: 'Our delivery partner boards the platform, reaches your coach berth, and hands over your sealed package upon verifying your 4-digit Delivery OTP.'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-bold text-xs rounded-full uppercase tracking-wider inline-block">
          Seamless Train Logistics
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          How Pavitra Jain Meals Works
        </h1>
        <p className="text-sm text-slate-500 max-w-2xl mx-auto font-medium">
          Six simple steps to fresh, pure Jain food delivered right at your train seat across Indian Railways.
        </p>
      </div>

      <div className="space-y-4">
        {steps.map((s) => (
          <div key={s.num} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.06)] hover:shadow-[0_20px_40px_-15px_rgba(34,94,223,0.12)] hover:border-brand-200 hover:-translate-y-0.5 transition-all duration-200 flex items-start space-x-4">
            <div className="w-11 h-11 rounded-2xl bg-brand-50 border border-brand-200/60 text-brand-700 font-mono font-black text-base flex items-center justify-center shrink-0">
              {s.num}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-1">{s.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center pt-4">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 px-7 py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-full font-bold text-xs shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all"
        >
          <span>Find Food for My Train Now</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
