import React, { useState, useEffect } from 'react';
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
  UploadCloud
} from 'lucide-react';

export default function MarketingView() {
  const [data, setData] = useState({ banners: [], coupons: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('coupons');
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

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
          {activeTab === 'coupons' ? (
            <button
              onClick={() => setShowCouponModal(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition"
            >
              <Plus size={15} />
              <span>Create Coupon Code</span>
            </button>
          ) : (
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

      {/* Tabs */}
      <div className="flex border-b text-xs font-semibold space-x-6">
        <button
          onClick={() => setActiveTab('coupons')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'coupons'
              ? 'border-maroon text-maroon font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          Discount Coupons & Offers ({data.coupons.length})
        </button>
        <button
          onClick={() => setActiveTab('banners')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'banners'
              ? 'border-maroon text-maroon font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          Homepage Banners & Festival Sliders ({data.banners.length})
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white p-12 text-center text-xs text-gray-400">Loading marketing campaigns...</div>
      ) : activeTab === 'coupons' ? (
        /* Coupons List */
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
                {data.coupons.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-400">
                      No coupons created yet. Click "Create Coupon Code" above.
                    </td>
                  </tr>
                ) : (
                  data.coupons.map((c) => (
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
      ) : (
        /* Banners Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.banners.length === 0 ? (
            <div className="col-span-full bg-white p-12 text-center text-xs text-gray-400 rounded-xl border border-dashed">
              No promotional banners configured. Click "Add Homepage Banner" above.
            </div>
          ) : (
            data.banners.map((b) => (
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
                    <option value="FLAT">Flat Rupees (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Discount Value</label>
                  <input
                    type="number"
                    required
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Max Cap (₹)</label>
                  <input
                    type="number"
                    value={couponForm.maxDiscountRupees}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscountRupees: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Min Order Value (₹)</label>
                  <input
                    type="number"
                    value={couponForm.minOrderRupees}
                    onChange={(e) => setCouponForm({ ...couponForm, minOrderRupees: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={couponForm.validUntil}
                  onChange={(e) => setCouponForm({ ...couponForm, validUntil: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowCouponModal(false)}
                  className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-maroon text-white font-bold rounded-lg hover:bg-maroon-dark transition"
                >
                  {actionLoading ? 'Creating...' : 'Create Coupon'}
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
                <Image className="text-maroon" size={18} />
                <span>Add Homepage Banner</span>
              </h3>
              <button onClick={() => setShowBannerModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateBanner} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Headline Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shuddh Paryushan Parv Specials"
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Subtitle / Tagline</label>
                <input
                  type="text"
                  placeholder="e.g. Order Satvik thalis delivered to your train seat"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Image URL (Cloudinary / CDN)</label>
                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/..."
                  value={bannerForm.imageUrl}
                  onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Link</label>
                  <input
                    type="text"
                    value={bannerForm.targetUrl}
                    onChange={(e) => setBannerForm({ ...bannerForm, targetUrl: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Segment</label>
                  <select
                    value={bannerForm.targetAudience}
                    onChange={(e) => setBannerForm({ ...bannerForm, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                  >
                    <option value="ALL">All Passengers</option>
                    <option value="NEW_USERS">New Users</option>
                    <option value="FESTIVAL_SPECIAL">Festival Special</option>
                    <option value="PREMIUM">Premium Trains</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowBannerModal(false)}
                  className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-maroon text-white font-bold rounded-lg hover:bg-maroon-dark transition"
                >
                  {actionLoading ? 'Saving...' : 'Add Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

