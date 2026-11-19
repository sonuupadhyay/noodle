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
      {/* Top Banner Ribbon - Solid Premium Brand Crimson (Clean, no gradient fading) */}
      <div className="bg-[#C62828] text-white text-[11px] py-2 px-4 text-center font-medium shadow-xs">
        <span className="font-extrabold mr-1.5 inline-flex items-center gap-1 text-white">
          <span>🖐️</span>
          <span>卐 Ahimsa Paramo Dharma:</span>
        </span>
        Strictly Pure Satvik Jain Food • No Onion • No Garlic • Zero Root Vegetables • Delivered Hot at Your Train Seat
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo - Crisp Light Theme with Clean Border */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-white border border-gray-200 shadow-xs p-1 flex items-center justify-center shrink-0 group-hover:border-[#C62828] transition">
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
            <div className="flex items-center space-x-1.5 mt-1">
              <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase">
                JAIN RAIL BHOJAN
              </span>
              <span className="text-[10px] text-gray-400 font-medium hidden md:inline">
                • 100% Satvik Train Delivery
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation - Clean Crisp Food Delivery Style */}
        <nav className="hidden lg:flex items-center space-x-6 text-xs font-bold text-gray-700">
          <Link to="/" className={`hover:text-[#C62828] transition ${location.pathname === '/' ? 'text-[#C62828] font-black' : ''}`}>
            Home
          </Link>
          <Link to="/how-it-works" className={`hover:text-[#C62828] transition ${location.pathname === '/how-it-works' ? 'text-[#C62828] font-black' : ''}`}>
            How It Works
          </Link>
          <Link to="/explore" className={`hover:text-[#C62828] transition ${location.pathname === '/explore' ? 'text-[#C62828] font-black' : ''}`}>
            Explore Food
          </Link>
          <Link to="/jain-promise" className={`hover:text-[#C62828] transition ${location.pathname === '/jain-promise' ? 'text-[#C62828] font-black' : ''}`}>
            Jain Food Promise
          </Link>
          <Link to="/about" className={`hover:text-[#C62828] transition ${location.pathname === '/about' ? 'text-[#C62828] font-black' : ''}`}>
            About Us
          </Link>
          <Link to="/contact" className={`hover:text-[#C62828] transition ${location.pathname === '/contact' ? 'text-[#C62828] font-black' : ''}`}>
            Contact
          </Link>
        </nav>

        {/* Right Action Buttons - Zomato / Swiggy Style Solid Colors */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Real-Time Language Switcher (EN / हिन्दी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-gray-100 border border-gray-200 rounded-full p-0.5"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={13} className={`ml-2 mr-1 text-gray-500 hidden sm:inline ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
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
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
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
            className="relative p-2.5 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 transition shadow-2xs"
            title="Shopping Cart"
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#C62828] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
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
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-gray-700 hover:text-[#C62828] hover:bg-gray-50 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-800 font-bold text-xs border border-gray-300 transition shadow-2xs"
              >
                Register
              </Link>
              <Link
                to="/explore"
                className="px-5 py-2 rounded-xl bg-[#C62828] hover:bg-[#B71C1C] text-white text-xs font-bold shadow-xs hover:shadow transition flex items-center space-x-1"
              >
                <span>Order Food</span>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-gray-600 hover:text-maroon"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 pt-2 pb-6 space-y-3 text-sm font-semibold">
          <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-maroon">
            Home
          </Link>
          <Link to="/how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-maroon">
            How It Works
          </Link>
          <Link to="/explore" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-maroon">
            Explore Food
          </Link>
          <Link to="/jain-promise" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-maroon">
            Jain Food Promise
          </Link>
          <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-maroon">
            About Us
          </Link>
          <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-gray-800 hover:text-maroon">
            Contact
          </Link>
          {token ? (
            <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-maroon font-bold">
              My Dashboard
            </Link>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 border border-maroon text-maroon rounded-xl font-bold text-xs"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 bg-saffron text-maroon rounded-xl font-bold text-xs"
              >
                Register
              </Link>
              <Link
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 bg-maroon text-white rounded-xl font-bold text-xs"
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
