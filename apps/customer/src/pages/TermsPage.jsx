import React from 'react';
import { ShieldAlert, FileText } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <span className="px-3.5 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider inline-flex items-center space-x-1">
          <FileText size={14} />
          <span>Legal Agreement</span>
        </span>
        <h1 className="text-3xl font-extrabold font-display text-maroon">
          Terms & Conditions
        </h1>
        <p className="text-xs text-gray-500">Last updated: May 2026</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 text-xs text-gray-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">1. Platform Nature & Scope</h2>
          <p>
            Jain Rail Bhojan (Pavitra Jain Meals) operates as a specialized online food delivery technology facilitator connecting railway passengers with independent, FSSAI-registered, verified pure Jain culinary kitchens and catering units situated adjacent to Indian Railway stations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">2. Ahimsa Dietary Compliance & Declarations</h2>
          <p>
            All listed kitchens have signed sworn affidavits affirming that meals prepared under our banners contain Zero Onion, Zero Garlic, and Zero Underground Root Vegetables (potatoes, carrots, radishes, beetroots), cooked with separate dedicated utensils. While we perform regular audits and stringent vendor onboarding checks, the ultimate physical preparation of meals rests with the respective authorized vendor kitchens.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">3. Passenger Responsibilities</h2>
          <p>
            Passengers must supply accurate PNR, train number, travel date, coach, seat/berth numbers, and an active mobile number. It is the passenger's responsibility to remain available at their assigned coach when the train arrives at the selected delivery station and provide the 4-digit verification OTP to the delivery runner.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">4. Railway Schedules & Unforeseen Events</h2>
          <p>
            Train arrival times are subject to Indian Railways operational controls. Our system continuously checks live running delays; however, in situations where Indian Railways diverts a train, alters platform allocations without notice, or cancels train halts, our liability is strictly limited to facilitating an order refund per our Refund Policy.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">5. Intellectual Property & Brand Rights</h2>
          <p>
            All logos, trade dress, website layout, culinary iconography, and software code are the exclusive intellectual property of Jain Rail Bhojan / Pavitra Jain Meals.
          </p>
        </section>
      </div>
    </div>
  );
}

