import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, Globe, ChevronDown, MapPin, Navigation, Search, Check } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';

export default function Header() {
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const { itemCount, openDrawer } = useCart();
  const {
    location,
    setLocation,
    clearLocation,
    selectSavedAddress,
    detectCurrentLocation,
    detectingGps,
    gpsError,
    suggestedLocations,
    savedAddresses,
    isModalOpen,
    openLocationModal,
    closeLocationModal
  } = useLocationContext();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [partnerDropdownOpen, setPartnerDropdownOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [pincodeInput, setPincodeInput] = useState('');
  const [, setAuthTick] = useState(0);

  useEffect(() => {
    const syncAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener('pjm_auth_changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('pjm_auth_changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const token = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
  const user = JSON.parse((typeof window !== 'undefined' && localStorage.getItem('pjm_customer_user')) || '{}');

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('pjm_customer_token');
    localStorage.removeItem('pjm_customer_refresh_token');
    localStorage.removeItem('pjm_customer_user');
    window.dispatchEvent(new Event('pjm_auth_changed'));
    navigate('/');
  };

  const handleApplyPincode = (e) => {
    e.preventDefault();
    const cleanPin = pincodeInput.trim();
    if (!cleanPin) return;
    setLocation({ label: `PIN ${cleanPin}`, pincode: cleanPin, city: '', locality: '' });
    setPincodeInput('');
    closeLocationModal();
  };

  const navLinkClass = (path) =>
    `px-2.5 xl:px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition duration-200 ${
      routeLocation.pathname === path
        ? 'bg-[#FCE8E8] text-[#8F2638] font-semibold'
        : 'text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#F1D9DC] transition-all w-full">
        <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 min-w-0">
          {/* Left: Brand + Location Selector */}
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center space-x-2.5 group shrink-0">
              <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl bg-white border border-[#F1D9DC] p-1 flex items-center justify-center shrink-0 group-hover:border-[#C94C5A] transition overflow-hidden">
                <img src="/logo.jpg" alt="Noodle Logo" className="h-full w-full object-contain rounded-lg" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-display font-black text-base sm:text-xl text-[#8F2638] tracking-tight">
                  Noodle
                </span>
                <span className="hidden sm:block text-[10px] font-medium text-[#94858A] mt-0.5">
                  Fast Home Food Delivery
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={openLocationModal}
              className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFF3F3] hover:bg-[#FCE8E8] border border-[#F1D9DC] text-left max-w-[220px] transition"
            >
              <MapPin size={15} className="text-[#C94C5A] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#94858A] leading-none">Deliver to</p>
                <p className="text-xs font-bold text-[#24151A] truncate mt-0.5">
                  {location?.label || location?.city || location?.pincode || 'Select Location'}
                </p>
              </div>
              <ChevronDown size={13} className="text-[#66565A] shrink-0" />
            </button>
          </div>

          {/* Center Navigation */}
          <nav className="hidden lg:flex items-center space-x-1 text-[13px] xl:text-sm font-medium text-[#66565A]">
            <Link to="/" className={navLinkClass('/')}>{t('Home')}</Link>
            <Link to="/restaurants" className={navLinkClass('/restaurants')}>{t('Restaurants')}</Link>
            <Link to="/quality-promise" className={navLinkClass('/quality-promise')}>{t('Quality Promise')}</Link>
            <Link to="/how-it-works" className={navLinkClass('/how-it-works')}>{t('How It Works')}</Link>

            <div
              className="relative shrink-0"
              onMouseEnter={() => setPartnerDropdownOpen(true)}
              onMouseLeave={() => setPartnerDropdownOpen(false)}
            >
              <button
                type="button"
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-[#66565A] hover:text-[#24151A] hover:bg-[#FFF3F3] transition"
              >
                <span>{t('Partner With Us')}</span>
                <ChevronDown size={13} />
              </button>
              {partnerDropdownOpen && (
                <div className="absolute left-0 top-full pt-2 w-60 z-50">
                  <div className="bg-white rounded-2xl shadow-xl border border-[#F1D9DC] py-2">
                    <Link to="/become-vendor" className="block px-4 py-2.5 text-sm text-[#24151A] hover:bg-[#FFF3F3] hover:text-[#8F2638] font-medium">
                      Register Your Restaurant
                    </Link>
                    <Link to="/become-delivery-partner" className="block px-4 py-2.5 text-sm text-[#24151A] hover:bg-[#FFF3F3] hover:text-[#8F2638] font-medium">
                      Become a Delivery Partner
                    </Link>
                    <Link to="/partners" className="block px-4 py-2.5 text-sm text-[#24151A] hover:bg-[#FFF3F3] hover:text-[#8F2638] font-medium">
                      Featured Restaurant Partners
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link to="/contact" className={navLinkClass('/contact')}>{t('Contact')}</Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openLocationModal}
              className="md:hidden p-2 rounded-xl bg-[#FFF3F3] text-[#8F2638] border border-[#F1D9DC]"
              title="Select Location"
            >
              <MapPin size={17} />
            </button>

            <div data-no-translate="true" className="hidden sm:flex items-center bg-[#FFF3F3] border border-[#F1D9DC] rounded-full p-0.5 text-xs font-semibold">
              <Globe size={13} className="text-[#8F2638] ml-2 mr-1" />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full transition ${language === 'en' ? 'bg-[#C94C5A] text-white' : 'text-[#66565A]'}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2 py-0.5 rounded-full transition ${language === 'hi' ? 'bg-[#C94C5A] text-white' : 'text-[#66565A]'}`}
              >
                {isTranslating ? '...' : 'हिं'}
              </button>
            </div>

            <button
              type="button"
              onClick={openDrawer}
              className="relative p-2.5 rounded-xl bg-[#FFF3F3] hover:bg-[#FCE8E8] border border-[#F1D9DC] text-[#8F2638] transition"
              title="View Cart"
            >
              <ShoppingBag size={18} />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#C94C5A] text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                  {itemCount}
                </span>
              )}
            </button>

            {token ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] text-xs font-bold transition"
                >
                  <User size={15} />
                  <span>{user?.name?.split(' ')[0] || 'Account'}</span>
                </Link>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/register" className="px-3 py-2 text-xs font-bold text-[#66565A] hover:text-[#8F2638]">
                  Register
                </Link>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white text-xs font-bold shadow-sm transition"
                >
                  Login
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-[#F1D9DC] text-[#24151A]"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-[#F1D9DC] px-4 py-4 space-y-2 text-sm">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openLocationModal();
              }}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-[#FFF3F3] border border-[#F1D9DC] text-[#24151A] font-semibold"
            >
              <span className="flex items-center gap-2">
                <MapPin size={16} className="text-[#C94C5A]" />
                {location?.label || 'Set Delivery Location'}
              </span>
              <span className="text-xs text-[#8F2638] font-bold">Change</span>
            </button>
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">Home</Link>
            <Link to="/restaurants" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">Explore Restaurants</Link>
            <Link to="/quality-promise" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">Quality Promise</Link>
            <Link to="/how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">How It Works</Link>
            <Link to="/become-vendor" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">Become a Restaurant Partner</Link>
            <Link to="/become-delivery-partner" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">Become a Delivery Partner</Link>
            <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-3 rounded-lg hover:bg-[#FFF3F3] font-medium">Contact Support</Link>
            <div data-no-translate="true" className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFF3F3] border border-[#F1D9DC]">
              <span className="text-xs font-bold text-[#66565A] flex items-center gap-1.5">
                <Globe size={14} className="text-[#8F2638]" />
                {language === 'hi' ? 'भाषा चुनें' : 'Language'}
              </span>
              <div className="flex items-center bg-white border border-[#F1D9DC] rounded-full p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-0.5 rounded-full transition ${language === 'en' ? 'bg-[#C94C5A] text-white' : 'text-[#66565A]'}`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  className={`px-2.5 py-0.5 rounded-full transition ${language === 'hi' ? 'bg-[#C94C5A] text-white' : 'text-[#66565A]'}`}
                >
                  {isTranslating ? '...' : 'हिं'}
                </button>
              </div>
            </div>
            <div className="pt-2 border-t border-[#F1D9DC] flex gap-2">
              {token ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-[#FCE8E8] text-[#8F2638] font-bold">Dashboard</Link>
                  <button type="button" onClick={() => { setMobileMenuOpen(false); handleLogout(); }} className="px-4 py-2.5 rounded-xl border border-[#F1D9DC] text-xs font-bold">Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-[#C94C5A] text-white font-bold">Login</Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-[#FCE8E8] text-[#8F2638] font-bold">Register</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Location Selection Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] bg-[#171219]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#F1D9DC] shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F1D9DC] flex items-center justify-between bg-[#FFF3F3]">
              <div>
                <h3 className="font-bold text-base text-[#24151A]">Select Delivery Location</h3>
                <p className="text-xs text-[#66565A]">Discover top-rated restaurants delivering to your address</p>
              </div>
              <button type="button" onClick={closeLocationModal} className="p-2 rounded-full hover:bg-[#FCE8E8] text-[#66565A]">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <button
                type="button"
                onClick={detectCurrentLocation}
                disabled={detectingGps}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm transition shadow-sm"
              >
                <Navigation size={16} />
                <span>{detectingGps ? 'Detecting Current Location...' : 'Detect My Current Location (GPS)'}</span>
              </button>

              {gpsError && (
                <p className="text-xs text-[#8F2638] bg-[#FCE8E8] border border-[#F1D9DC] px-3 py-2 rounded-xl">{gpsError}</p>
              )}

              {/* Search by PIN Code */}
              <form onSubmit={handleApplyPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN code (e.g. 452001)"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#EBD0D4] text-sm focus:outline-none focus:border-[#C94C5A]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] font-bold text-xs"
                >
                  Apply PIN
                </button>
              </form>

              {/* Saved Customer Addresses */}
              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A]">Your Saved Addresses</p>
                  <div className="space-y-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => selectSavedAddress(addr)}
                        className="w-full text-left p-3 rounded-2xl border border-[#F1D9DC] hover:border-[#C94C5A] hover:bg-[#FFF3F3] flex items-start justify-between gap-2 transition"
                      >
                        <div>
                          <span className="text-xs font-bold text-[#8F2638] bg-[#FCE8E8] px-2 py-0.5 rounded-md">{addr.label}</span>
                          <p className="text-xs font-semibold text-[#24151A] mt-1">
                            {addr.street}, {addr.locality}, {addr.city} - {addr.pincode}
                          </p>
                        </div>
                        {location?.selectedAddressId === addr._id && <Check size={16} className="text-[#C94C5A] shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Active Serviceable Cities & Localities from Registered Vendors */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94858A]">Serviceable Cities & Localities</p>
                  {location?.label && (
                    <button
                      type="button"
                      onClick={() => { clearLocation(); closeLocationModal(); }}
                      className="text-xs font-bold text-[#C94C5A] hover:underline"
                    >
                      Show All Cities
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-3 text-[#94858A]" />
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    placeholder="Filter city or locality..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EBD0D4] text-xs focus:outline-none focus:border-[#C94C5A]"
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {(suggestedLocations.cities || [])
                    .filter((c) => !citySearch || c.toLowerCase().includes(citySearch.toLowerCase()))
                    .map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          setLocation({ label: city, city, locality: '', pincode: '' });
                          closeLocationModal();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          location?.city?.toLowerCase() === city.toLowerCase()
                            ? 'bg-[#C94C5A] text-white border-[#C94C5A]'
                            : 'bg-[#FFF3F3] text-[#24151A] border-[#F1D9DC] hover:border-[#C94C5A]'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {(suggestedLocations.localities || [])
                    .filter(
                      (l) =>
                        !citySearch ||
                        l.locality.toLowerCase().includes(citySearch.toLowerCase()) ||
                        l.city.toLowerCase().includes(citySearch.toLowerCase())
                    )
                    .slice(0, 8)
                    .map((l, idx) => (
                      <button
                        key={`${l.locality}-${idx}`}
                        type="button"
                        onClick={() => {
                          setLocation({ label: `${l.locality}, ${l.city}`, city: l.city, locality: l.locality, pincode: l.pincode || '' });
                          closeLocationModal();
                        }}
                        className="text-left px-3 py-2 rounded-xl border border-[#F1D9DC] hover:bg-[#FFF3F3] transition"
                      >
                        <p className="text-xs font-bold text-[#24151A]">{l.locality}</p>
                        <p className="text-[11px] text-[#66565A]">{l.city} {l.pincode ? `• ${l.pincode}` : ''}</p>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
