import React from 'react';
import { RefreshCcw, CheckCircle2 } from 'lucide-react';

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2.5">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-mono text-[10px] font-bold uppercase tracking-wider rounded-full inline-flex items-center space-x-1">
          <RefreshCcw size={14} />
          <span>Guaranteed Protection</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          Refund Policy
        </h1>
        <p className="text-xs text-slate-500 font-medium">Effective from: May 2026</p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-card space-y-6 text-xs text-slate-600 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">1. Eligibility for Full Refund (100%)</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Order cancelled within the eligible cancellation window (prior to food preparation).</li>
            <li>Train cancelled or diverted by Indian Railways away from the delivery station.</li>
            <li>Failure of the delivery partner to reach your coach/seat during train halt.</li>
            <li>Major quality discrepancy or breach of the Sacred Jain Ahimsa declaration verified by our inspection team.</li>
            <li>Double payment deduction caused by bank gateway network latency.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">2. Refund Processing Timelines</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="font-bold text-brand-700 block text-xs">UPI / Instant Pay</span>
              <span className="text-[11px] text-slate-500 mt-1 block">Processed within 2 to 24 hours directly to your UPI VPA.</span>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="font-bold text-brand-700 block text-xs">Netbanking / Debit</span>
              <span className="text-[11px] text-slate-500 mt-1 block">Credited back within 3 to 5 banking business days.</span>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="font-bold text-brand-700 block text-xs">Credit Cards</span>
              <span className="text-[11px] text-slate-500 mt-1 block">Reflected on your credit statement within 5 to 7 billing days.</span>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">3. Ineligible Scenarios</h2>
          <p>
            Refunds cannot be claimed if:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-500">
            <li>The passenger provided incorrect coach or seat details and was unreachable by phone during the train halt.</li>
            <li>The passenger was not present in the train coach at the scheduled delivery station.</li>
            <li>The passenger refused delivery for personal reasons after the food was prepared and dispatched.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
