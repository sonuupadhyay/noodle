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
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-saffron/20 shadow-sm">
      {/* Top Banner Ribbon */}
      <div className="bg-gradient-to-r from-maroon via-maroon-dark to-maroon text-white text-[11px] py-1.5 px-4 text-center font-medium">
        <span className="text-saffron font-bold mr-1.5">卐 Ahimsa Paramo Dharma:</span>
        Strictly Pure Satvik Jain Food • No Onion • No Garlic • Zero Root Vegetables • Delivered at Your Train Seat
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center space-x-3 group">
          <img 
            src="/logo.jpg" 
            alt="Jain Rail Bhojan Logo" 
            className="h-14 sm:h-16 w-auto object-contain rounded-xl shadow-md border border-saffron/30 group-hover:scale-105 transition duration-200" 
          />
          <div className="hidden sm:block">
            <span className="font-display font-bold text-xl text-maroon tracking-wide block leading-tight">
              Jain Rail Bhojan
            </span>
            <span className="text-[10px] text-saffron-dark font-semibold tracking-wider uppercase block">
              Pavitra Jain Meals • Train Delivery
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center space-x-6 text-xs font-semibold text-gray-700">
          <Link to="/" className={`hover:text-maroon transition ${location.pathname === '/' ? 'text-maroon font-bold' : ''}`}>
            Home
          </Link>
          <Link to="/how-it-works" className={`hover:text-maroon transition ${location.pathname === '/how-it-works' ? 'text-maroon font-bold' : ''}`}>
            How It Works
          </Link>
          <Link to="/explore" className={`hover:text-maroon transition ${location.pathname === '/explore' ? 'text-maroon font-bold' : ''}`}>
            Explore Food
          </Link>
          <Link to="/jain-promise" className={`hover:text-maroon transition ${location.pathname === '/jain-promise' ? 'text-maroon font-bold' : ''}`}>
            Jain Food Promise
          </Link>
          <Link to="/about" className={`hover:text-maroon transition ${location.pathname === '/about' ? 'text-maroon font-bold' : ''}`}>
            About Us
          </Link>
          <Link to="/contact" className={`hover:text-maroon transition ${location.pathname === '/contact' ? 'text-maroon font-bold' : ''}`}>
            Contact
          </Link>
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Real-Time Language Switcher (EN / हिन्दी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-cream border border-saffron/50 rounded-full p-0.5 shadow-sm"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={13} className={`ml-2 mr-1 text-maroon hidden sm:inline ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                language === 'en'
                  ? 'bg-maroon text-white shadow-sm'
                  : 'text-maroon/80 hover:text-maroon'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                language === 'hi'
                  ? 'bg-maroon text-white shadow-sm'
                  : 'text-maroon/80 hover:text-maroon'
              }`}
            >
              हिन्दी
            </button>
          </div>

          <Link
            to="/cart"
            className="relative p-2.5 rounded-full bg-cream hover:bg-saffron/20 text-maroon transition"
            title="Shopping Cart"
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-maroon text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                {cartCount}
              </span>
            )}
          </Link>

          {token ? (
            <div className="flex items-center space-x-2">
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-maroon text-white text-xs font-bold shadow hover:bg-maroon-dark transition"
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
                className="px-3.5 py-2 rounded-xl border border-maroon text-maroon hover:bg-cream text-xs font-bold transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl bg-saffron text-maroon font-bold text-xs shadow hover:bg-saffron-dark transition"
              >
                Register
              </Link>
              <Link
                to="/explore"
                className="px-4 py-2 rounded-xl bg-maroon text-white text-xs font-bold shadow hover:bg-maroon-dark transition"
              >
                Order Food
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
