import React from 'react';
import { Train, Search, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function HowItWorksPage() {
  const steps = [
    {
      num: '1',
      title: 'Enter PNR or Train Details',
      desc: 'Provide your 10-digit Indian Railways PNR or search by train number. Our system connects with railway services to identify your journey route.'
    },
    {
      num: '2',
      title: 'Select Your Delivery Station',
      desc: 'Browse eligible upcoming railway stops along your route. You can compare menus and estimated arrival times for each station.'
    },
    {
      num: '3',
      title: 'Choose Pure Jain Satvik Dishes',
      desc: 'Pick pure Satvik thalis, khichdi, fasting food or snacks from audited and certified Jain home kitchens.'
    },
    {
      num: '4',
      title: 'Pay Securely Online',
      desc: 'Pay instantly via UPI, Card or Netbanking. You will receive an immediate order confirmation and receipt.'
    },
    {
      num: '5',
      title: 'Fresh Preparation Synchronized with Train ETA',
      desc: 'The kitchen cooks your meal fresh, tracking live train delay updates so that the food is warm upon the train’s arrival.'
    },
    {
      num: '6',
      title: 'Direct Seat Delivery with Secure OTP',
      desc: 'Our delivery partner boards the platform, reaches your coach berth, and hands over your sealed package upon verifying your 4-digit Delivery OTP.'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
      <div className="text-center space-y-3">
        <span className="px-3 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider">
          Seamless Train Logistics
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          How Pavitra Jain Meals Works
        </h1>
        <p className="text-sm text-gray-600 max-w-2xl mx-auto">
          Six simple steps to fresh, pure Jain food delivered right at your train seat.
        </p>
      </div>

      <div className="space-y-6">
        {steps.map((s) => (
          <div key={s.num} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-start space-x-4">
            <div className="w-10 h-10 rounded-2xl bg-cream border border-saffron text-maroon font-black text-lg flex items-center justify-center shrink-0">
              {s.num}
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-1">{s.title}</h3>
              <p className="text-xs text-gray-600 leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center pt-4">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 px-6 py-3 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-xs shadow-md transition"
        >
          <span>Find Food for My Train Now</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

