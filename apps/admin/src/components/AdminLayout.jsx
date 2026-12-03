import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Clock,
  Users,
  MapPin,
  Star,
  AlertOctagon,
  Store,
  FileCheck,
  ShieldCheck,
  TrendingUp,
  CreditCard,
  Bike,
  FileText,
  Navigation,
  DollarSign,
  Radio,
  Compass,
  Search,
  Building2,
  Layers,
  Activity,
  Ban,
  Calendar,
  Cpu,
  UtensilsCrossed,
  Camera,
  Tag,
  CheckCircle2,
  Percent,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  FileSpreadsheet,
  BarChart3,
  Download,
  HeadphonesIcon,
  ShieldAlert,
  Sparkles,
  Bell,
  Globe,
  Settings,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, isTranslating, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState({});

  const adminUser = JSON.parse(localStorage.getItem('pjm_admin_user') || '{}');

  const navSections = [
    {
      id: 'core',
      title: 'A. CORE OPERATIONS',
      items: [
        { name: '1. Dashboard', path: '/admin', icon: LayoutDashboard },
        { name: '2. Orders Management', path: '/admin/orders', icon: ShoppingBag }
      ]
    },
    {
      id: 'customers',
      title: 'B. CUSTOMER MANAGEMENT',
      items: [
        { name: '5. Customers Directory', path: '/admin/customers', icon: Users },
        { name: '6. Saved Delivery Addresses', path: '/admin/customers?tab=addresses', icon: MapPin },
        { name: '7. Customer Reviews & Ratings', path: '/admin/customers?tab=reviews', icon: Star },
        { name: '8. Customer Complaints', path: '/admin/customers?tab=complaints', icon: AlertOctagon }
      ]
    },
    {
      id: 'vendors',
      title: 'C. VENDOR MANAGEMENT',
      items: [
        { name: '9. Jain Kitchen Vendors', path: '/admin/vendors', icon: Store },
        { name: '10. Registration Requests', path: '/admin/vendors?tab=requests', icon: FileCheck },
        { name: '11. Vendor Verification', path: '/admin/vendors?tab=verification', icon: ShieldCheck },
        { name: '12. Vendor Performance', path: '/admin/vendors?tab=performance', icon: TrendingUp },
        { name: '13. Vendor Settlements', path: '/admin/vendors?tab=settlements', icon: CreditCard }
      ]
    },
    {
      id: 'delivery',
      title: 'D. DELIVERY FLEET MANAGEMENT',
      items: [
        { name: '14. Delivery Fleet Partners', path: '/admin/delivery-partners', icon: Bike },
        { name: '15. Partner Registration', path: '/admin/delivery-partners?tab=registration', icon: FileText },
        { name: '17. Delivery Assignments', path: '/admin/delivery-partners?tab=assignments', icon: Navigation },
        { name: '18. Earnings & Settlements', path: '/admin/delivery-partners?tab=settlements', icon: DollarSign }
      ]
    },
    {
      id: 'marketplace',
      title: 'E. JAIN PURITY & SERVICE AREAS',
      items: [
        { name: '20. Jain Purity Verifications', path: '/admin/jain-verifications', icon: ShieldCheck },
        { name: '21. City & PIN Service Areas', path: '/admin/service-areas', icon: MapPin },
        { name: '22. Kitchen Discovery Controls', path: '/admin/vendors', icon: Store }
      ]
    },
    {
      id: 'food',
      title: 'F. FOOD & CATALOG MANAGEMENT',
      items: [
        { name: '32. Food Categories', path: '/admin/food?tab=categories', icon: Layers },
        { name: '33. Food Items', path: '/admin/food', icon: UtensilsCrossed },
        { name: '34. Vendor Menus', path: '/admin/food?tab=menus', icon: Store },
        { name: '37. Discounts & Combos', path: '/admin/food?tab=combos', icon: Tag },
        { name: '38. Food Availability', path: '/admin/food?tab=availability', icon: CheckCircle2 }
      ]
    },
    {
      id: 'finance',
      title: 'G. FINANCE & ACCOUNTING',
      items: [
        { name: '39. Finance Dashboard', path: '/admin/finance', icon: DollarSign },
        { name: '40. Payments & Transactions', path: '/admin/finance?tab=payments', icon: CreditCard },
        { name: '41. Commission Management', path: '/admin/finance?tab=commission', icon: Percent },
        { name: '42. Platform Fees', path: '/admin/finance?tab=platform-fees', icon: DollarSign },
        { name: '44. Vendor Payables', path: '/admin/finance?tab=vendor-payables', icon: ArrowUpRight },
        { name: '45. Fleet Payables', path: '/admin/finance?tab=delivery-payables', icon: ArrowDownLeft },
        { name: '46. Refund Management', path: '/admin/finance?tab=refunds', icon: RotateCcw },
        { name: '47. GST & Tax Management', path: '/admin/finance?tab=gst', icon: FileSpreadsheet },
        { name: '48. Settlements & Reconciliation', path: '/admin/finance?tab=settlements', icon: CheckCircle2 },
        { name: '49. Financial Ledgers', path: '/admin/finance?tab=ledgers', icon: FileText }
      ]
    },
    {
      id: 'reports',
      title: 'H. REPORTS & ANALYTICS',
      items: [
        { name: '50. Business Overview', path: '/admin/reports?tab=overview', icon: BarChart3 },
        { name: '51. Vendor Registration Reports', path: '/admin/reports?tab=vendor-reg', icon: Users },
        { name: '52. Vendor Sales Reports', path: '/admin/reports?tab=vendor-sales', icon: ShoppingBag },
        { name: '53. Vendor Performance & Growth', path: '/admin/reports?tab=vendor-perf', icon: TrendingUp },
        { name: '55. City & PIN Code Reports', path: '/admin/reports?tab=city', icon: MapPin },
        { name: '56. Service Area Reports', path: '/admin/reports?tab=area', icon: Building2 },
        { name: '57. Delivery Performance', path: '/admin/reports?tab=delivery', icon: Bike },
        { name: '58. Customer Growth', path: '/admin/reports?tab=customer-growth', icon: Users },
        { name: '59. Excel Export Center', path: '/admin/reports?tab=excel-export', icon: Download }
      ]
    },
    {
      id: 'support',
      title: 'I. CUSTOMER SUPPORT',
      items: [
        { name: '60. Support Tickets', path: '/admin/support', icon: HeadphonesIcon }
      ]
    },
    {
      id: 'marketing',
      title: 'J. MARKETING & GROWTH',
      items: [
        { name: '65. Homepage Banners', path: '/admin/marketing?tab=banners', icon: Sparkles },
        { name: '66. Coupons & Offers', path: '/admin/marketing?tab=coupons', icon: Tag }
      ]
    },
    {
      id: 'governance',
      title: 'L. SYSTEM GOVERNANCE',
      items: [
        { name: '78. Platform Settings', path: '/admin/settings', icon: Settings },
        { name: '79. Roles & Permissions', path: '/admin/settings?tab=roles', icon: ShieldCheck },
        { name: '80. API Configuration', path: '/admin/settings?tab=apis', icon: Cpu },
        { name: '81. Notification Configuration', path: '/admin/settings?tab=notifications', icon: Bell },
        { name: '82. Security Settings', path: '/admin/settings?tab=security', icon: ShieldAlert },
        { name: '83. Audit Trail Logs', path: '/admin/audit-logs', icon: ShieldCheck },
        { name: '84. System Health Monitoring', path: '/admin/settings?tab=health', icon: Activity }
      ]
    }
  ];

  const handleLogout = () => {
    localStorage.removeItem('pjm_admin_token');
    localStorage.removeItem('pjm_admin_user');
    navigate('/admin/login');
  };

  const toggleSection = (secId) => {
    setCollapsedSections(prev => ({
      ...prev,
      [secId]: !prev[secId]
    }));
  };

  const isItemActive = (itemPath) => {
    if (itemPath === '/admin') {
      return location.pathname === '/admin' && (!location.search || location.search === '?tab=overview');
    }
    if (itemPath.includes('?')) {
      const [path, query] = itemPath.split('?');
      return location.pathname === path && location.search.includes(query);
    }
    return location.pathname === itemPath && (!location.search || !location.search.includes('tab='));
  };

  // Find active item name for breadcrumb
  let activeTitle = 'Dashboard';
  for (const sec of navSections) {
    for (const item of sec.items) {
      if (isItemActive(item.path)) {
        activeTitle = item.name;
        break;
      }
    }
  }

  // Filter sections and items if search query is present
  const query = searchQuery.trim().toLowerCase();
  const filteredSections = navSections.map(sec => {
    if (!query) return sec;
    const matchesSection = sec.title.toLowerCase().includes(query);
    const matchedItems = sec.items.filter(item =>
      item.name.toLowerCase().includes(query) || item.path.toLowerCase().includes(query)
    );
    if (matchesSection) return sec;
    return {
      ...sec,
      items: matchedItems
    };
  }).filter(sec => sec.items.length > 0);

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
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-gradient-to-b from-[#651B2B] via-[#8F2638] to-[#A93647] text-white flex flex-col transition-transform duration-300 ease-in-out shadow-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#E8A0A8]/20 bg-[#651B2B]/80 shrink-0">
          <div className="flex items-center space-x-3">
            <img 
              src="/logo.jpg" 
              alt="Noodle Logo" 
              className="h-10 w-auto object-contain rounded-lg bg-white p-0.5 shadow border border-[#E8A0A8]/40" 
            />
            <div>
              <h1 className="font-bold text-xs tracking-wider text-white">NOODLE</h1>
              <p className="text-[10px] text-[#F8D7DA] tracking-wider uppercase font-semibold">MARKETPLACE ADMIN</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/80 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick Search */}
        <div className="px-3 pt-2.5 pb-1.5 shrink-0 border-b border-[#E8A0A8]/20 bg-[#651B2B]/40">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-2.5 text-[#F8D7DA]/80" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('Search admin modules...')}
              className="w-full bg-[#651B2B]/70 border border-[#E8A0A8]/30 rounded-xl pl-7 pr-7 py-1.5 text-[11px] text-white placeholder:text-[#F8D7DA]/60 focus:outline-none focus:border-[#F8D7DA] transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-2 text-[#F8D7DA] hover:text-white"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-3 text-xs scrollbar-thin">
          {filteredSections.map((sec) => {
            const isCollapsed = !searchQuery && collapsedSections[sec.id];
            return (
              <div key={sec.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className="w-full text-[10px] font-bold text-[#F8D7DA] uppercase tracking-wider px-2 py-1 flex items-center justify-between cursor-pointer hover:bg-white/5 rounded-lg transition"
                >
                  <span className="truncate">{t(sec.title)}</span>
                  {isCollapsed ? (
                    <ChevronRight size={12} className="text-[#F8D7DA]/80 shrink-0" />
                  ) : (
                    <ChevronDown size={12} className="text-[#F8D7DA]/80 shrink-0" />
                  )}
                </button>
                {!isCollapsed && (
                  <div className="space-y-0.5">
                    {sec.items.map((item) => {
                      const Icon = item.icon;
                      const active = isItemActive(item.path);
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setSidebarOpen(false)}
                          title={item.name}
                          className={`flex items-center space-x-2.5 px-3 py-1.5 rounded-xl font-medium transition-all ${
                            active
                              ? 'bg-[#FCE8E8] text-[#651B2B] font-bold shadow-sm'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <Icon size={15} className={`shrink-0 ${active ? 'text-[#8F2638]' : 'text-[#F8D7DA]'}`} />
                          <span className="truncate">{t(item.name)}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Current Admin Footer */}
        <div className="p-3 border-t border-[#E8A0A8]/20 bg-[#651B2B]/60 shrink-0">
          <div className="flex items-center space-x-2.5 mb-2 px-1">
            <div className="w-8 h-8 rounded-full bg-[#FCE8E8] text-[#651B2B] flex items-center justify-center text-xs font-bold shadow">
              {(adminUser.name || 'A')[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{adminUser.name || 'Master Super Admin'}</p>
              <p className="text-[10px] text-[#F8D7DA] font-mono uppercase truncate">{adminUser.role || 'SUPER_ADMIN'}</p>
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
            <div className="inline-flex items-center bg-[#651B2B] rounded-full p-0.5 border border-[#E8A0A8]/30">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] transition ${
                  language === 'en'
                    ? 'bg-[#FCE8E8] text-[#651B2B] shadow-xs'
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
                    ? 'bg-[#FCE8E8] text-[#651B2B] shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 py-1.5 text-xs font-medium text-[#F8D7DA] hover:text-white hover:bg-black/20 rounded-lg transition"
          >
            <LogOut size={13} />
            <span>{t('Sign Out ERP')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 bg-[#FFFAFA]">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-[#F1D9DC] sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-[#FFF3F3]"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb */}
            <div className="hidden sm:flex items-center space-x-2 text-xs font-medium text-[#66565A]">
              <span>{t('Admin ERP')}</span>
              <ChevronRight size={14} className="text-[#94858A]" />
              <span className="font-bold text-[#8F2638]">{t(activeTitle)}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Real-Time Language Switcher (EN / हिंदी) */}
            <div
              data-no-translate="true"
              className="inline-flex items-center bg-[#FFF3F3] border border-[#F1D9DC] rounded-full p-0.5 shadow-2xs text-[11px] font-bold"
              role="group"
              aria-label="Language Switcher"
            >
              <Globe size={13} className={`ml-2 mr-1 text-[#8F2638] ${isTranslating ? 'animate-spin' : ''}`} />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all duration-150 ${
                  language === 'en'
                    ? 'bg-[#C94C5A] text-white shadow-2xs'
                    : 'text-[#66565A] hover:text-[#171219]'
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
                    : 'text-[#66565A] hover:text-[#171219]'
                }`}
              >
                हिंदी
              </button>
            </div>

            <div className="hidden sm:flex items-center text-xs space-x-2 bg-[#FCE8E8] px-3 py-1 rounded-full border border-[#F1D9DC]">
              <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></span>
              <span className="font-semibold text-[#8F2638]">Noodle Marketplace Engine: Online</span>
            </div>

            <div className="flex items-center space-x-2 border-l pl-3 border-[#F1D9DC]">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8] uppercase">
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
