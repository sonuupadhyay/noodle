import React from 'react';

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="font-display font-black text-3xl text-[#24151A]">Privacy Policy</h1>
      <div className="bg-white p-8 rounded-3xl border border-[#F1D9DC] space-y-4 text-sm text-[#66565A] leading-relaxed">
        <p>
          When you use Noodle, we collect your mobile number, name, optional email, and saved delivery addresses solely to match nearby Jain restaurants and fulfill doorstep delivery.
        </p>
        <p>
          Location coordinates obtained via browser permission are used only in real time to calculate distance to restaurants and check delivery availability. We never sell personal data to third parties.
        </p>
      </div>
    </div>
  );
}
