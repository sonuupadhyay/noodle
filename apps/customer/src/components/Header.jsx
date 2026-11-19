import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, Train, Phone, ShieldCheck, Heart, Globe } from 'lucide-react';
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

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-xs">
      {/* Top Banner Ribbon - Solid Sky Blue Brand Ribbon with Saffron/Gold Highlights */}
      <div className="bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0284C7] text-white text-[11px] py-1.5 px-4 text-center font-medium shadow-xs">
        <span className="font-extrabold mr-1.5 inline-flex items-center gap-1 text-amber-300">
          <span>🖐️</span>
          <span>卐 Ahimsa Paramo Dharma:</span>
        </span>
        <span>Strictly Pure Satvik Jain Food</span>
        <span className="text-amber-300 mx-1.5">•</span>
        <span>No Onion</span>
        <span className="text-amber-300 mx-1.5">•</span>
        <span>No Garlic</span>
        <span className="text-amber-300 mx-1.5">•</span>
        <span>Zero Root Vegetables</span>
        <span className="text-amber-300 mx-1.5">•</span>
        <span className="text-amber-200 font-bold">Delivered Hot at Your Train Seat</span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Brand Logo - Crisp Light Theme, Never Wraps */}
        <Link to="/" className="flex items-center space-x-2.5 sm:space-x-3 group shrink-0">
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-white border border-amber-400/80 shadow-xs p-1 flex items-center justify-center shrink-0 group-hover:border-[#0284C7] transition">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Official Logo" 
              className="h-full w-full object-contain" 
            />
          </div>
          <div className="hidden sm:flex flex-col justify-center">
            <div className="flex items-center gap-1.5 leading-none whitespace-nowrap">
              <span className="font-display font-black text-lg sm:text-xl text-[#0284C7] tracking-tight">
                Pavitra
              </span>
              <span className="font-display font-black text-lg sm:text-xl text-[#15803D] tracking-tight">
                Jain Meals
              </span>
            </div>
            <div className="mt-1 flex items-center">
              <span className="text-[9px] font-black tracking-widest uppercase text-sky-900 bg-sky-100/90 border border-sky-300/80 px-2 py-0.5 rounded-full whitespace-nowrap shadow-2xs">
                JAIN RAIL BHOJAN
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation - Clean, Unified, Professional Food Delivery Style */}
        <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2 text-xs font-bold">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              location.pathname === '/'
                ? 'text-[#0284C7] font-black bg-sky-50'
                : 'text-gray-700 hover:text-[#0284C7] hover:bg-gray-50'
            }`}
          >
            Home
          </Link>
          <Link
            to="/how-it-works"
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              location.pathname === '/how-it-works'
                ? 'text-[#0284C7] font-black bg-sky-50'
                : 'text-gray-700 hover:text-[#0284C7] hover:bg-gray-50'
            }`}
          >
            How It Works
          </Link>
          <Link
            to="/explore"
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              location.pathname === '/explore'
                ? 'text-[#15803D] font-black bg-emerald-50/80'
                : 'text-gray-700 hover:text-[#15803D] hover:bg-emerald-50/50'
            }`}
          >
            Explore Food
          </Link>
          <Link
            to="/jain-promise"
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              location.pathname === '/jain-promise'
                ? 'text-[#0284C7] font-black bg-sky-50'
                : 'text-gray-700 hover:text-[#0284C7] hover:bg-gray-50'
            }`}
          >
            Jain Food Promise
          </Link>
          <Link
            to="/about"
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              location.pathname === '/about'
                ? 'text-[#0284C7] font-black bg-sky-50'
                : 'text-gray-700 hover:text-[#0284C7] hover:bg-gray-50'
            }`}
          >
            About Us
          </Link>
          <Link
            to="/contact"
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              location.pathname === '/contact'
                ? 'text-[#0284C7] font-black bg-sky-50'
                : 'text-gray-700 hover:text-[#0284C7] hover:bg-gray-50'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 shrink-0">
          {/* Real-Time Language Switcher (EN / हिन्दी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-gray-100 border border-gray-200 rounded-full p-0.5 shadow-2xs"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={13} className={`ml-2 mr-1 text-gray-500 hidden sm:inline ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                language === 'en'
                  ? 'bg-[#0284C7] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#0284C7]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                language === 'hi'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#15803D]'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Cart Icon Button */}
          <Link
            to="/cart"
            className="relative p-2.5 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 transition shadow-2xs"
            title="Shopping Cart"
          >
            <ShoppingBag size={17} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#0284C7] text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-xs border-2 border-white">
                {cartCount}
              </span>
            )}
          </Link>

          {token ? (
            <div className="flex items-center space-x-2">
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold shadow-xs transition"
              >
                <User size={13} />
                <span>My Dashboard</span>
              </Link>
              <button
                onClick={handleLogout}
                className="text-xs font-semibold text-gray-500 hover:text-red-700 transition px-2 py-1"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center space-x-2">
              <Link
                to="/login"
                className="px-3 py-2 text-xs font-bold text-gray-700 hover:text-[#0284C7] transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-800 font-bold text-xs border border-gray-300 hover:border-gray-400 transition shadow-2xs"
              >
                Register
              </Link>
              <Link
                to="/explore"
                className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold shadow-xs hover:shadow transition flex items-center space-x-1.5 shrink-0"
              >
                <span>Order Food</span>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-gray-700 hover:text-[#0284C7]"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Tri-Color Bottom Stripe (Sky Blue - Gold - Satvik Emerald) */}
      <div className="h-[2px] w-full flex">
        <div className="h-full flex-1 bg-[#0284C7]" />
        <div className="h-full flex-1 bg-[#F59E0B]" />
        <div className="h-full flex-1 bg-[#15803D]" />
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 pt-2 pb-6 space-y-3 text-sm font-semibold">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#0284C7]">
            Home
          </Link>
          <Link to="/how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#15803D]">
            How It Works
          </Link>
          <Link to="/explore" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#15803D] font-bold">
            Explore Food
          </Link>
          <Link to="/jain-promise" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-amber-800">
            Jain Food Promise
          </Link>
          <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#0284C7]">
            About Us
          </Link>
          <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#0284C7]">
            Contact
          </Link>
          {token ? (
            <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#0284C7] font-bold">
              My Dashboard
            </Link>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 border border-sky-300 text-[#0284C7] rounded-xl font-bold text-xs"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 bg-amber-400 text-red-950 rounded-xl font-bold text-xs border border-amber-500"
              >
                Register
              </Link>
              <Link
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 bg-[#0284C7] text-white rounded-xl font-bold text-xs"
              >
                Order Food
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
