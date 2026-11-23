import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, Globe, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, isTranslating } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const token = localStorage.getItem('pjm_customer_token');
  const user = JSON.parse(localStorage.getItem('pjm_customer_user') || '{}');

  const fetchCartCount = async () => {
    if (!token) {
      setCartCount(0);
      return;
    }
    try {
      const res = await api.get('/customer/cart');
      if (res.success && res.data?.items) {
        setCartCount(res.data.items.reduce((sum, i) => sum + i.quantity, 0));
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchCartCount();
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('pjm_customer_token');
    localStorage.removeItem('pjm_customer_user');
    navigate('/');
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/explore', label: 'Explore Food' },
    { to: '/jain-promise', label: 'Jain Food Promise' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] transition-all">
      {/* Top Banner Ribbon - Qureo Midnight Deep Bar with Saffron/Cyan Accents */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white text-[11px] py-1.5 px-4 text-center font-medium border-b border-slate-800/80 tracking-tight">
        <div className="max-w-7xl mx-auto flex items-center justify-center flex-wrap gap-x-2 gap-y-0.5">
          <span className="font-extrabold inline-flex items-center gap-1 text-amber-400">
            <span>🖐️</span>
            <span>卐 Ahimsa Paramo Dharma:</span>
          </span>
          <span className="text-slate-200">Strictly Pure Satvik Jain Food</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-300">No Onion</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-300">No Garlic</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-300">Zero Root Vegetables</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-cyan-400 font-bold">Delivered Hot at Train Berth</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Brand Logo - Crisp Modern Display */}
        <Link to="/" className="flex items-center space-x-3 group shrink-0">
          <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-white border border-slate-200 shadow-xs p-1 flex items-center justify-center shrink-0 group-hover:border-brand-500 transition duration-200">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Official Logo" 
              className="h-full w-full object-contain rounded-xl" 
            />
          </div>
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-1.5 leading-none whitespace-nowrap">
              <span className="font-display font-black text-lg sm:text-xl text-slate-900 tracking-tight">
                Pavitra
              </span>
              <span className="font-display font-black text-lg sm:text-xl text-brand-600 tracking-tight">
                Jain Meals
              </span>
            </div>
            <div className="mt-1 flex items-center">
              <span className="text-[9px] font-mono font-bold tracking-widest uppercase text-brand-700 bg-brand-50 border border-brand-200/70 px-2 py-0.5 rounded-full whitespace-nowrap">
                JAIN RAIL BHOJAN
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation - Qureo Pill Styling */}
        <nav className="hidden lg:flex items-center space-x-1 font-medium">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3.5 py-1.5 rounded-full text-[13px] whitespace-nowrap transition duration-150 ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-bold border border-brand-200/80 shadow-2xs'
                    : 'text-slate-600 hover:text-brand-600 hover:bg-slate-100/70 font-semibold'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
          {/* Real-Time Language Switcher Pill */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-slate-100/80 border border-slate-200/80 rounded-full p-0.5 shadow-2xs"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={13} className={`ml-2 mr-1 text-slate-400 hidden sm:inline ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition duration-150 ${
                language === 'en'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-brand-600'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition duration-150 ${
                language === 'hi'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-emerald-700'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Cart Icon Button */}
          <Link
            to="/cart"
            className="relative p-2.5 rounded-full bg-slate-100/80 hover:bg-slate-200/80 text-slate-700 hover:text-brand-600 border border-slate-200/80 transition duration-150 shadow-2xs"
            title="Shopping Cart"
          >
            <ShoppingBag size={17} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-600 text-white text-[10px] font-mono font-bold rounded-full flex items-center justify-center shadow-xs border-2 border-white">
                {cartCount}
              </span>
            )}
          </Link>

          {token ? (
            <div className="flex items-center space-x-2">
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all duration-150"
              >
                <User size={13} />
                <span>My Dashboard</span>
              </Link>
              <button
                onClick={handleLogout}
                className="text-xs font-semibold text-slate-500 hover:text-red-600 transition px-2 py-1"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center space-x-2">
              <Link
                to="/login"
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-brand-600 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-full bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs border border-slate-200 hover:border-slate-300 transition shadow-2xs"
              >
                Register
              </Link>
              <Link
                to="/explore"
                className="px-4.5 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all duration-150 flex items-center space-x-1.5 shrink-0"
              >
                <span>Order Food</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:text-brand-600 hover:bg-slate-100 transition"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Sleek Gradient Accent Line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-brand-600 via-qureoTeal-500 to-amber-400 opacity-90" />

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white/95 backdrop-blur-2xl border-b border-slate-200 px-5 pt-3 pb-6 space-y-2.5 text-sm font-semibold shadow-xl animate-fadeIn">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-bold border border-brand-200/60'
                    : 'text-slate-700 hover:text-brand-600 hover:bg-slate-50'
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {token ? (
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-center mt-3"
            >
              My Dashboard
            </Link>
          ) : (
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 border border-slate-200 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-50 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-slate-800 transition"
                >
                  Register
                </Link>
              </div>
              <Link
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs shadow-md transition"
              >
                Order Pure Jain Food Now
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
