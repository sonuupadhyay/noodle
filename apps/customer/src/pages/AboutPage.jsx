import React from 'react';
import { Heart, Train, ShieldCheck } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-bold text-xs rounded-full uppercase tracking-wider inline-block">
          Our Sacred Mission
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          About Pavitra Jain Meals
        </h1>
        <p className="text-sm text-slate-500 max-w-2xl mx-auto font-medium">
          "Shuddh Jain Bhojan, Ab Har Railway Safar Mein." Empowering Jain passengers to travel across India without compromising their spiritual dietary discipline.
        </p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-card space-y-5 text-sm leading-relaxed text-slate-600">
        <h2 className="text-lg font-bold font-display text-slate-900 tracking-tight">Our Story</h2>
        <p>
          For generations, observant Jain families travelling by Indian Railways have had to carry dry snacks or fast for days due to the absence of genuine, certified Jain food options at railway stations. Even when food is labelled "Jain", contamination with onion, garlic, or root vegetables remained a constant worry.
        </p>
        <p>
          Pavitra Jain Meals (formerly Jain Rail Bhojan) was born out of this deep devotional necessity. We created an enterprise network that connects authentic local Jain home kitchens, Satvik trusts, and verified catering partners directly with passengers travelling on express and superfast trains.
        </p>
        <h2 className="text-lg font-bold font-display text-slate-900 tracking-tight pt-3">Our Operating Principles</h2>
        <ul className="list-disc pl-5 space-y-2 text-slate-600">
          <li>100% adherence to Ahimsa & Satvik culinary guidelines.</li>
          <li>Strict vendor vetting with physical kitchen audits & legal declarations.</li>
          <li>Live synchronization with Indian Railway train delay feeds to guarantee fresh preparation.</li>
          <li>Hygienic tamper-proof packaging sealed directly at the kitchen.</li>
        </ul>
      </div>
    </div>
  );
}
