import React from 'react';
import { Train, PackageCheck, MapPin } from 'lucide-react';

export default function ShippingPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2.5">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-mono text-[10px] font-bold uppercase tracking-wider rounded-full inline-flex items-center space-x-1">
          <Train size={14} />
          <span>Platform & Berth Delivery</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          Shipping & Train Delivery Policy
        </h1>
        <p className="text-xs text-slate-500 font-medium">Effective from: May 2026</p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-card space-y-6 text-xs text-slate-600 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">1. Mode of Delivery</h2>
          <p>
            Unlike traditional door-to-door courier shipping, all orders placed on Jain Rail Bhojan are delivered directly to the passenger's seat or berth inside their train coach at the selected railway station.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">2. Delivery Time Window & Halt Times</h2>
          <p>
            Our delivery partners arrive at the platform 10-15 minutes prior to the estimated train arrival time. Deliveries are executed during the scheduled halt of the train at the platform. Our platform automatically prevents orders at stations with halts of less than 2 minutes or where the safety buffer is insufficient.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">3. Packaging & Tamper-Proof Standards</h2>
          <p>
            All food orders are sealed at the certified kitchen using food-grade, tamper-evident heat-sealed bags and boxes. Passengers must verify that the security tape is intact before sharing the 4-digit OTP with the delivery partner.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">4. Station Coverage & Network</h2>
          <p>
            We deliver at all major railway junction stations across India, including New Delhi (NDLS), Kota (KOTA), Ratlam (RTM), Vadodara (BRC), Surat (ST), Borivali (BVI), Mumbai Central (MMCT), Bhopal (BPL), Itarsi (ET), Nagpur (NGP) and expanding continuously.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">5. Live Delivery Tracking</h2>
          <p>
            Passengers can track the real-time status of their order from 'CONFIRMED' to 'PREPARING', 'OUT_FOR_DELIVERY', and 'DELIVERED' along with the delivery partner’s contact number on the live order tracking screen.
          </p>
        </section>
      </div>
    </div>
  );
}
