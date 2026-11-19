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
      {/* Top Banner Ribbon - Solid Premium Brand Crimson with Saffron/Gold Highlights */}
      <div className="bg-[#C62828] text-white text-[11px] py-1.5 px-4 text-center font-medium shadow-xs">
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo - Crisp Light Theme with Warm Golden Border */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-white border-2 border-amber-400 shadow-xs p-1 flex items-center justify-center shrink-0 group-hover:border-[#C62828] transition">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Official Logo" 
              className="h-full w-full object-contain" 
            />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-display font-black text-xl sm:text-2xl text-[#C62828] tracking-tight">
                Pavitra
              </span>
              <span className="font-display font-black text-xl sm:text-2xl text-[#15803D] tracking-tight">
                Jain Meals
              </span>
            </div>
            <div className="mt-1">
              <span className="text-[10px] font-black text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full tracking-wider uppercase inline-block shadow-2xs">
                JAIN RAIL BHOJAN
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation - Colorful Food Delivery Style */}
        <nav className="hidden lg:flex items-center space-x-2 text-xs font-bold">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-full transition ${
              location.pathname === '/'
                ? 'bg-red-50 text-[#C62828] font-black border border-red-200 shadow-2xs'
                : 'text-gray-700 hover:text-[#C62828] hover:bg-red-50/70'
            }`}
          >
            Home
          </Link>
          <Link
            to="/how-it-works"
            className={`px-3 py-1.5 rounded-full transition ${
              location.pathname === '/how-it-works'
                ? 'bg-emerald-50 text-[#15803D] font-black border border-emerald-200 shadow-2xs'
                : 'text-gray-700 hover:text-[#15803D] hover:bg-emerald-50/70'
            }`}
          >
            How It Works
          </Link>
          <Link
            to="/explore"
            className={`px-3.5 py-1.5 rounded-full transition flex items-center gap-1.5 ${
              location.pathname === '/explore'
                ? 'bg-[#15803D] text-white font-black shadow-xs'
                : 'text-emerald-800 bg-emerald-50 border border-emerald-200/90 hover:bg-emerald-100 font-extrabold shadow-2xs'
            }`}
          >
            <span>🍛</span>
            <span>Explore Food</span>
          </Link>
          <Link
            to="/jain-promise"
            className={`px-3 py-1.5 rounded-full transition ${
              location.pathname === '/jain-promise'
                ? 'bg-amber-50 text-amber-900 font-black border border-amber-300 shadow-2xs'
                : 'text-gray-700 hover:text-amber-900 hover:bg-amber-50/70'
            }`}
          >
            Jain Food Promise
          </Link>
          <Link
            to="/about"
            className={`px-3 py-1.5 rounded-full transition ${
              location.pathname === '/about'
                ? 'bg-red-50 text-[#C62828] font-black border border-red-200 shadow-2xs'
                : 'text-gray-700 hover:text-[#C62828] hover:bg-red-50/70'
            }`}
          >
            About Us
          </Link>
          <Link
            to="/contact"
            className={`px-3 py-1.5 rounded-full transition ${
              location.pathname === '/contact'
                ? 'bg-red-50 text-[#C62828] font-black border border-red-200 shadow-2xs'
                : 'text-gray-700 hover:text-[#C62828] hover:bg-red-50/70'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Right Action Buttons - Colorful Food Delivery Style */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Real-Time Language Switcher (EN / हिन्दी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-amber-50/70 border border-amber-300 rounded-full p-0.5 shadow-2xs"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={13} className={`ml-2 mr-1 text-amber-700 hidden sm:inline ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                language === 'en'
                  ? 'bg-[#C62828] text-white shadow-xs'
                  : 'text-gray-700 hover:text-[#C62828]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                language === 'hi'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-gray-700 hover:text-[#15803D]'
              }`}
            >
              हिन्दी
            </button>
          </div>

          <Link
            to="/cart"
            className="relative p-2.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition shadow-2xs"
            title="Shopping Cart"
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#C62828] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center shadow-xs border border-white">
                {cartCount}
              </span>
            )}
          </Link>

          {token ? (
            <div className="flex items-center space-x-2">
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#C62828] hover:bg-[#B71C1C] text-white text-xs font-bold shadow-xs transition"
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
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#C62828] hover:bg-red-50 border border-red-200 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-red-950 font-black text-xs border border-amber-500 transition shadow-2xs"
              >
                Register
              </Link>
              <Link
                to="/explore"
                className="px-5 py-2 rounded-xl bg-[#C62828] hover:bg-[#B71C1C] text-white text-xs font-bold shadow-xs hover:shadow transition flex items-center space-x-1 border border-red-700"
              >
                <span>Order Food</span>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-gray-700 hover:text-[#C62828]"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Tri-Color Bottom Stripe (Crimson - Gold - Satvik Emerald) */}
      <div className="h-[3px] w-full flex">
        <div className="h-full flex-1 bg-[#C62828]" />
        <div className="h-full flex-1 bg-[#F59E0B]" />
        <div className="h-full flex-1 bg-[#15803D]" />
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 pt-2 pb-6 space-y-3 text-sm font-semibold">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#C62828]">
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
          <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#C62828]">
            About Us
          </Link>
          <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-[#C62828]">
            Contact
          </Link>
          {token ? (
            <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-[#C62828] font-bold">
              My Dashboard
            </Link>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 border border-red-300 text-[#C62828] rounded-xl font-bold text-xs"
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
                className="w-full text-center py-2 bg-[#C62828] text-white rounded-xl font-bold text-xs"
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
