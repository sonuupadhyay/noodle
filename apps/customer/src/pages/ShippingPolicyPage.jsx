import React from 'react';
import { PackageCheck } from 'lucide-react';

export default function ShippingPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FCE8E8] text-[#8F2638] text-xs font-bold">
        <PackageCheck size={14} /> Doorstep Food Delivery
      </div>
      <h1 className="font-display font-black text-3xl text-[#24151A]">Shipping & Delivery Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-[#F1D9DC] space-y-4 text-sm text-[#66565A] leading-relaxed">
        <p>
          All orders placed on Noodle are prepared fresh by the selected neighborhood Jain restaurant and delivered directly to your specified residential or office address.
        </p>
        <p>
          Delivery fees, free-delivery thresholds, and estimated delivery minutes depend on the selected restaurant's configured service radius, locality, and PIN code coverage.
        </p>
      </div>
    </div>
  );
}
