import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  Bike,
  LayoutDashboard,
  ShoppingBag,
  Navigation,
  DollarSign,
  User,
  Power,
  Bell,
  Radio,
  AlertTriangle,
  Loader2,
  Clock,
  HelpCircle,
  LogOut,
  MapPin,
  CheckCircle2,
  Globe
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function DeliveryLayout({ children, partnerInfo, onToggleStatus, refreshing }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const [partner, setPartner] = useState(partnerInfo || null);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    if (partnerInfo) {
      setPartner(partnerInfo);
      try {
        localStorage.setItem('pjm_delivery_partner', JSON.stringify(partnerInfo));
      } catch (e) {}
    } else {
      // Try to load cached profile first for instant rendering
      try {
        const cached = localStorage.getItem('pjm_delivery_partner');
        if (cached) setPartner(JSON.parse(cached));
      } catch (e) {}

      // Fetch fresh profile
      const token = localStorage.getItem('pjm_delivery_token');
      if (token) {
        api.get('/delivery/profile')
          .then((res) => {
            if (res.success && res.data) {
              setPartner(res.data);
              try {
                localStorage.setItem('pjm_delivery_partner', JSON.stringify(res.data));
              } catch (e) {}
            }
          })
          .catch(() => {});
      }
    }
  }, [partnerInfo]);

  const handleToggleOnline = async () => {
    if (onToggleStatus) {
      onToggleStatus();
      return;
    }
    setToggling(true);
    try {
      const res = await api.put('/delivery/availability');
      if (res.success) {
        setPartner((prev) => ({
          ...prev,
          isOnline: res.data.isOnline,
          dutyStatus: res.data.dutyStatus
        }));
      }
    } catch (err) {
      alert(err.message || 'Failed to update availability status.');
    } finally {
      setToggling(false);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out from the delivery fleet?')) {
      localStorage.removeItem('pjm_delivery_token');
      localStorage.removeItem('pjm_delivery_user');
      navigate('/delivery/login');
    }
  };

  const navItems = [
    { label: 'Radar', path: '/delivery', icon: LayoutDashboard },
    { label: 'Tasks', path: '/delivery/assignments', icon: ShoppingBag },
    { label: 'Map', path: '/delivery/navigation', icon: Navigation },
    { label: 'Earnings', path: '/delivery/earnings', icon: DollarSign },
    { label: 'History', path: '/delivery/history', icon: Clock },
    { label: 'Support', path: '/delivery/support', icon: HelpCircle },
    { label: 'Profile', path: '/delivery/profile', icon: User }
  ];

  // Mobile bottom bar items (top 5 essential)
  const mobileNavItems = [
    { label: 'Radar', path: '/delivery', icon: LayoutDashboard },
    { label: 'Tasks', path: '/delivery/assignments', icon: ShoppingBag },
    { label: 'Map', path: '/delivery/navigation', icon: Navigation },
    { label: 'Earnings', path: '/delivery/earnings', icon: DollarSign },
    { label: 'Profile', path: '/delivery/profile', icon: User }
  ];

  const isOnline = partner?.isOnline;
  const isApproved = partner?.status === 'APPROVED';
  const partnerPhoto = partner?.profilePhotoUrl || partner?.documents?.profilePhotoUrl || partner?.user?.profilePhoto || null;
  const restName = partner?.selectedRestaurantIds?.[0]?.kitchenName || partner?.registeredVendors?.[0]?.kitchenName || partner?.vendor?.kitchenName || null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between w-full max-w-full overflow-x-hidden relative">
      {/* Top Header - Responsive for Big & Small Screens */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-2.5 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Brand Logo & Rider Name */}
          <Link to="/delivery" className="flex items-center space-x-3 shrink-0">
            <img
              src="/logo.jpg"
              alt="Jain Rail Bhojan"
              className="h-9 w-9 md:h-10 md:w-10 object-contain rounded-xl p-0.5 border border-amber-300/40 bg-white shadow-xs"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xs md:text-sm font-display text-[#0284C7] tracking-tight">
                  JAIN RAIL BHOJAN
                </span>
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded font-bold bg-sky-100 text-[#0284C7]">
                  FLEET
                </span>
              </div>
              <div className="flex items-center space-x-1.5 text-[10px] md:text-xs text-gray-500 font-medium">
                <span className="truncate max-w-[120px] md:max-w-[200px]">
                  {partner?.fullName || 'Station Delivery Partner'}
                </span>
                {isApproved && (
                  <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded text-[9px] font-bold hidden sm:inline">
                    Verified
                  </span>
                )}
                {restName && (
                  <span className="text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded text-[9px] font-bold hidden md:inline border border-amber-200 truncate max-w-[130px]">
                    {restName}
                  </span>
                )}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation Links (Visible on Tablet & Desktop >= 768px) */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#0284C7] text-white shadow-xs'
                      : 'text-gray-600 hover:text-[#0284C7] hover:bg-gray-100 font-semibold'
                  }`}
                >
                  <Icon size={15} className={isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
                  <span>{t(item.label)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center space-x-2 md:space-x-3 shrink-0">
            {/* Real-Time Language Switcher (EN / हिंदी) */}
            <div
              data-no-translate="true"
              className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-full p-0.5 shadow-2xs text-[11px] font-bold"
              role="group"
              aria-label="Language Switcher"
            >
              <Globe size={13} className={`ml-2 mr-1 text-[#0284C7] ${isTranslating ? 'animate-spin' : ''}`} />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all duration-150 ${
                  language === 'en'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all duration-150 ${
                  language === 'hi'
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                हिंदी
              </button>
            </div>

            {/* Duty Switch Button (Online/Offline) */}
            <button
              onClick={handleToggleOnline}
              disabled={toggling || !isApproved}
              className={`px-3 md:px-4 py-1.5 rounded-full text-xs font-bold flex items-center space-x-2 transition shadow-xs ${
                !isApproved
                  ? 'bg-amber-100 text-amber-800 border border-amber-300 opacity-80 cursor-not-allowed'
                  : isOnline
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-500/20 ring-2 ring-emerald-400/30'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300/80'
              }`}
              title={isOnline ? 'Active on duty - Click to go Offline' : 'Off duty - Click to go Online'}
            >
              {toggling ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <span className="relative flex h-2 w-2">
                  {isOnline && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75"></span>
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      isOnline ? 'bg-white shadow-xs' : 'bg-slate-400'
                    }`}
                  ></span>
                </span>
              )}
              <span className="tracking-wide">{t(isOnline ? 'ONLINE' : 'OFFLINE')}</span>
            </button>

            {/* Notification Bell */}
            <Link
              to="/delivery/notifications"
              className="p-2 text-gray-600 hover:text-[#0284C7] hover:bg-gray-100 rounded-full transition relative"
              title="Notifications"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#0284C7] rounded-full"></span>
            </Link>

            {/* Delivery Partner Profile Photo & Quick Access (Right-hand side of screen) */}
            <Link
              to="/delivery/profile"
              className="flex items-center space-x-2 py-1 px-1.5 sm:px-2 rounded-full hover:bg-slate-100 transition border border-slate-200/80 shadow-2xs group shrink-0"
              title="View Fleet Partner Profile & Settings"
            >
              <div className="relative">
                {partnerPhoto ? (
                  <img
                    src={partnerPhoto}
                    alt={partner?.fullName || 'Profile Photo'}
                    className="w-8 h-8 rounded-full object-cover border-2 border-sky-500 shadow-2xs group-hover:scale-105 transition"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  style={{ display: partnerPhoto ? 'none' : 'flex' }}
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0284C7] to-blue-700 text-white flex items-center justify-center font-bold text-xs shadow-2xs border-2 border-white"
                >
                  {partner?.fullName?.charAt(0)?.toUpperCase() || 'D'}
                </div>

                {/* Duty / Status Pulsing Indicator */}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                    isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
              </div>

              {/* Partner Name on larger screens */}
              <div className="hidden xl:block text-left leading-none pr-1">
                <div className="text-[11px] font-bold text-gray-800 truncate max-w-[95px] group-hover:text-[#0284C7] transition">
                  {partner?.fullName?.split(' ')[0] || 'Partner'}
                </div>
                <span className="text-[9px] text-gray-400 font-medium truncate max-w-[95px] block mt-0.5">
                  {restName || (isOnline ? t('Duty Active') : t('Off Duty'))}
                </span>
              </div>
            </Link>

            {/* Desktop Logout Button */}
            <button
              onClick={handleLogout}
              className="hidden md:flex p-2 text-gray-400 hover:text-red-700 hover:bg-red-50 rounded-full transition"
              title={t('Logout from Fleet')}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Verification Alert Banner if Not Approved */}
        {partner && partner.status !== 'APPROVED' && (
          <div className="max-w-7xl mx-auto mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2 text-xs text-amber-900">
            <AlertTriangle size={15} className="text-amber-600 shrink-0" />
            <div className="flex-1">
              <span className="font-bold">Account Status: {partner.status.replace(/_/g, ' ')} — </span>
              <span>Your registration and vehicle documents are under review. Delivery order dispatch unlocks automatically upon admin verification.</span>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Body - Expands for Big Screens & Mobile */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-6 pb-24 md:pb-10">
        {children}
      </main>

      {/* Sticky Bottom Android Thumb Navigation (Visible ONLY on Mobile < 768px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 py-1.5 px-3 z-50 flex items-center justify-around shadow-lg">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
                isActive
                  ? 'text-[#0284C7] font-bold scale-105'
                  : 'text-gray-400 hover:text-gray-700 font-medium'
              }`}
            >
              <Icon size={20} className={isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
              <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

