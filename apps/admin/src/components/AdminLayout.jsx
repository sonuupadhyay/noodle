import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  MapPin,
  Users,
  Store,
  Bike,
  Train,
  Building2,
  UtensilsCrossed,
  DollarSign,
  Tag,
  BarChart3,
  Cpu,
  HeadphonesIcon,
  Globe,
  Settings,
  ShieldCheck,
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  ChevronRight,
  ShieldAlert,
  Compass,
  Radio,
  Activity,
  Clock,
  Calendar,
  Ban
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const adminUser = JSON.parse(localStorage.getItem('pjm_admin_user') || '{}');

  const navSections = [
    {
      title: 'CORE OPERATIONS',
      items: [
        { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
        { name: 'Orders Management', path: '/admin/orders', icon: ShoppingBag },
        { name: 'Live Operations Map', path: '/admin/deliveries', icon: MapPin }
      ]
    },
    {
      title: 'PARTNERS & FLEET',
      items: [
        { name: 'Customers Directory', path: '/admin/customers', icon: Users },
        { name: 'Jain Kitchen Vendors', path: '/admin/vendors', icon: Store },
        { name: 'Delivery Fleet Partners', path: '/admin/delivery-partners', icon: Bike }
      ]
    },
    {
      title: 'RAILWAY INTELLIGENCE',
      items: [
        { name: 'Live Train Tracking', path: '/admin/railway/tracking', icon: Compass },
        { name: 'PNR Enquiry', path: '/admin/railway/pnr', icon: ShieldCheck },
        { name: 'Train Search', path: '/admin/railway/trains', icon: Train },
        { name: 'Station Information', path: '/admin/railway/stations', icon: Building2 },
        { name: 'Station Timetable', path: '/admin/railway/timetable', icon: Clock },
        { name: 'Train History', path: '/admin/railway/history', icon: Calendar },
        { name: 'Cancelled Trains', path: '/admin/railway/cancelled', icon: Ban },
        { name: 'Railway API Monitoring', path: '/admin/railway/monitoring', icon: Activity }
      ]
    },
    {
      title: 'CATALOG & FINANCE',
      items: [
        { name: 'Food Items & Dietary', path: '/admin/food', icon: UtensilsCrossed },
        { name: 'Finance & Ledgers', path: '/admin/finance', icon: DollarSign },
        { name: 'Reports & Downloads', path: '/admin/reports', icon: BarChart3 }
      ]
    },
    {
      title: 'GROWTH & SUPPORT',
      items: [
        { name: 'Marketing & Offers', path: '/admin/marketing', icon: Tag },
        { name: 'Customer Support Desk', path: '/admin/support', icon: HeadphonesIcon },
        { name: 'CMS & Policies', path: '/admin/cms', icon: Globe }
      ]
    },
    {
      title: 'SYSTEM GOVERNANCE',
      items: [
        { name: 'Platform Settings', path: '/admin/settings', icon: Settings },
        { name: 'Audit Trail Logs', path: '/admin/audit-logs', icon: ShieldCheck }
      ]
    }
  ];

  const handleLogout = () => {
    localStorage.removeItem('pjm_admin_token');
    localStorage.removeItem('pjm_admin_user');
    navigate('/admin/login');
  };

  // Find active item name for breadcrumb
  let activeTitle = 'Dashboard';
  for (const sec of navSections) {
    const match = sec.items.find(i => i.path === location.pathname);
    if (match) {
      activeTitle = match.name;
      break;
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col lg:flex-row font-sans w-full max-w-full overflow-x-hidden">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-gradient-to-b from-[#0C4A6E] via-[#075985] to-[#0284C7] text-white flex flex-col transition-transform duration-300 ease-in-out shadow-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-sky-400/20 bg-[#0C4A6E]/80 shrink-0">
          <div className="flex items-center space-x-3">
            <img 
              src="/logo.jpg" 
              alt="Pavitra Jain Meals Logo" 
              className="h-10 w-auto object-contain rounded-lg bg-white p-0.5 shadow border border-amber-300/40" 
            />
            <div>
              <h1 className="font-bold text-xs tracking-wider text-white">JAIN RAIL BHOJAN</h1>
              <p className="text-[10px] text-amber-300 tracking-wider uppercase font-semibold">SUPER ADMIN ERP</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/80 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
          {navSections.map((sec) => (
            <div key={sec.title} className="space-y-1">
              <p className="text-[10px] font-bold text-amber-300/90 uppercase tracking-wider px-3 mb-1">
                {t(sec.title)}
              </p>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center space-x-2.5 px-3 py-2 rounded-xl font-medium transition-all ${
                      isActive
                        ? 'bg-amber-400 text-sky-950 font-bold shadow-sm'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon size={16} className={`shrink-0 ${isActive ? 'text-sky-950' : 'text-amber-300'}`} />
                    <span className="truncate">{t(item.name)}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Current Admin Footer */}
        <div className="p-3 border-t border-sky-400/20 bg-[#0C4A6E]/60 shrink-0">
          <div className="flex items-center space-x-2.5 mb-2 px-1">
            <div className="w-8 h-8 rounded-full bg-amber-400 text-sky-950 flex items-center justify-center text-xs font-bold shadow">
              {(adminUser.name || 'A')[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{adminUser.name || 'Master Super Admin'}</p>
              <p className="text-[10px] text-amber-300 font-mono uppercase truncate">{adminUser.role || 'SUPER_ADMIN'}</p>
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
            className="w-full flex items-center justify-center space-x-2 py-1.5 text-xs font-medium text-red-200 hover:text-white hover:bg-red-900/40 rounded-lg transition"
          >
            <LogOut size={13} />
            <span>{t('Sign Out ERP')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb */}
            <div className="hidden sm:flex items-center space-x-2 text-xs font-medium text-gray-500">
              <span>{t('Admin ERP')}</span>
              <ChevronRight size={14} className="text-gray-400" />
              <span className="font-bold text-[#0284C7]">{t(activeTitle)}</span>
            </div>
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

            <div className="hidden sm:flex items-center text-xs space-x-2 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
              <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></span>
              <span className="font-semibold text-[#0284C7]">IRCTC & Roundpay Adapter: Online</span>
            </div>

            <div className="flex items-center space-x-2 border-l pl-3 border-gray-200">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-sky-950 border border-amber-300 uppercase">
                {adminUser.role || 'SUPER_ADMIN'}
              </span>
            </div>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="flex-1 p-4 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
