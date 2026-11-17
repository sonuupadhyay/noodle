import React from 'react';
import { ShieldCheck, CheckCircle2, Heart, Award, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function JainPromisePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
      <div className="text-center space-y-3">
        <span className="px-3 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider">
          Our Sacred Ahimsa Principles
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          The Pavitra Jain Food Promise
        </h1>
        <p className="text-sm text-gray-600 max-w-2xl mx-auto">
          Every train meal prepared on our platform adheres to the strictest dietary and spiritual vows of Jain dharma.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center font-bold">
            ✓
          </div>
          <h3 className="text-base font-bold text-gray-900">Zero Onion, Zero Garlic & Zero Leeks</h3>
          <p className="text-gray-600 leading-relaxed">
            Strict avoidance of all tamsik alliums. Our kitchens never purchase or store onions or garlic in the preparation facility.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center font-bold">
            ✓
          </div>
          <h3 className="text-base font-bold text-gray-900">Zero Underground Root Vegetables (Kandmool)</h3>
          <p className="text-gray-600 leading-relaxed">
            Complete absence of potatoes, carrots, radishes, beetroots, and ginger. We use raw banana, bottle gourd (lauki), and fresh tomatoes for rich gravies.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center font-bold">
            ✓
          </div>
          <h3 className="text-base font-bold text-gray-900">Dedicated Pure Utensils & Cold-Pressed Oils</h3>
          <p className="text-gray-600 leading-relaxed">
            Food is cooked in segregated cookware reserved exclusively for Satvik meals, using pure desi ghee and virgin oils.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center font-bold">
            ✓
          </div>
          <h3 className="text-base font-bold text-gray-900">Vendor Declarations & Periodic Audits</h3>
          <p className="text-gray-600 leading-relaxed">
            Every vendor kitchen signs a legal compliance affidavit and undergoes unannounced food audits to guarantee compliance with Jain ethical standards.
          </p>
        </div>
      </div>

      <div className="text-center pt-4">
        <Link
          to="/explore"
          className="inline-flex items-center space-x-2 px-6 py-3 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-xs shadow-md transition"
        >
          <span>Order Verified Jain Food on Route</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

