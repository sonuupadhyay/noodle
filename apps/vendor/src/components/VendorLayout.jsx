import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ChefHat,
  ShoppingBag,
  Clock,
  PackageCheck,
  CheckCircle2,
  XCircle,
  History,
  UtensilsCrossed,
  Layers,
  Boxes,
  ToggleRight,
  Hourglass,
  Bike,
  DollarSign,
  FileSpreadsheet,
  Star,
  AlertOctagon,
  LifeBuoy,
  Bell,
  UserCheck,
  FileText,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Train,
  Globe
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export default function VendorLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isKitchenOpen, setIsKitchenOpen] = useState(true);
  const [togglingKitchen, setTogglingKitchen] = useState(false);

  const vendorUser = JSON.parse(localStorage.getItem('pjm_vendor_user') || '{}');

  useEffect(() => {
    // Check initial kitchen open status from profile
    api.get('/vendor/profile')
      .then((res) => {
        if (res.success && res.data?.operatingHours) {
          setIsKitchenOpen(res.data.operatingHours.isOpen !== false);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleToggleKitchen = async () => {
    setTogglingKitchen(true);
    try {
      const nextStatus = !isKitchenOpen;
      const res = await api.put('/vendor/availability', { isOpen: nextStatus });
      if (res.success) {
        setIsKitchenOpen(nextStatus);
      }
    } catch (err) {
      alert(err.message || 'Failed to toggle kitchen status');
    } finally {
      setTogglingKitchen(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('pjm_vendor_token');
    localStorage.removeItem('pjm_vendor_user');
    navigate('/vendor/login');
  };

  // 24 Full Vendor Navigation Items grouped cleanly
  const navSections = [
    {
      title: 'OPERATIONS & ORDERS',
      items: [
        { name: '1. Dashboard', path: '/vendor', icon: LayoutDashboard },
        { name: '2. New Orders', path: '/vendor/orders?tab=new', icon: ShoppingBag },
        { name: '3. Upcoming Orders', path: '/vendor/orders?tab=upcoming', icon: Clock },
        { name: '4. Active Orders', path: '/vendor/orders?tab=active', icon: ChefHat },
        { name: '5. Cooking Orders', path: '/vendor/orders?tab=cooking', icon: Hourglass },
        { name: '6. Packed Orders', path: '/vendor/orders?tab=packed', icon: PackageCheck },
        { name: '7. Completed Orders', path: '/vendor/orders?tab=completed', icon: CheckCircle2 },
        { name: '8. Cancelled Orders', path: '/vendor/orders?tab=cancelled', icon: XCircle },
        { name: '15. Order History', path: '/vendor/orders?tab=history', icon: History }
      ]
    },
    {
      title: 'KITCHEN & LOGISTICS',
      items: [
        { name: '9. Food Menu', path: '/vendor/menu', icon: UtensilsCrossed },
        { name: '10. Categories', path: '/vendor/menu?tab=categories', icon: Layers },
        { name: '11. Inventory', path: '/vendor/inventory', icon: Boxes },
        { name: '12. Kitchen Availability', path: '/vendor/availability', icon: ToggleRight },
        { name: '13. Cooking Timer', path: '/vendor/timer', icon: Hourglass }
      ]
    },
    {
      title: 'DELIVERY FLEET & RUNNERS',
      items: [
        { name: 'Delivery Partner Management', path: '/vendor/delivery-partners', icon: Bike },
        { name: '14. Delivery Pickup', path: '/vendor/pickup', icon: Bike }
      ]
    },
    {
      title: 'FINANCE & EARNINGS',
      items: [
        { name: '16. Earnings', path: '/vendor/earnings', icon: DollarSign },
        { name: '17. Settlement History', path: '/vendor/settlements', icon: FileSpreadsheet }
      ]
    },
    {
      title: 'FEEDBACK & SUPPORT',
      items: [
        { name: '18. Reviews', path: '/vendor/reviews', icon: Star },
        { name: '19. Complaints', path: '/vendor/complaints', icon: AlertOctagon },
        { name: '20. Notifications', path: '/vendor/notifications', icon: Bell },
        { name: '21. Support', path: '/vendor/support', icon: LifeBuoy }
      ]
    },
    {
      title: 'PROFILE & LEGAL',
      items: [
        { name: '22. Profile', path: '/vendor/profile', icon: UserCheck },
        { name: '23. Documents', path: '/vendor/documents', icon: FileText }
      ]
    }
  ];

  const currentFullUrl = location.pathname + location.search;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col lg:flex-row font-sans w-full max-w-full overflow-x-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-gradient-to-b from-[#0C4A6E] via-[#075985] to-[#0284C7] text-white flex flex-col transition-transform duration-300 shadow-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-sky-400/20 bg-[#0C4A6E]/80 shrink-0">
          <div className="flex items-center space-x-3">
            <img
              src="/logo.jpg"
              alt="Pavitra Jain Meals"
              className="h-10 w-auto object-contain rounded-lg bg-white p-0.5 shadow border border-amber-300/40"
            />
            <div>
              <h1 className="font-bold text-xs tracking-wider text-white">{t('Jain Rail Bhojan')}</h1>
              <p className="text-[10px] text-amber-300 uppercase font-semibold">{t('Kitchen Panel')}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/80">
            <X size={18} />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 p-3 space-y-4 text-xs overflow-y-auto">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <p className="text-[10px] font-bold text-amber-300/90 uppercase tracking-wider px-3 mb-1">
                {t(section.title)}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                
                // Disambiguate Food Menu vs Categories so both are never clicked/active together
                let isActive = false;
                if (item.name.includes('Food Menu')) {
                  isActive = location.pathname === '/vendor/menu' && !location.search.includes('tab=categories');
                } else if (item.name.includes('Categories')) {
                  isActive = (location.pathname === '/vendor/categories') || 
                    (location.pathname === '/vendor/menu' && location.search.includes('tab=categories'));
                } else if (item.path.includes('?')) {
                  isActive = currentFullUrl === item.path;
                } else {
                  isActive = location.pathname === item.path && !location.search;
                }

                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center space-x-2.5 px-3 py-2 rounded-xl font-medium transition ${
                      isActive
                        ? 'bg-amber-400 text-sky-950 font-bold shadow'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon size={16} className="shrink-0" />
                    <span className="truncate">{t(item.name)}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer User Info & Logout (Item 24) */}
        <div className="p-3 border-t border-sky-400/20 bg-[#0C4A6E]/60 shrink-0">
          <div className="flex items-center space-x-2.5 mb-2.5 px-1 text-xs">
            <div className="w-8 h-8 rounded-full bg-amber-400 text-sky-950 font-bold flex items-center justify-center text-xs shadow">
              {(vendorUser.name || 'J')[0].toUpperCase()}
            </div>
            <div className="truncate flex-1">
              <p className="font-bold text-white text-xs truncate">{vendorUser.name || 'Verified Jain Kitchen'}</p>
              <p className="text-[10px] text-sky-200 flex items-center space-x-1">
                <ShieldCheck size={11} />
                <span>{t('100% Ahimsa Satvik')}</span>
              </p>
            </div>
          </div>
          {/* Sidebar Language Switcher */}
          <div
            data-no-translate="true"
            className="flex items-center justify-between mb-2 px-1 text-[11px]"
          >
            <span className="text-sky-200 font-medium flex items-center gap-1">
              <Globe size={12} className={isTranslating ? 'animate-spin' : ''} />
              <span>{t('Language:')}</span>
            </span>
            <div className="inline-flex items-center bg-[#075985] rounded-full p-0.5 border border-sky-400/30">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] transition ${
                  language === 'en'
                    ? 'bg-amber-400 text-sky-950 shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] transition ${
                  language === 'hi'
                    ? 'bg-amber-400 text-sky-950 shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-1.5 px-3 text-xs font-semibold text-red-200 hover:text-white hover:bg-red-900/40 rounded-lg flex items-center justify-center space-x-2 transition"
          >
            <LogOut size={14} />
            <span>{t('24. Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8">
          <div className="flex items-center space-x-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 text-gray-600">
              <Menu size={20} />
            </button>
            <span className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-semibold text-gray-700 bg-cream px-3 py-1 rounded-full border border-saffron/40">
              <span>🌿</span>
              <span>{t('Shuddh Jain Bhojan • No Onion • No Garlic • Zero Root Veg')}</span>
            </span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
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

            {/* Live Kitchen Status Switch */}
            <button
              onClick={handleToggleKitchen}
              disabled={togglingKitchen}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition shadow-xs ${
                isKitchenOpen
                  ? 'bg-green-100 text-green-800 border border-green-300 hover:bg-green-200'
                  : 'bg-red-100 text-red-800 border border-red-300 hover:bg-red-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isKitchenOpen ? 'bg-green-600 animate-pulse' : 'bg-red-600'}`} />
              <span>{t(isKitchenOpen ? 'KITCHEN OPEN' : 'KITCHEN CLOSED')}</span>
            </button>

            {/* Notifications shortcut */}
            <Link
              to="/vendor/notifications"
              className="p-2 text-gray-600 hover:text-[#0284C7] hover:bg-sky-50 rounded-full transition relative"
            >
              <Bell size={18} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full" />
            </Link>
          </div>
        </header>

        {/* Content body */}
        <main className="flex-1 p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
