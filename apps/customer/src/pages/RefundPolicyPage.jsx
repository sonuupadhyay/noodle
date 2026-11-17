import React from 'react';
import { RefreshCcw, CheckCircle2 } from 'lucide-react';

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <span className="px-3.5 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider inline-flex items-center space-x-1">
          <RefreshCcw size={14} />
          <span>Guaranteed Protection</span>
        </span>
        <h1 className="text-3xl font-extrabold font-display text-maroon">
          Refund Policy
        </h1>
        <p className="text-xs text-gray-500">Effective from: May 2026</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 text-xs text-gray-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">1. Eligibility for Full Refund (100%)</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Order cancelled within the eligible cancellation window (prior to food preparation).</li>
            <li>Train cancelled or diverted by Indian Railways away from the delivery station.</li>
            <li>Failure of the delivery partner to reach your coach/seat during train halt.</li>
            <li>Major quality discrepancy or breach of the Sacred Jain Ahimsa declaration verified by our inspection team.</li>
            <li>Double payment deduction caused by bank gateway network latency.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">2. Refund Processing Timelines</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-3 bg-cream rounded-xl border border-saffron/30">
              <span className="font-bold text-maroon block">UPI / Instant Pay</span>
              <span className="text-[11px] text-gray-600">Processed within 2 to 24 hours directly to your UPI VPA.</span>
            </div>
            <div className="p-3 bg-cream rounded-xl border border-saffron/30">
              <span className="font-bold text-maroon block">Netbanking / Debit</span>
              <span className="text-[11px] text-gray-600">Credited back within 3 to 5 banking business days.</span>
            </div>
            <div className="p-3 bg-cream rounded-xl border border-saffron/30">
              <span className="font-bold text-maroon block">Credit Cards</span>
              <span className="text-[11px] text-gray-600">Reflected on your credit statement within 5 to 7 billing days.</span>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">3. Ineligible Scenarios</h2>
          <p>
            Refunds cannot be claimed if:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>The passenger provided incorrect coach or seat details and was unreachable by phone during the train halt.</li>
            <li>The passenger was not present in the train coach at the scheduled delivery station.</li>
            <li>The passenger refused delivery for personal reasons after the food was prepared and dispatched.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-maroon font-display">4. Dispute Escalation</h2>
          <p>
            If your refund has not been credited within the stipulated timeframe, please reach out with your Order Number and Bank Reference Number (ARN/RRN) to <strong>support@pavitrajainmeals.com</strong>.
          </p>
        </section>
      </div>
    </div>
  );
}

