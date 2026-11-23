import React from 'react';
import { ShieldCheck, Lock } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2.5">
        <span className="px-3.5 py-1 bg-brand-50 text-brand-700 border border-brand-200/70 font-mono text-[10px] font-bold uppercase tracking-wider rounded-full inline-flex items-center space-x-1">
          <Lock size={14} />
          <span>Data Protection</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-xs text-slate-500 font-medium">Last updated: May 2026</p>
      </div>

      <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-card space-y-6 text-xs text-slate-600 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">1. Information We Collect</h2>
          <p>
            When you interact with Jain Rail Bhojan, we collect your mobile phone number for OTP authentication, your name, optional email address, PNR / train journey details (train number, coach, berth, boarding & destination stations), and dietary preferences (e.g. Pure Satvik, Temple Style, Fasting Food).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">2. How Your Data is Used</h2>
          <p>
            Your train journey and seat coordinates are shared exclusively with the assigned kitchen vendor and delivery runner for the sole purpose of cooking and delivering your food order to your train seat. We do not sell, rent, or trade your personal information to third-party telemarketers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">3. Railway PNR Privacy</h2>
          <p>
            When you enter your 10-digit Indian Railways PNR, our server queries authorized railway data gateways (such as Roundpay API) solely to obtain train schedule and berth validation. We never display co-passenger names or sensitive personal details belonging to other ticket holders.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">4. Security & Encryption</h2>
          <p>
            All communications between your browser, our cloud servers, and payment gateways are encrypted using TLS 1.3. Passwords and OTP verification hashes are protected with bcrypt algorithms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">5. Contact Our Data Protection Officer</h2>
          <p>
            For any queries or requests regarding your stored passenger data, please email privacy@pavitrajainmeals.com or call our toll-free customer support helpline.
          </p>
        </section>
      </div>
    </div>
  );
}
