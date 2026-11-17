import React from 'react';
import { Heart, Train, ShieldCheck } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-10">
      <div className="text-center space-y-3">
        <span className="px-3 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider">
          Our Sacred Mission
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          About Pavitra Jain Meals
        </h1>
        <p className="text-sm text-gray-600 max-w-2xl mx-auto">
          "Shuddh Jain Bhojan, Ab Har Railway Safar Mein." Empowering Jain passengers to travel across India without compromising their spiritual dietary discipline.
        </p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm space-y-4 text-xs leading-relaxed text-gray-700">
        <h2 className="text-lg font-bold font-display text-maroon">Our Story</h2>
        <p>
          For generations, observant Jain families travelling by Indian Railways have had to carry dry snacks or fast for days due to the absence of genuine, certified Jain food options at railway stations. Even when food is labelled "Jain", contamination with onion, garlic, or root vegetables remained a constant worry.
        </p>
        <p>
          Pavitra Jain Meals (formerly Jain Rail Bhojan) was born out of this deep devotional necessity. We created an enterprise network that connects authentic local Jain home kitchens, Satvik trusts, and verified catering partners directly with passengers travelling on express and superfast trains.
        </p>
        <h2 className="text-lg font-bold font-display text-maroon pt-2">Our Operating Principles</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>100% adherence to Ahimsa & Satvik culinary guidelines.</li>
          <li>Strict vendor vetting with physical kitchen audits & legal declarations.</li>
          <li>Live synchronization with Indian Railway train delay feeds to guarantee fresh preparation.</li>
          <li>Hygienic tamper-proof packaging sealed directly at the kitchen.</li>
        </ul>
      </div>
    </div>
  );
}

