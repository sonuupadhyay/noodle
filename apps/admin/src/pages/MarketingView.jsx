import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  Tag,
  Image,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Send,
  Eye,
  Percent,
  Calendar,
  X,
  UploadCloud,
  Store,
  UtensilsCrossed,
  Bell
} from 'lucide-react';

export default function MarketingView() {
  const location = useLocation();
  const navigate = useNavigate();

  const [data, setData] = useState({ banners: [], coupons: [] });
  const [loading, setLoading] = useState(true);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Sync tab with URL query parameter
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = ['banners', 'coupons', 'campaigns', 'vendors', 'foods', 'notifications'];
    if (tab && validTabs.includes(tab)) return tab;
    return 'banners';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location.search]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    navigate(`/admin/marketing?tab=${tabKey}`);
  };

  // New Coupon Form
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    maxDiscountRupees: 100,
    minOrderRupees: 250,
    validUntil: ''
  });

  // New Banner Form
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    imageUrl: '',
    targetUrl: '/explore',
    targetAudience: 'ALL',
    sortOrder: 1
  });

  const fetchMarketing = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/marketing');
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load marketing data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketing();
  }, []);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await api.post('/admin/marketing/coupons', couponForm);
      if (res.success) {
        setShowCouponModal(false);
        setCouponForm({
          code: '',
          discountType: 'PERCENTAGE',
          discountValue: 15,
          maxDiscountRupees: 100,
          minOrderRupees: 250,
          validUntil: ''
        });
        fetchMarketing();
      }
    } catch (err) {
      alert(err.message || 'Failed to create coupon');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleCoupon = async (couponId) => {
    try {
      const res = await api.put(`/admin/marketing/coupons/${couponId}/toggle`);
      if (res.success) fetchMarketing();
    } catch (err) {
      alert(err.message || 'Failed to toggle coupon');
    }
  };

  const handleDeleteCoupon = async (couponId) => {
    if (!window.confirm('Are you sure you want to delete this coupon?')) return;
    try {
      const res = await api.delete(`/admin/marketing/coupons/${couponId}`);
      if (res.success) fetchMarketing();
    } catch (err) {
      alert(err.message || 'Failed to delete coupon');
    }
  };

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await api.post('/admin/marketing/banners', bannerForm);
      if (res.success) {
        setShowBannerModal(false);
        setBannerForm({
          title: '',
          subtitle: '',
          imageUrl: '',
          targetUrl: '/explore',
          targetAudience: 'ALL',
          sortOrder: 1
        });
        fetchMarketing();
      }
    } catch (err) {
      alert(err.message || 'Failed to create banner');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteBanner = async (bannerId) => {
    if (!window.confirm('Delete this banner from customer website?')) return;
    try {
      const res = await api.delete(`/admin/marketing/banners/${bannerId}`);
      if (res.success) fetchMarketing();
    } catch (err) {
      alert(err.message || 'Failed to delete banner');
    }
  };

  const tabs = [
    { id: 'banners', label: '65. Homepage Banners', count: data.banners?.length || 0, icon: Sparkles },
    { id: 'coupons', label: '66. Coupons & Offers', count: data.coupons?.length || 0, icon: Tag },
    { id: 'campaigns', label: '67. Promotional Campaigns', count: 3, icon: Bell },
    { id: 'vendors', label: '68. Featured Vendors', count: 2, icon: Store },
    { id: 'foods', label: '69. Featured Foods', count: 4, icon: UtensilsCrossed },
    { id: 'notifications', label: '70. Push Notifications', count: 5, icon: Bell }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Marketing, Campaigns & Promotions</h1>
          <p className="text-xs text-gray-500">
            Configure discount promo codes, festival specials, homepage promotional banners & passenger campaign messaging
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {activeTab === 'coupons' && (
            <button
              onClick={() => setShowCouponModal(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
            >
              <Plus size={15} />
              <span>Create Coupon Code</span>
            </button>
          )}
          {activeTab === 'banners' && (
            <button
              onClick={() => setShowBannerModal(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
            >
              <Plus size={15} />
              <span>Add Homepage Banner</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none border-b border-gray-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-maroon text-white font-bold shadow-xs'
                  : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white p-12 text-center text-xs text-gray-400">Loading marketing campaigns...</div>
      ) : activeTab === 'coupons' ? (
        /* TAB 66: Coupons List */
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/50 border-b text-gray-700 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Max Benefit</th>
                  <th className="py-3 px-4">Min Order</th>
                  <th className="py-3 px-4">Valid Until</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.coupons?.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-400">
                      No coupons created yet. Click "Create Coupon Code" above.
                    </td>
                  </tr>
                ) : (
                  data.coupons?.map((c) => (
                    <tr key={c._id} className="hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-xs bg-cream text-maroon px-2 py-0.5 rounded border border-saffron/40">
                          {c.code}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-900">
                        {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT`}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {c.maxDiscountPaise ? `₹${(c.maxDiscountPaise / 100).toFixed(2)}` : 'No Cap'}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        ₹{(c.minOrderPaise / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-gray-500 font-mono">
                        {new Date(c.validUntil).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {c.isActive ? 'ACTIVE' : 'PAUSED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleToggleCoupon(c._id)}
                          className="text-[11px] font-bold text-maroon hover:underline"
                        >
                          {c.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteCoupon(c._id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={13} className="inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'banners' ? (
        /* TAB 65: Banners Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.banners?.length === 0 ? (
            <div className="col-span-full bg-white p-12 text-center text-xs text-gray-400 rounded-xl border border-dashed">
              No promotional banners configured. Click "Add Homepage Banner" above.
            </div>
          ) : (
            data.banners?.map((b) => (
              <div key={b._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-40 bg-gray-100 overflow-hidden relative">
                    <img src={b.imageUrl} alt={b.title} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-maroon text-white">
                      {b.targetAudience}
                    </span>
                  </div>
                  <div className="p-4">
                    <h4 className="font-bold text-gray-900 text-sm">{b.title}</h4>
                    {b.subtitle && <p className="text-xs text-gray-500 mt-1">{b.subtitle}</p>}
                    <p className="text-[11px] text-maroon mt-2 font-mono">Link: {b.targetUrl}</p>
                  </div>
                </div>

                <div className="p-4 pt-2 border-t flex items-center justify-between">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${b.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                    {b.isActive ? 'VISIBLE' : 'HIDDEN'}
                  </span>
                  <button
                    onClick={() => handleDeleteBanner(b._id)}
                    className="text-red-600 hover:text-red-800 text-xs font-semibold flex items-center space-x-1"
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === 'campaigns' ? (
        /* TAB 67: Promotional Campaigns */
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-2">67. Seasonal & Festival Jain Food Campaigns</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-cream/40 border rounded-xl space-y-1">
                <span className="font-bold text-maroon text-sm block">Paryushan Parva Satvik Special</span>
                <p className="text-gray-600">Strict Ayambil & Chauvihar compliant hot food delivered at 25+ stations.</p>
                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full inline-block">Active Campaign</span>
              </div>
              <div className="p-4 bg-cream/40 border rounded-xl space-y-1">
                <span className="font-bold text-maroon text-sm block">Mahavir Jayanti Ahimsa Feast</span>
                <p className="text-gray-600">Flat 20% discount on family satvik thalis across Indian Railways.</p>
                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full inline-block">Scheduled</span>
              </div>
              <div className="p-4 bg-cream/40 border rounded-xl space-y-1">
                <span className="font-bold text-maroon text-sm block">Tirth Yatra Express Discount</span>
                <p className="text-gray-600">Exclusive group discounts for pilgrims traveling to Palitana & Sammet Shikharji.</p>
                <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full inline-block">Active Campaign</span>
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'vendors' ? (
        /* TAB 68: Featured Vendors */
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-2">68. Featured Jain Kitchens on Passenger Portal</h3>
            <p className="text-xs text-gray-500 mb-4">Highlight certified partner kitchens on homepage and station landing screens.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 border rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">Shree Mahavir Satvik Rasoi</h4>
                  <p className="text-gray-500 text-[11px]">Bhopal Jn (BPL) • 4.9 Rating</p>
                </div>
                <span className="px-2 py-1 bg-amber-100 text-amber-900 font-bold text-[10px] rounded-full">Featured Hero</span>
              </div>
              <div className="p-4 border rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">Ahimsa Jain Bhojanalaya</h4>
                  <p className="text-gray-500 text-[11px]">Ratlam Jn (RTM) • 4.8 Rating</p>
                </div>
                <span className="px-2 py-1 bg-amber-100 text-amber-900 font-bold text-[10px] rounded-full">Featured Hero</span>
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'foods' ? (
        /* TAB 69: Featured Foods */
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-2">69. Featured Dishes & Chef Specials</h3>
            <p className="text-xs text-gray-500 mb-4">Promoted dishes prominently displayed in quick order recommendation trays.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {['Royal Jain Executive Thali', 'Special Jain Paneer Butter Masala', 'Satvik Dal Khichdi Bowl', 'Kesar Peda & Mawa Sweet Box'].map((dish, idx) => (
                <div key={idx} className="p-3 border rounded-xl bg-cream/20">
                  <span className="font-bold text-gray-900 block truncate">{dish}</span>
                  <span className="text-[10px] text-green-700 font-semibold block mt-1">100% Satvik Verified</span>
                  <span className="text-[10px] text-maroon font-bold">Trending Recommendation</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* TAB 70: Push Notifications */
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-gray-900">70. Passenger Push & SMS Alert System</h3>
            <p className="text-xs text-gray-500">Automated event triggers for train approach alerts, kitchen preparation, and delivery OTP.</p>
            <div className="space-y-2 text-xs">
              <div className="p-3 border rounded-xl flex items-center justify-between bg-gray-50">
                <div>
                  <span className="font-bold text-gray-800">Train Approaching Delivery Station (30 Mins Out)</span>
                  <p className="text-[11px] text-gray-500">SMS + WhatsApp + Push: "Your train is arriving at Bhopal Jn in 30 mins. Runner ready on platform."</p>
                </div>
                <span className="text-green-700 font-bold text-[10px] bg-green-100 px-2 py-0.5 rounded-full">Automated Live</span>
              </div>
              <div className="p-3 border rounded-xl flex items-center justify-between bg-gray-50">
                <div>
                  <span className="font-bold text-gray-800">Order Out for Berth Delivery</span>
                  <p className="text-[11px] text-gray-500">SMS + WhatsApp: "Your food is packed with Ahimsa tamper-proof seal. Runner OTP: [OTP]."</p>
                </div>
                <span className="text-green-700 font-bold text-[10px] bg-green-100 px-2 py-0.5 rounded-full">Automated Live</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Coupon Modal */}
      {showCouponModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                <Tag className="text-maroon" size={18} />
                <span>Create New Discount Coupon</span>
              </h3>
              <button onClick={() => setShowCouponModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Coupon Promo Code (e.g. JAINRAIL20)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SATVIK15"
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border rounded-lg uppercase font-mono font-bold focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Discount Type</label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FLAT">Flat Cash (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Discount Value</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg font-bold focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Max Cap (₹)</label>
                  <input
                    type="number"
                    value={couponForm.maxDiscountRupees}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscountRupees: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Min Order (₹)</label>
                  <input
                    type="number"
                    value={couponForm.minOrderRupees}
                    onChange={(e) => setCouponForm({ ...couponForm, minOrderRupees: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Valid Until Date</label>
                <input
                  type="date"
                  required
                  value={couponForm.validUntil}
                  onChange={(e) => setCouponForm({ ...couponForm, validUntil: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCouponModal(false)}
                  className="px-4 py-2 border rounded-lg font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-maroon text-white font-bold rounded-lg shadow hover:bg-maroon-dark transition disabled:opacity-50"
                >
                  {actionLoading ? 'Creating...' : 'Launch Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Banner Modal */}
      {showBannerModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                <Sparkles className="text-maroon" size={18} />
                <span>Add Homepage Banner</span>
              </h3>
              <button onClick={() => setShowBannerModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateBanner} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Banner Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100% Satvik Ahimsa Bhojan On-Train"
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Subtitle / Callout</label>
                <input
                  type="text"
                  placeholder="e.g. Pure Jain meals delivered at next junction"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Image URL (Cloudinary or Web)</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={bannerForm.imageUrl}
                  onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Click URL</label>
                  <input
                    type="text"
                    value={bannerForm.targetUrl}
                    onChange={(e) => setBannerForm({ ...bannerForm, targetUrl: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Audience</label>
                  <select
                    value={bannerForm.targetAudience}
                    onChange={(e) => setBannerForm({ ...bannerForm, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  >
                    <option value="ALL">All Passengers</option>
                    <option value="NEW_USERS">New Passengers</option>
                    <option value="RETURNING">Returning Yatris</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowBannerModal(false)}
                  className="px-4 py-2 border rounded-lg font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-maroon text-white font-bold rounded-lg shadow hover:bg-maroon-dark transition disabled:opacity-50"
                >
                  {actionLoading ? 'Publishing...' : 'Publish Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
