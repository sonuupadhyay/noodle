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
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b-2 border-amber-400/30 shadow-md">
      {/* Top Banner Ribbon - Red to Emerald gradient matching the dual-tone logo ribbon */}
      <div className="bg-gradient-to-r from-[#7B0813] via-[#8B0000] to-[#0A5326] text-white text-[11px] py-1.5 px-4 text-center font-medium border-b border-amber-400/40 shadow-xs">
        <span className="text-amber-300 font-extrabold mr-1.5 inline-flex items-center gap-1">
          <span>🖐️</span>
          <span>卐 Ahimsa Paramo Dharma:</span>
        </span>
        Strictly Pure Satvik Jain Food • No Onion • No Garlic • Zero Root Vegetables • Delivered Hot at Your Train Seat
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo - Styled with the ornate gold border from Image 2 */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="relative p-1 rounded-2xl bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 shadow-md group-hover:scale-105 transition-transform duration-200 border border-amber-300">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Official Logo" 
              className="h-12 sm:h-14 w-auto object-contain rounded-xl bg-white p-0.5" 
            />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-display font-black text-xl sm:text-2xl text-[#8B0000] tracking-tight drop-shadow-xs">
                Pavitra
              </span>
              <span className="font-display font-black text-xl sm:text-2xl text-[#0A5C2C] tracking-tight drop-shadow-xs">
                Jain Meals
              </span>
            </div>
            <div className="flex items-center space-x-1.5 mt-1">
              <span className="text-[10px] font-bold text-amber-900 uppercase tracking-widest bg-amber-100/90 px-1.5 py-0.5 rounded border border-amber-300">
                Jain Rail Bhojan
              </span>
              <span className="text-[10px] text-gray-500 font-medium hidden md:inline">
                • 100% Satvik Train Delivery
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center space-x-6 text-xs font-bold text-gray-700">
          <Link to="/" className={`hover:text-[#8B0000] transition ${location.pathname === '/' ? 'text-[#8B0000] font-extrabold' : ''}`}>
            Home
          </Link>
          <Link to="/how-it-works" className={`hover:text-[#8B0000] transition ${location.pathname === '/how-it-works' ? 'text-[#8B0000] font-extrabold' : ''}`}>
            How It Works
          </Link>
          <Link to="/explore" className={`hover:text-[#8B0000] transition ${location.pathname === '/explore' ? 'text-[#8B0000] font-extrabold' : ''}`}>
            Explore Food
          </Link>
          <Link to="/jain-promise" className={`hover:text-[#8B0000] transition ${location.pathname === '/jain-promise' ? 'text-[#8B0000] font-extrabold' : ''}`}>
            Jain Food Promise
          </Link>
          <Link to="/about" className={`hover:text-[#8B0000] transition ${location.pathname === '/about' ? 'text-[#8B0000] font-extrabold' : ''}`}>
            About Us
          </Link>
          <Link to="/contact" className={`hover:text-[#8B0000] transition ${location.pathname === '/contact' ? 'text-[#8B0000] font-extrabold' : ''}`}>
            Contact
          </Link>
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Real-Time Language Switcher (EN / हिन्दी) */}
          <div
            data-no-translate="true"
            className="inline-flex items-center bg-[#FFF8EC] border-2 border-amber-400/60 rounded-full p-0.5 shadow-xs"
            role="group"
            aria-label="Language Switcher"
          >
            <Globe size={13} className={`ml-2 mr-1 text-[#8B0000] hidden sm:inline ${isTranslating ? 'animate-spin' : ''}`} />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                language === 'en'
                  ? 'bg-[#8B0000] text-white shadow-xs'
                  : 'text-[#8B0000] hover:text-[#5B030A]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                language === 'hi'
                  ? 'bg-[#0A5C2C] text-amber-200 shadow-xs'
                  : 'text-[#0A5C2C] hover:text-[#063819]'
              }`}
            >
              हिन्दी
            </button>
          </div>

          <Link
            to="/cart"
            className="relative p-2.5 rounded-full bg-[#FFF8EC] hover:bg-amber-100 text-[#8B0000] border border-amber-300/60 transition shadow-xs"
            title="Shopping Cart"
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#8B0000] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center shadow border border-amber-300">
                {cartCount}
              </span>
            )}
          </Link>

          {token ? (
            <div className="flex items-center space-x-2">
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B0000] to-[#7B0813] text-white text-xs font-bold shadow hover:from-[#9E0D1C] hover:to-[#8B0000] transition border border-amber-400/60"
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
                className="px-3.5 py-2 rounded-xl border-2 border-[#8B0000] text-[#8B0000] hover:bg-[#FFF8EC] text-xs font-bold transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-red-950 font-bold text-xs shadow-sm hover:from-amber-300 hover:to-amber-400 border border-amber-300 transition"
              >
                Register
              </Link>
              <Link
                to="/explore"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B0000] via-[#9E0D1C] to-[#7B0813] hover:from-[#9E0D1C] hover:to-[#8B0000] text-white text-xs font-extrabold shadow-md hover:shadow-lg border-2 border-amber-400/80 transition flex items-center space-x-1"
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
