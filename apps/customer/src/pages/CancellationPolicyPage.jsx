import React from 'react';

export default function CancellationPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="font-display font-black text-3xl text-[#24151A]">Cancellation Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-[#F1D9DC] space-y-4 text-sm text-[#66565A] leading-relaxed">
        <p>
          Because all Pure Jain meals on Noodle are freshly cooked to order, cancellations are allowed before the restaurant marks the order as Packed or Out for Delivery.
        </p>
        <h2 className="text-base font-bold text-[#24151A]">1. Customer Cancellation Window</h2>
        <p>
          You may cancel directly from the Order Tracking screen while the order is in Confirmed or Preparing stage prior to packing.
        </p>
        <h2 className="text-base font-bold text-[#24151A]">2. Restaurant Cancellation</h2>
        <p>
          If a restaurant declines an order due to kitchen capacity or ingredient unavailability, any prepaid amount is refunded automatically.
        </p>
      </div>
    </div>
  );
}
