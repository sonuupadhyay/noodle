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
  Globe,
  ChevronDown,
  ChevronRight,
  Search
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { subscribeToVendorUpdates } from '../services/socket';

export default function VendorLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isKitchenOpen, setIsKitchenOpen] = useState(true);
  const [togglingKitchen, setTogglingKitchen] = useState(false);
  const [moduleSearch, setModuleSearch] = useState('');

  // Badge counts
  const [badgeCounts, setBadgeCounts] = useState({
    newOrders: 0,
    upcomingOrders: 0,
    activeOrders: 0,
    cookingOrders: 0,
    packedOrders: 0,
    readyOrders: 0,
    unreadNotifications: 0,
    complaints: 0
  });

  // Collapsible Accordion sections (A through F)
  const [collapsedSections, setCollapsedSections] = useState({
    'A. OPERATIONS & ORDERS': false,
    'B. KITCHEN & MENU MANAGEMENT': false,
    'C. DELIVERY MANAGEMENT': false,
    'D. FINANCE & EARNINGS': false,
    'E. CUSTOMER RELATIONS': false,
    'F. COMMUNICATION & ACCOUNT': false
  });

  const toggleSection = (sectionTitle) => {
    setCollapsedSections(prev => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle]
    }));
  };

  const vendorUser = JSON.parse(localStorage.getItem('pjm_vendor_user') || '{}');

  const fetchLiveStats = async () => {
    try {
      const res = await api.get('/vendor/dashboard');
      if (res.success && res.data) {
        const stats = res.data.stats || {};
        setBadgeCounts({
          newOrders: stats.newOrders || 0,
          upcomingOrders: stats.upcomingOrders || 0,
          activeOrders: stats.activeOrders || 0,
          cookingOrders: stats.preparingOrders || 0,
          packedOrders: stats.packedOrders || 0,
          readyOrders: stats.readyOrders || 0,
          unreadNotifications: stats.unreadNotificationsCount || 0,
          complaints: stats.complaintsCount || 0
        });
        if (res.data.vendor?.operatingHours) {
          setIsKitchenOpen(res.data.vendor.operatingHours.isOpen !== false);
        }
      }
    } catch (err) {
      console.warn('Dashboard stats poll error', err);
    }
  };

  useEffect(() => {
    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 12000);
    const unsubscribe = subscribeToVendorUpdates(() => {
      fetchLiveStats();
    });

    return () => {
      clearInterval(interval);
      if (unsubscribe) unsubscribe();
    };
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
    if (window.confirm('Are you sure you want to sign out of the Vendor Panel?')) {
      localStorage.removeItem('pjm_vendor_token');
      localStorage.removeItem('pjm_vendor_user');
      navigate('/vendor/login');
    }
  };

  // 24 Full Vendor Navigation Items grouped strictly per Master Prompt (A to F)
  const navSections = [
    {
      key: 'A',
      title: 'A. OPERATIONS & ORDERS',
      items: [
        { name: '1. Dashboard', path: '/vendor', icon: LayoutDashboard },
        { name: '2. New Orders', path: '/vendor/orders?tab=new', icon: ShoppingBag, badgeKey: 'newOrders', badgeColor: 'bg-[#FCE8E8] text-[#8F2638]' },
        { name: '3. Upcoming Orders', path: '/vendor/orders?tab=upcoming', icon: Clock, badgeKey: 'upcomingOrders', badgeColor: 'bg-[#F8D7DA] text-[#651B2B]' },
        { name: '4. Active Orders', path: '/vendor/orders?tab=active', icon: ChefHat, badgeKey: 'activeOrders', badgeColor: 'bg-[#C94C5A] text-white' },
        { name: '5. Cooking Orders', path: '/vendor/orders?tab=cooking', icon: Hourglass, badgeKey: 'cookingOrders', badgeColor: 'bg-[#A93647] text-white' },
        { name: '6. Packed Orders', path: '/vendor/orders?tab=packed', icon: PackageCheck, badgeKey: 'packedOrders', badgeColor: 'bg-[#FCE8E8] text-[#8F2638]' },
        { name: '7. Completed Orders', path: '/vendor/orders?tab=completed', icon: CheckCircle2 },
        { name: '8. Cancelled Orders', path: '/vendor/orders?tab=cancelled', icon: XCircle }
      ]
    },
    {
      key: 'B',
      title: 'B. KITCHEN & MENU MANAGEMENT',
      items: [
        { name: '9. Food Menu', path: '/vendor/menu', icon: UtensilsCrossed },
        { name: '10. Categories', path: '/vendor/categories', icon: Layers },
        { name: '11. Inventory', path: '/vendor/inventory', icon: Boxes },
        { name: '12. Kitchen & Service Areas', path: '/vendor/availability', icon: ToggleRight },
        { name: '13. Cooking Timer', path: '/vendor/timer', icon: Hourglass }
      ]
    },
    {
      key: 'C',
      title: 'C. DELIVERY MANAGEMENT',
      items: [
        { name: '14. Delivery Pickup', path: '/vendor/pickup', icon: Bike, badgeKey: 'readyOrders', badgeColor: 'bg-[#FCE8E8] text-[#8F2638]' },
        { name: 'Delivery Partner Fleet', path: '/vendor/delivery-partners', icon: Bike }
      ]
    },
    {
      key: 'D',
      title: 'D. FINANCE & EARNINGS',
      items: [
        { name: '15. Order History', path: '/vendor/orders?tab=history', icon: History },
        { name: '16. Earnings', path: '/vendor/earnings', icon: DollarSign },
        { name: '17. Settlement History', path: '/vendor/settlements', icon: FileSpreadsheet }
      ]
    },
    {
      key: 'E',
      title: 'E. CUSTOMER RELATIONS',
      items: [
        { name: '18. Reviews', path: '/vendor/reviews', icon: Star },
        { name: '19. Complaints', path: '/vendor/complaints', icon: AlertOctagon, badgeKey: 'complaints', badgeColor: 'bg-rose-500 text-white' }
      ]
    },
    {
      key: 'F',
      title: 'F. COMMUNICATION & ACCOUNT',
      items: [
        { name: '20. Notifications', path: '/vendor/notifications', icon: Bell, badgeKey: 'unreadNotifications', badgeColor: 'bg-[#FCE8E8] text-[#8F2638]' },
        { name: '21. Support', path: '/vendor/support', icon: LifeBuoy },
        { name: '22. Profile', path: '/vendor/profile', icon: UserCheck },
        { name: '23. Documents', path: '/vendor/documents', icon: FileText },
        { name: '24. Logout', isAction: true, onClick: handleLogout, icon: LogOut, path: '#' }
      ]
    }
  ];

  const currentFullUrl = location.pathname + location.search;

  return (
    <div className="min-h-screen bg-[#FFFAFA] flex flex-col lg:flex-row font-sans w-full max-w-full overflow-x-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-gradient-to-b from-[#651B2B] via-[#8F2638] to-[#A93647] text-white flex flex-col transition-transform duration-300 shadow-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/15 bg-[#651B2B]/90 shrink-0">
          <div className="flex items-center space-x-3">
            <img
              src="/logo.jpg"
              alt="Noodle"
              className="h-10 w-auto object-contain rounded-lg bg-white p-0.5 shadow border border-[#E8A0A8]/50"
            />
            <div>
              <h1 className="font-bold text-xs tracking-wider text-white">{t('Noodle Kitchen')}</h1>
              <p className="text-[10px] text-[#F8D7DA] uppercase font-semibold">{t('Restaurant Partner ERP')}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/80">
            <X size={18} />
          </button>
        </div>

        {/* Quick Module Filter */}
        <div className="p-3 pb-1 border-b border-white/15 bg-[#651B2B]/50 shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-2.5 text-[#F8D7DA]" />
            <input
              type="text"
              value={moduleSearch}
              onChange={(e) => setModuleSearch(e.target.value)}
              placeholder="Search modules..."
              className="w-full pl-8 pr-2.5 py-1.5 bg-[#651B2B]/60 border border-[#E8A0A8]/30 rounded-lg text-[11px] text-white placeholder-[#F8D7DA]/60 focus:outline-none focus:border-[#FCE8E8] transition"
            />
          </div>
        </div>

        {/* Navigation List with Accordion Sections */}
        <nav className="flex-1 p-3 space-y-3 text-xs overflow-y-auto">
          {navSections.map((section) => {
            const isCollapsed = collapsedSections[section.title];
            const filteredItems = section.items.filter(item =>
              !moduleSearch ||
              item.name.toLowerCase().includes(moduleSearch.toLowerCase()) ||
              section.title.toLowerCase().includes(moduleSearch.toLowerCase())
            );

            if (filteredItems.length === 0) return null;

            return (
              <div key={section.title} className="space-y-1">
                {/* Collapsible Section Header */}
                <button
                  type="button"
                  onClick={() => toggleSection(section.title)}
                  className="w-full flex items-center justify-between text-[10px] font-bold text-[#F8D7DA] hover:text-white uppercase tracking-wider px-2 py-1 rounded transition text-left"
                >
                  <span className="truncate">{t(section.title)}</span>
                  {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                </button>

                {/* Section Items */}
                {!isCollapsed && (
                  <div className="space-y-1 pl-1">
                    {filteredItems.map((item) => {
                      const Icon = item.icon;

                      if (item.isAction) {
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => {
                              setSidebarOpen(false);
                              if (item.onClick) item.onClick();
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition text-left"
                          >
                            <div className="flex items-center space-x-2.5 truncate">
                              <Icon size={15} className="shrink-0 text-red-300" />
                              <span className="truncate">{t(item.name)}</span>
                            </div>
                          </button>
                        );
                      }

                      // Disambiguate Food Menu vs Categories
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

                      const count = item.badgeKey ? badgeCounts[item.badgeKey] : 0;

                      return (
                        <Link
                          key={item.name}
                          to={item.path}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl font-medium transition ${
                            isActive
                              ? 'bg-[#FCE8E8] text-[#8F2638] font-bold shadow'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5 truncate">
                            <Icon size={15} className="shrink-0" />
                            <span className="truncate">{t(item.name)}</span>
                          </div>

                          {count > 0 && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              item.badgeColor || 'bg-[#FCE8E8] text-[#8F2638]'
                            }`}>
                              {count}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer User Info & Logout (Item 24) */}
        <div className="p-3 border-t border-white/15 bg-[#651B2B]/80 shrink-0">
          <div className="flex items-center space-x-2.5 mb-2.5 px-1 text-xs">
            <div className="w-8 h-8 rounded-full bg-[#FCE8E8] text-[#8F2638] font-bold flex items-center justify-center text-xs shadow">
              {(vendorUser.name || 'N')[0].toUpperCase()}
            </div>
            <div className="truncate flex-1">
              <p className="font-bold text-white text-xs truncate">{vendorUser.name || 'Verified Jain Kitchen'}</p>
              <p className="text-[10px] text-[#F8D7DA] flex items-center space-x-1">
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
            <span className="text-[#F8D7DA] font-medium flex items-center gap-1">
              <Globe size={12} className={isTranslating ? 'animate-spin' : ''} />
              <span>{t('Language:')}</span>
            </span>
            <div className="inline-flex items-center bg-[#8F2638] rounded-full p-0.5 border border-[#E8A0A8]/30">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] transition ${
                  language === 'en'
                    ? 'bg-[#FCE8E8] text-[#8F2638] shadow-xs'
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
                    ? 'bg-[#FCE8E8] text-[#8F2638] shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>

          {/* 24. Logout */}
          <button
            onClick={handleLogout}
            className="w-full py-1.5 px-3 text-xs font-semibold text-red-200 hover:text-white hover:bg-red-900/40 rounded-lg flex items-center justify-center space-x-2 transition border border-red-400/30"
          >
            <LogOut size={14} />
            <span>{t('24. Logout')}</span>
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
            <span className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-semibold text-[#8F2638] bg-[#FCE8E8] px-3 py-1 rounded-full border border-[#F1D9DC]">
              <span>🌿</span>
              <span>{t('Pure Jain & Satvik Kitchen • No Onion • No Garlic • Zero Root Veg')}</span>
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
              <Globe size={13} className={`ml-2 mr-1 text-[#C94C5A] ${isTranslating ? 'animate-spin' : ''}`} />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all duration-150 ${
                  language === 'en'
                    ? 'bg-[#C94C5A] text-white shadow-2xs'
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
                    ? 'bg-[#C94C5A] text-white shadow-2xs'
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

            {/* Notifications shortcut with unread badge */}
            <Link
              to="/vendor/notifications"
              className="p-2 text-gray-600 hover:text-[#8F2638] hover:bg-[#FCE8E8] rounded-full transition relative"
              title="Notifications & Alerts"
            >
              <Bell size={18} />
              {badgeCounts.unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 px-1 min-w-[14px] h-[14px] bg-red-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                  {badgeCounts.unreadNotifications}
                </span>
              )}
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
