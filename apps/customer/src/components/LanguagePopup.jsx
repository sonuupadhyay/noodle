import React, { useEffect } from 'react';
import { Globe, Check, X, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguagePopup() {
  const { language, showLanguageModal, closeLanguageModal, selectLanguageFromModal } = useLanguage();

  useEffect(() => {
    if (!showLanguageModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLanguageModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLanguageModal, closeLanguageModal]);

  if (!showLanguageModal) return null;

  return (
    <div
      data-no-translate="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-popup-title"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-saffron/40 overflow-hidden">
        {/* Top Brand Banner - Matching Dual-Tone Logo */}
        <div className="bg-gradient-to-r from-[#7B0813] via-[#8B0000] to-[#0A5326] text-white px-6 py-5 relative border-b-2 border-amber-400/60">
          <button
            type="button"
            onClick={closeLanguageModal}
            aria-label="Close language selector"
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
          >
            <X size={18} />
          </button>

          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center text-amber-300 shrink-0">
              <Globe size={22} />
            </div>
            <div>
              <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Sparkles size={11} />
                <span>Jain Rail Bhojan • जैन रेल भोजन</span>
              </span>
              <h2 id="lang-popup-title" className="text-lg font-bold font-display leading-snug mt-0.5 text-white">
                Choose Language / भाषा चुनें
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 bg-sky-50/60 space-y-4">
          <p className="text-xs text-gray-600 text-center leading-relaxed">
            Select your preferred language. All UI text translates in real time — you can switch anytime from the top bar.
            <span className="block mt-1 font-medium text-maroon/80">
              अपनी पसंदीदा भाषा चुनें। पूरा ऐप तुरंत रीयल-टाइम में अनुवादित हो जाएगा।
            </span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* English Option */}
            <button
              type="button"
              onClick={() => selectLanguageFromModal('en')}
              className={`group relative text-left p-4 rounded-2xl border-2 transition-all duration-200 shadow-sm hover:shadow-md ${
                language === 'en'
                  ? 'bg-white border-[#8B0000] ring-2 ring-[#8B0000]/20'
                  : 'bg-white border-gray-200 hover:border-red-300'
              }`}
            >
              {language === 'en' && (
                <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#8B0000] text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-[#8B0000] font-extrabold text-lg flex items-center justify-center mb-3 group-hover:scale-105 transition">
                A
              </div>
              <div className="font-bold text-base text-[#8B0000]">English</div>
              <div className="text-[11px] font-semibold text-gray-500 mt-0.5">Continue in English</div>
              <div className="mt-2.5 pt-2 border-t border-gray-100 text-[10px] text-gray-500">
                Pure Jain Satvik Food in Train
              </div>
            </button>

            {/* Hindi Option */}
            <button
              type="button"
              onClick={() => selectLanguageFromModal('hi')}
              className={`group relative text-left p-4 rounded-2xl border-2 transition-all duration-200 shadow-sm hover:shadow-md ${
                language === 'hi'
                  ? 'bg-white border-[#0A5C2C] ring-2 ring-[#0A5C2C]/20'
                  : 'bg-white border-gray-200 hover:border-emerald-300'
              }`}
            >
              {language === 'hi' && (
                <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#0A5C2C] text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0A5C2C] font-extrabold text-lg flex items-center justify-center mb-3 group-hover:scale-105 transition">
                अ
              </div>
              <div className="font-bold text-base text-[#0A5C2C]">हिन्दी (Hindi)</div>
              <div className="text-[11px] font-semibold text-gray-500 mt-0.5">हिन्दी में जारी रखें</div>
              <div className="mt-2.5 pt-2 border-t border-gray-100 text-[10px] text-gray-500">
                ट्रेन में शुद्ध जैन सात्विक भोजन
              </div>
            </button>
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={closeLanguageModal}
              className="text-[11px] font-semibold text-gray-500 hover:text-maroon transition underline underline-offset-2"
            >
              Keep {language === 'hi' ? 'हिन्दी' : 'English'} & continue →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
