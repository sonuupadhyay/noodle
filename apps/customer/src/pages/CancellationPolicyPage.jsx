import React from 'react';
import { XCircle, Clock } from 'lucide-react';

export default function CancellationPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2.5">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-mono text-[10px] font-bold uppercase tracking-wider rounded-full inline-flex items-center space-x-1">
          <Clock size={14} />
          <span>Fair Passenger Terms</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          Cancellation Policy
        </h1>
        <p className="text-xs text-slate-500 font-medium">Effective from: May 2026</p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-card space-y-6 text-xs text-slate-600 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">1. Passenger-Initiated Cancellation Window</h2>
          <p>
            Because all pure Jain meals are freshly prepared to order, cancellations can be initiated free of charge up to <strong>60 minutes prior to the estimated train arrival time</strong> at your chosen delivery station.
          </p>
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-slate-800 font-medium space-y-1">
            <p>• Cancellation before kitchen begins cooking: <span className="font-bold text-emerald-700">100% Full Refund</span>.</p>
            <p>• Cancellation after order has entered 'PREPARING' or 'OUT_FOR_DELIVERY': Ineligible for refund due to perishable food waste.</p>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">2. Railway Disruption & Cancellation</h2>
          <p>
            If your train is officially cancelled by Indian Railways, or if the train is diverted via an alternate route skipping your delivery station, your order is automatically cancelled by our system and a <strong>100% full refund</strong> is issued immediately.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">3. Severe Train Delay (More than 3 Hours)</h2>
          <p>
            If your train is delayed by more than 3 hours and you choose not to receive your meal at the rescheduled time, you may cancel the order through your dashboard or customer support helpline for a full refund before preparation starts.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">4. How to Cancel</h2>
          <p>
            To cancel an eligible order, navigate to <strong>My Orders</strong> on your Customer Dashboard, select the active order, and click the <strong>Cancel Order</strong> button, or contact our 24x7 Train Helpline at <strong className="font-mono text-brand-600">+91 98200 12345</strong>.
          </p>
        </section>
      </div>
    </div>
  );
}
