import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, Globe, ChevronDown, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const { itemCount, openDrawer } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [partnerDropdownOpen, setPartnerDropdownOpen] = useState(false);

  const token = localStorage.getItem('pjm_customer_token');
  const user = JSON.parse(localStorage.getItem('pjm_customer_user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('pjm_customer_token');
    localStorage.removeItem('pjm_customer_user');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 transition-all w-full">
      <div className="w-full max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-5 xl:px-8 h-16 sm:h-20 flex items-center justify-between gap-1.5 lg:gap-2 xl:gap-4 min-w-0">
        {/* Brand Logo - Pavitra Jain Meals with Qureo's Modern Box Styling */}
        <Link to="/" className="flex items-center space-x-2 sm:space-x-2.5 xl:space-x-3 group shrink-0 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 xl:h-11 xl:w-11 rounded-xl sm:rounded-2xl bg-white border border-slate-200/80 shadow-xs p-1 flex items-center justify-center shrink-0 group-hover:border-[#1d4ed8] transition duration-200 overflow-hidden">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Official Logo" 
              className="h-full w-full object-contain rounded-lg sm:rounded-xl" 
            />
          </div>
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-1 sm:gap-1.5 leading-none">
              <span className="font-display font-black text-base sm:text-lg xl:text-xl text-slate-900 tracking-tight">
                Pavitra
              </span>
              <span className="font-display font-black text-base sm:text-lg xl:text-xl text-[#1d4ed8] tracking-tight">
                Jain Meals
              </span>
            </div>
            <span className="hidden xl:block text-[9.5px] font-medium tracking-normal text-slate-400 mt-0.5 sm:mt-1 truncate">
              {t('Purely to Pure • Jain Rail Bhojan')}
            </span>
          </div>
        </Link>

        {/* Center Desktop Navigation - Exact Qureo Pill Styling */}
        <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1 2xl:space-x-1.5 text-[11.5px] xl:text-[13px] 2xl:text-[14px] font-medium text-slate-600 shrink min-w-0 whitespace-nowrap">
          <Link
            to="/"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 ${
              location.pathname === '/'
                ? 'bg-[#edf5fd] text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="whitespace-nowrap">{t('Home')}</span>
          </Link>

          <Link
            to="/how-it-works"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 ${
              location.pathname === '/how-it-works'
                ? 'bg-[#edf5fd] text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="whitespace-nowrap">{t('How It Works')}</span>
          </Link>

          <Link
            to="/jain-promise"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 ${
              location.pathname === '/jain-promise'
                ? 'bg-[#edf5fd] text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="whitespace-nowrap">
              <span className="inline lg:hidden xl:inline">{t('Jain Food Promise')}</span>
              <span className="hidden lg:inline xl:hidden">{t('Jain Promise')}</span>
            </span>
          </Link>

          <Link
            to="/explore"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 ${
              location.pathname === '/explore'
                ? 'bg-[#edf5fd] text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="whitespace-nowrap">{t('Explore Menu')}</span>
          </Link>

          <Link
            to="/railway"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 flex items-center space-x-1.5 ${
              location.pathname === '/railway' || location.pathname === '/track' || location.pathname === '/pnr'
                ? 'bg-[#edf5fd] text-[#1d4ed8] font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="whitespace-nowrap">{t('Live Train & PNR')}</span>
          </Link>

          <Link
            to="/about"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 ${
              location.pathname === '/about'
                ? 'bg-[#edf5fd] text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="whitespace-nowrap">{t('About Us')}</span>
          </Link>

          {/* For Partner Dropdown (Matching Qureo's "For Partner v") */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setPartnerDropdownOpen(!partnerDropdownOpen)}
              onMouseEnter={() => setPartnerDropdownOpen(true)}
              className="flex items-center gap-1 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition duration-150"
            >
              <span className="whitespace-nowrap">{t('For Partner')}</span>
              <ChevronDown size={14} className={`shrink-0 transition-transform duration-200 ${partnerDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {partnerDropdownOpen && (
              <div 
                onMouseLeave={() => setPartnerDropdownOpen(false)}
                className="absolute top-full left-0 mt-1 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-fadeIn"
              >
                <Link
                  to="/partners"
                  onClick={() => setPartnerDropdownOpen(false)}
                  className="block px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 hover:text-[#1d4ed8] font-semibold"
                >
                  {t('Verified Kitchen Partners')}
                </Link>
                <Link
                  to="/become-vendor"
                  onClick={() => setPartnerDropdownOpen(false)}
                  className="block px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 hover:text-[#1d4ed8] font-semibold"
                >
                  {t('Become a Food Partner')}
                </Link>
                <Link
                  to="/become-delivery-partner"
                  onClick={() => setPartnerDropdownOpen(false)}
                  className="block px-4 py-2.5 text-xs text-slate-700 hover:bg-slate-50 hover:text-[#1d4ed8] font-semibold"
                >
                  {t('Become a Delivery Partner')}
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/contact"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-150 ${
              location.pathname === '/contact'
                ? 'bg-[#edf5fd] text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="whitespace-nowrap">{t('Contact')}</span>
          </Link>
        </nav>

        {/* Right Desktop Actions - Language Switcher, Cart, Register & Blue Login Button */}
        <div className="flex items-center space-x-1 sm:space-x-2 xl:space-x-3 shrink-0 min-w-fit">
          {/* Real-Time Language Switcher (EN / हिंदी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-white border border-slate-200/90 rounded-full p-0.5 shadow-2xs text-[10px] sm:text-[11px] font-bold shrink-0"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={12} className={`ml-1.5 sm:ml-2 mr-1 text-[#1d4ed8] ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-1.5 sm:px-2 xl:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all duration-150 ${
                language === 'en'
                  ? 'bg-[#1d4ed8] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-1.5 sm:px-2 xl:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all duration-150 ${
                language === 'hi'
                  ? 'bg-[#1d4ed8] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिंदी
            </button>
          </div>

          {token ? (
            <div className="flex items-center space-x-1 sm:space-x-1.5 xl:space-x-2 shrink-0">
              <button
                type="button"
                onClick={openDrawer}
                className="relative p-1.5 sm:p-2 rounded-full hover:bg-slate-100 text-slate-700 transition shrink-0"
                title="Open Train Cart"
              >
                <ShoppingBag size={18} />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-[#1d4ed8] text-white text-[9.5px] font-mono font-bold rounded-full flex items-center justify-center px-1 shadow-xs">
                    {itemCount}
                  </span>
                )}
              </button>
              <Link
                to="/dashboard"
                className="inline-flex items-center space-x-1 sm:space-x-1.5 px-3 sm:px-3.5 xl:px-4 py-1.5 sm:py-2 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[11px] sm:text-xs font-bold shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-150 shrink-0 whitespace-nowrap"
              >
                <User size={13} className="shrink-0" />
                <span className="whitespace-nowrap">{t('Dashboard')}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex text-[11px] sm:text-xs font-semibold text-slate-500 hover:text-red-600 transition px-1.5 sm:px-2 py-1 shrink-0 whitespace-nowrap"
              >
                {t('Logout')}
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 sm:space-x-2 xl:space-x-4 shrink-0">
              <button
                type="button"
                onClick={openDrawer}
                className="relative p-1.5 sm:p-2 rounded-full hover:bg-slate-100 text-slate-700 transition shrink-0"
                title="Open Train Cart"
              >
                <ShoppingBag size={18} />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-[#1d4ed8] text-white text-[9.5px] font-mono font-bold rounded-full flex items-center justify-center px-1 shadow-xs">
                    {itemCount}
                  </span>
                )}
              </button>
              <Link
                to="/register"
                className="hidden sm:inline-flex text-xs xl:text-[14px] font-medium text-slate-700 hover:text-slate-950 transition whitespace-nowrap shrink-0 px-1 xl:px-2"
              >
                {t('Register')}
              </Link>
              <Link
                to="/login"
                className="inline-flex px-3.5 sm:px-4 xl:px-6 py-1.5 sm:py-2 xl:py-2.5 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs xl:text-[14px] font-medium shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-150 whitespace-nowrap shrink-0"
              >
                {t('Login')}
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 sm:p-2 rounded-xl text-slate-700 hover:text-[#1e45b2] hover:bg-slate-100 transition shrink-0"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-5 pt-3 pb-6 space-y-2.5 text-sm font-semibold shadow-xl animate-fadeIn">
          {/* Mobile Language Switcher */}
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <Globe size={14} className="text-[#1d4ed8]" />
              Language / भाषा
            </span>
            <div
              data-no-translate="true"
              className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-full p-0.5"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  language === 'en'
                    ? 'bg-[#1d4ed8] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  language === 'hi'
                    ? 'bg-[#1d4ed8] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl bg-[#edf5fd] text-slate-900 font-bold"
          >
            {t('Home')}
          </Link>
          <Link
            to="/how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-50"
          >
            {t('How It Works')}
          </Link>
          <Link
            to="/explore"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-50"
          >
            {t('Explore Food')}
          </Link>
          <Link
            to="/railway"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#1d4ed8] font-bold bg-sky-50/50"
          >
            {t('Live Train & PNR')}
          </Link>
          <Link
            to="/jain-promise"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-50"
          >
            {t('Jain Food Promise')}
          </Link>
          <Link
            to="/partners"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-50"
          >
            {t('Food Partners')}
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-50"
          >
            {t('Contact')}
          </Link>

          {token ? (
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-2.5 rounded-xl bg-[#1d4ed8] text-white font-bold text-center"
              >
                {t('My Dashboard')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full text-center py-2.5 border border-red-200 text-red-600 rounded-xl font-bold text-xs hover:bg-red-50 transition"
              >
                {t('Logout')}
              </button>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 border border-slate-200 text-slate-800 rounded-xl font-bold text-xs hover:bg-slate-50 transition"
                >
                  {t('Register')}
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 bg-[#1e45b2] text-white rounded-xl font-bold text-xs hover:bg-[#16358c] transition"
                >
                  {t('Login')}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
