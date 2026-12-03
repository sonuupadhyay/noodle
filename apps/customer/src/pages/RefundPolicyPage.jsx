import React from 'react';

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="font-display font-black text-3xl text-[#24151A]">Refund Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-[#F1D9DC] space-y-4 text-sm text-[#66565A] leading-relaxed">
        <p>Full refunds are issued on prepaid orders under the following conditions:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Order cancelled prior to kitchen packing or dispatch.</li>
          <li>Restaurant declined the order or item became unavailable.</li>
          <li>Verified non-delivery or severe quality compromise reported via Customer Support.</li>
        </ul>
      </div>
    </div>
  );
}
