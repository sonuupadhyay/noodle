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
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-popup-title"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#F1D9DC] overflow-hidden">
        {/* Top Brand Banner - Deep Wine to Primary Red Gradient */}
        <div className="bg-[linear-gradient(155deg,#651B2B_0%,#8F2638_55%,#C94C5A_125%)] text-white px-6 py-5 relative border-b border-white/10">
          <button
            type="button"
            onClick={closeLanguageModal}
            aria-label="Close language selector"
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X size={18} />
          </button>

          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-[#FCE8E8] shrink-0">
              <Globe size={22} />
            </div>
            <div>
              <span className="inline-flex items-center space-x-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[#F8D7DA]">
                <Sparkles size={11} />
                <span>{language === 'hi' ? 'नूडल • शुद्ध जैन भोजन' : 'Noodle • Pure Jain Meals'}</span>
              </span>
              <h2 id="lang-popup-title" className="text-lg font-bold font-display leading-snug mt-0.5 text-white">
                {language === 'hi' ? 'अपनी भाषा चुनें' : 'Choose Your Language'}
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 bg-slate-50/70 space-y-4">
          <p className="text-xs text-slate-600 text-center leading-relaxed">
            {language === 'hi'
              ? 'अपनी पसंदीदा भाषा चुनें। पूरा ऐप तुरंत रीयल-टाइम में अनुवादित हो जाएगा — आप ऊपर बार से कभी भी बदल सकते हैं।'
              : 'Select your preferred language. All UI text translates in real time — you can switch anytime from the top bar.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* English Option */}
            <button
              type="button"
              onClick={() => selectLanguageFromModal('en')}
              className={`group relative text-left p-4 rounded-2xl border-2 transition-all duration-200 shadow-xs hover:shadow-card ${
                language === 'en'
                  ? 'bg-white border-brand-600 ring-4 ring-brand-500/10'
                  : 'bg-white border-slate-200 hover:border-brand-300'
              }`}
            >
              {language === 'en' && (
                <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-xs">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 font-extrabold text-lg flex items-center justify-center mb-3 group-hover:scale-105 transition">
                A
              </div>
              <div className="font-bold text-base text-slate-900">English</div>
              <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Continue in English</div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                Fresh Food &amp; Restaurants Delivered Fast
              </div>
            </button>

            {/* Hindi Option */}
            <button
              type="button"
              onClick={() => selectLanguageFromModal('hi')}
              className={`group relative text-left p-4 rounded-2xl border-2 transition-all duration-200 shadow-xs hover:shadow-card ${
                language === 'hi'
                  ? 'bg-white border-emerald-600 ring-4 ring-emerald-500/10'
                  : 'bg-white border-slate-200 hover:border-emerald-300'
              }`}
            >
              {language === 'hi' && (
                <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-lg flex items-center justify-center mb-3 group-hover:scale-105 transition">
                अ
              </div>
              <div className="font-bold text-base text-slate-900">हिन्दी</div>
              <div className="text-[11px] font-semibold text-slate-500 mt-0.5">हिन्दी में जारी रखें</div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                शुद्ध जैन सात्विक भोजन तेज़ डिलीवरी
              </div>
            </button>
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={closeLanguageModal}
              className="text-[11px] font-semibold text-slate-500 hover:text-brand-600 transition underline underline-offset-2"
            >
              {language === 'hi' ? 'हिन्दी में जारी रखें →' : 'Keep English & continue →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
