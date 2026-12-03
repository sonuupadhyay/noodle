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
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#F1D9DC] transition-all w-full">
      <div className="w-full max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-5 xl:px-8 h-16 sm:h-20 flex items-center justify-between gap-1.5 lg:gap-2 xl:gap-4 min-w-0">
        {/* Brand Logo - Pavitra Jain Meals */}
        <Link to="/" className="flex items-center space-x-2 sm:space-x-2.5 xl:space-x-3 group shrink-0 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 xl:h-11 xl:w-11 rounded-xl sm:rounded-2xl bg-white border border-[#F1D9DC] shadow-xs p-1 flex items-center justify-center shrink-0 group-hover:border-[#C94C5A] transition duration-200 overflow-hidden">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Official Logo" 
              className="h-full w-full object-contain rounded-lg sm:rounded-xl" 
            />
          </div>
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-1 sm:gap-1.5 leading-none">
              <span className="font-display font-black text-base sm:text-lg xl:text-xl text-[#24151A] tracking-tight">
                Pavitra
              </span>
              <span className="font-display font-black text-base sm:text-lg xl:text-xl text-[#8F2638] tracking-tight">
                Jain Meals
              </span>
            </div>
            <span className="hidden xl:block text-[9.5px] font-medium tracking-normal text-[#94858A] mt-0.5 sm:mt-1 truncate">
              {t('Purely to Pure • Jain Rail Bhojan')}
            </span>
          </div>
        </Link>

        {/* Center Desktop Navigation */}
        <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1 2xl:space-x-1.5 text-[11.5px] xl:text-[13px] 2xl:text-[14px] font-medium text-[#66565A] shrink min-w-0 whitespace-nowrap">
          <Link
            to="/"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
              location.pathname === '/'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="whitespace-nowrap">{t('Home')}</span>
          </Link>

          <Link
            to="/how-it-works"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
              location.pathname === '/how-it-works'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="whitespace-nowrap">{t('How It Works')}</span>
          </Link>

          <Link
            to="/jain-promise"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
              location.pathname === '/jain-promise'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="whitespace-nowrap">
              <span className="inline lg:hidden xl:inline">{t('Jain Food Promise')}</span>
              <span className="hidden lg:inline xl:hidden">{t('Jain Promise')}</span>
            </span>
          </Link>

          <Link
            to="/explore"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
              location.pathname === '/explore'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="whitespace-nowrap">{t('Explore Menu')}</span>
          </Link>

          <Link
            to="/railway"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 flex items-center space-x-1.5 ${
              location.pathname === '/railway' || location.pathname === '/track' || location.pathname === '/pnr'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-bold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="whitespace-nowrap">{t('Live Train & PNR')}</span>
          </Link>

          <Link
            to="/about"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
              location.pathname === '/about'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="whitespace-nowrap">{t('About Us')}</span>
          </Link>

          {/* For Partner Dropdown */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setPartnerDropdownOpen(!partnerDropdownOpen)}
              onMouseEnter={() => setPartnerDropdownOpen(true)}
              className="flex items-center gap-1 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3] transition duration-200"
            >
              <span className="whitespace-nowrap">{t('For Partner')}</span>
              <ChevronDown size={14} className={`shrink-0 transition-transform duration-200 ${partnerDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {partnerDropdownOpen && (
              <div 
                onMouseLeave={() => setPartnerDropdownOpen(false)}
                className="absolute top-full left-0 mt-1 w-56 bg-white rounded-2xl shadow-card border border-[#F1D9DC] py-2 z-50 animate-fadeIn"
              >
                <Link
                  to="/partners"
                  onClick={() => setPartnerDropdownOpen(false)}
                  className="block px-4 py-2.5 text-xs text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#8F2638] font-semibold transition"
                >
                  {t('Verified Kitchen Partners')}
                </Link>
                <Link
                  to="/become-vendor"
                  onClick={() => setPartnerDropdownOpen(false)}
                  className="block px-4 py-2.5 text-xs text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#8F2638] font-semibold transition"
                >
                  {t('Become a Food Partner')}
                </Link>
                <Link
                  to="/become-delivery-partner"
                  onClick={() => setPartnerDropdownOpen(false)}
                  className="block px-4 py-2.5 text-xs text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#8F2638] font-semibold transition"
                >
                  {t('Become a Delivery Partner')}
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/contact"
            className={`px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
              location.pathname === '/contact'
                ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
                : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="whitespace-nowrap">{t('Contact')}</span>
          </Link>
        </nav>

        {/* Right Desktop Actions - Language Switcher, Cart, Register & Premium Red Login Button */}
        <div className="flex items-center space-x-1 sm:space-x-2 xl:space-x-3 shrink-0 min-w-fit">
          {/* Real-Time Language Switcher (EN / हिंदी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-white border border-[#EBD0D4] rounded-full p-0.5 shadow-2xs text-[10px] sm:text-[11px] font-bold shrink-0"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={12} className={`ml-1.5 sm:ml-2 mr-1 text-[#8F2638] ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-1.5 sm:px-2 xl:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all duration-200 ${
                language === 'en'
                  ? 'bg-[#C94C5A] text-white shadow-2xs'
                  : 'text-[#66565A] hover:text-[#24151A]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-1.5 sm:px-2 xl:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all duration-200 ${
                language === 'hi'
                  ? 'bg-[#C94C5A] text-white shadow-2xs'
                  : 'text-[#66565A] hover:text-[#24151A]'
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
                className="relative p-1.5 sm:p-2 rounded-full hover:bg-[#FCE8E8] text-[#24151A] transition shrink-0"
                title="Open Train Cart"
              >
                <ShoppingBag size={18} />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-[#C94C5A] text-white text-[9.5px] font-mono font-bold rounded-full flex items-center justify-center px-1 shadow-xs">
                    {itemCount}
                  </span>
                )}
              </button>
              <Link
                to="/dashboard"
                className="inline-flex items-center space-x-1 sm:space-x-1.5 px-3 sm:px-3.5 xl:px-4 py-1.5 sm:py-2 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white text-[11px] sm:text-xs font-bold shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-200 shrink-0 whitespace-nowrap"
              >
                <User size={13} className="shrink-0" />
                <span className="whitespace-nowrap">{t('Dashboard')}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex text-[11px] sm:text-xs font-semibold text-[#66565A] hover:text-[#8F2638] transition px-1.5 sm:px-2 py-1 shrink-0 whitespace-nowrap"
              >
                {t('Logout')}
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 sm:space-x-2 xl:space-x-4 shrink-0">
              <button
                type="button"
                onClick={openDrawer}
                className="relative p-1.5 sm:p-2 rounded-full hover:bg-[#FCE8E8] text-[#24151A] transition shrink-0"
                title="Open Train Cart"
              >
                <ShoppingBag size={18} />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-[#C94C5A] text-white text-[9.5px] font-mono font-bold rounded-full flex items-center justify-center px-1 shadow-xs">
                    {itemCount}
                  </span>
                )}
              </button>
              <Link
                to="/register"
                className="hidden sm:inline-flex text-xs xl:text-[14px] font-medium text-[#66565A] hover:text-[#8F2638] transition whitespace-nowrap shrink-0 px-1 xl:px-2"
              >
                {t('Register')}
              </Link>
              <Link
                to="/login"
                className="inline-flex px-3.5 sm:px-4 xl:px-6 py-1.5 sm:py-2 xl:py-2.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs xl:text-[14px] font-semibold shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {t('Login')}
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 sm:p-2 rounded-xl text-[#24151A] hover:text-[#8F2638] hover:bg-[#FCE8E8] transition shrink-0"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-[#F1D9DC] px-5 pt-3 pb-6 space-y-2.5 text-sm font-semibold shadow-card animate-fadeIn">
          {/* Mobile Language Switcher */}
          <div className="pb-3 border-b border-[#F1D9DC] flex items-center justify-between">
            <span className="text-xs text-[#66565A] font-medium flex items-center gap-1.5">
              <Globe size={14} className="text-[#8F2638]" />
              Language / भाषा
            </span>
            <div
              data-no-translate="true"
              className="inline-flex items-center bg-[#FFF3F3] border border-[#EBD0D4] rounded-full p-0.5"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  language === 'en'
                    ? 'bg-[#C94C5A] text-white shadow-xs'
                    : 'text-[#66565A] hover:text-[#24151A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  language === 'hi'
                    ? 'bg-[#C94C5A] text-white shadow-xs'
                    : 'text-[#66565A] hover:text-[#24151A]'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl bg-[#FCE8E8] text-[#8F2638] font-bold"
          >
            {t('Home')}
          </Link>
          <Link
            to="/how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#24151A]"
          >
            {t('How It Works')}
          </Link>
          <Link
            to="/explore"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#24151A]"
          >
            {t('Explore Food')}
          </Link>
          <Link
            to="/railway"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#8F2638] font-bold bg-[#FFF3F3]"
          >
            {t('Live Train & PNR')}
          </Link>
          <Link
            to="/jain-promise"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#24151A]"
          >
            {t('Jain Food Promise')}
          </Link>
          <Link
            to="/partners"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#24151A]"
          >
            {t('Food Partners')}
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-4 py-2.5 rounded-xl text-[#66565A] hover:bg-[#FFF3F3] hover:text-[#24151A]"
          >
            {t('Contact')}
          </Link>

          {token ? (
            <div className="pt-3 border-t border-[#F1D9DC] flex flex-col gap-2">
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-2.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-center transition"
              >
                {t('My Dashboard')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full text-center py-2.5 border border-[#F1D9DC] bg-[#FCE8E8] text-[#8F2638] rounded-xl font-bold text-xs hover:bg-[#F8D7DA] transition"
              >
                {t('Logout')}
              </button>
            </div>
          ) : (
            <div className="pt-3 border-t border-[#F1D9DC] flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 border border-[#F1D9DC] bg-[#FCE8E8] text-[#8F2638] rounded-xl font-bold text-xs hover:bg-[#F8D7DA] transition"
                >
                  {t('Register')}
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 bg-[#C94C5A] text-white rounded-xl font-bold text-xs hover:bg-[#A93647] transition"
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
