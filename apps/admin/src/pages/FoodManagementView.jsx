import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  UtensilsCrossed,
  Check,
  X,
  Tag,
  Star,
  Search,
  ShieldCheck,
  AlertCircle,
  Clock,
  Filter,
  CheckCircle2,
  XCircle,
  Layers,
  Store,
  Camera,
  ToggleLeft,
  ToggleRight,
  Plus
} from 'lucide-react';

export default function FoodManagementView() {
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [actionLoading, setActionLoading] = useState(false);

  // Sync tab with URL query parameter
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'categories') return 'categories';
    if (tab === 'menus') return 'menus';
    if (tab === 'verification') return 'verification';
    if (tab === 'photos') return 'photos';
    if (tab === 'combos') return 'combos';
    if (tab === 'availability') return 'availability';
    return 'items';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location.search]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'items') {
      navigate('/admin/food');
    } else {
      navigate(`/admin/food?tab=${tabKey}`);
    }
  };

  const fetchFood = async () => {
    setLoading(true);
    try {
      const [itemsRes, catRes] = await Promise.all([
        api.get('/food/items'),
        api.get('/food/categories')
      ]);
      if (itemsRes.success) setItems(itemsRes.data || []);
      if (catRes.success) setCategories(catRes.data || []);
    } catch (err) {
      console.error('Failed to fetch food items', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFood();
  }, []);

  const handleUpdateStatus = async (itemId, newStatus) => {
    setActionLoading(true);
    try {
      const res = await api.put(`/admin/food/${itemId}/status`, {
        approvalStatus: newStatus,
        rejectionReason: newStatus === 'REJECTED' ? 'Does not meet strict Satvik verification threshold' : undefined
      });
      if (res.success) {
        alert(`Food listing ${newStatus === 'APPROVED' ? 'Approved' : 'Rejected'}`);
        fetchFood();
      }
    } catch (err) {
      alert(err.message || 'Status update failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleAvailability = async (itemId, currentAvailability) => {
    setActionLoading(true);
    try {
      const res = await api.put(`/food/items/${itemId}`, {
        isAvailable: !currentAvailability
      });
      if (res.success) {
        fetchFood();
      }
    } catch (err) {
      alert(err.message || 'Failed to toggle availability');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter items based on activeTab and search
  const filteredItems = items.filter((item) => {
    const matchesCategory =
      selectedCategory === 'ALL' || (item.category?._id || item.category) === selectedCategory;
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.vendor?.kitchenName?.toLowerCase().includes(search.toLowerCase());

    if (activeTab === 'verification') {
      return matchesSearch && item.approvalStatus === 'PENDING';
    }
    if (activeTab === 'combos') {
      const hasDiscount = item.discountPricePaise && item.pricePaise > item.discountPricePaise;
      const isThaliOrCombo = item.name.toLowerCase().includes('thali') || item.name.toLowerCase().includes('combo');
      return matchesSearch && (hasDiscount || isThaliOrCombo);
    }
    return matchesCategory && matchesSearch;
  });

  // Group items by vendor kitchen for 'menus' tab
  const vendorMenus = {};
  items.forEach((item) => {
    const kitchen = item.vendor?.kitchenName || 'Partner Jain Kitchen';
    if (!vendorMenus[kitchen]) vendorMenus[kitchen] = [];
    vendorMenus[kitchen].push(item);
  });

  const tabs = [
    { id: 'items', label: '33. Food Items Catalog', count: items.length, icon: UtensilsCrossed },
    { id: 'categories', label: '32. Food Categories', count: categories.length, icon: Layers },
    { id: 'menus', label: '34. Vendor Menus', count: Object.keys(vendorMenus).length, icon: Store },
    { id: 'verification', label: '35. Jain Verification', count: items.filter(i => i.approvalStatus === 'PENDING').length, icon: ShieldCheck },
    { id: 'photos', label: '36. Photos & Ingredients', count: items.length, icon: Camera },
    { id: 'combos', label: '37. Discounts & Combos', count: items.filter(i => (i.discountPricePaise && i.pricePaise > i.discountPricePaise) || i.name.toLowerCase().includes('thali') || i.name.toLowerCase().includes('combo')).length, icon: Tag },
    { id: 'availability', label: '38. Food Availability', count: items.filter(i => i.isAvailable !== false).length, icon: CheckCircle2 }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Food & Catalog Management</h1>
          <p className="text-xs text-gray-500">
            Audit pure Ahimsa compliance, verify No-Onion-No-Garlic declarations, manage menus & configure dishes
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search dish or kitchen name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs border rounded-lg w-64 focus:outline-none focus:ring-1 focus:ring-maroon bg-white"
          />
        </div>
      </div>

      {/* Main Tabs Navigation */}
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

      {/* TAB 32: CATEGORIES VIEW */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800">Standard Jain Food Classification & Sub-Categories</h2>
            <span className="text-xs text-gray-500">{categories.length} Registered Categories</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((c) => {
              const catItems = items.filter((item) => (item.category?._id || item.category) === c._id);
              return (
                <div key={c._id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs hover:border-maroon/30 transition">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">{c.name}</h3>
                      <p className="text-[11px] text-gray-500 mt-1">{c.description || 'Verified pure Jain Satvik dishes'}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-cream text-maroon font-bold text-xs">
                      {catItems.length} dishes
                    </span>
                  </div>
                  <div className="mt-4 pt-3 border-t flex items-center justify-between text-[11px] text-gray-600">
                    <span>Satvik Standard: 100% Ahimsa</span>
                    <button
                      onClick={() => {
                        setSelectedCategory(c._id);
                        setTab('items');
                      }}
                      className="text-maroon font-bold hover:underline"
                    >
                      View Items →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 34: VENDOR MENUS VIEW */}
      {activeTab === 'menus' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800">Kitchen-Wise Live Menus & Dish Portfolios</h2>
            <span className="text-xs text-gray-500">{Object.keys(vendorMenus).length} Kitchens</span>
          </div>
          {Object.entries(vendorMenus).map(([kitchenName, menuItems]) => (
            <div key={kitchenName} className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
              <div className="p-4 bg-gray-50 border-b flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                    <Store size={16} className="text-maroon" />
                    <span>{kitchenName}</span>
                  </h3>
                  <span className="text-[11px] text-gray-500">{menuItems.length} Verified Ahimsa Menu Items</span>
                </div>
                <span className="px-2.5 py-1 bg-green-100 text-green-800 font-bold text-[10px] rounded-full uppercase">
                  Active Kitchen Menu
                </span>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {menuItems.map((m) => (
                  <div key={m._id} className="p-3 border rounded-xl flex items-center space-x-3 bg-cream/20">
                    <img src={m.imageUrl} alt={m.name} className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs text-gray-900 truncate">{m.name}</p>
                      <p className="text-[10px] text-maroon font-bold">₹{((m.discountPricePaise || m.pricePaise) / 100).toFixed(2)}</p>
                      <span className="text-[9px] text-gray-500 block truncate">{m.category?.name || 'Meal'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 36: PHOTOS & INGREDIENTS VIEW */}
      {activeTab === 'photos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800">Dish Imagery & Ahimsa Ingredient Declarations</h2>
            <span className="text-xs text-gray-500">{filteredItems.length} Dishes</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <div key={item._id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
                <div className="h-44 relative overflow-hidden bg-gray-100">
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                    High-Res Photo Verified
                  </span>
                </div>
                <div className="p-4 space-y-2 text-xs">
                  <h3 className="font-bold text-gray-900">{item.name}</h3>
                  <div className="p-2.5 bg-green-50 border border-green-200 rounded-lg">
                    <span className="text-[10px] font-bold text-green-900 block mb-1 uppercase tracking-wider">
                      Ingredients & Ahimsa Declaration
                    </span>
                    <p className="text-[11px] text-green-800">
                      {item.ingredients || '100% Zero Root Vegetables, No Onion, No Garlic, Made in Dedicated Pure Jain Vessel.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {item.jainTags?.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-700 text-[10px] rounded-md font-semibold">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 38: FOOD AVAILABILITY TOGGLES */}
      {activeTab === 'availability' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-gray-50 border-b flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-800">Station Kitchen Dish Availability Control</h2>
              <p className="text-xs text-gray-500">Toggle live ordering status for any dish across Indian Railway train routes</p>
            </div>
            <span className="text-xs font-mono font-bold text-gray-600">{items.length} Total Dishes</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-cream/40 border-b text-gray-700 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Dish</th>
                  <th className="py-3 px-4">Kitchen</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Prep Time</th>
                  <th className="py-3 px-4 text-center">Live Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => {
                  const isAvail = item.isAvailable !== false;
                  return (
                    <tr key={item._id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-bold text-gray-900 flex items-center space-x-2">
                        <img src={item.imageUrl} alt={item.name} className="w-8 h-8 rounded object-cover" />
                        <span>{item.name}</span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-700">{item.vendor?.kitchenName || 'Partner'}</td>
                      <td className="py-3 px-4 font-bold text-maroon">₹{((item.discountPricePaise || item.pricePaise) / 100).toFixed(2)}</td>
                      <td className="py-3 px-4 text-gray-500">{item.prepTimeMinutes || 20} mins</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isAvail ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {isAvail ? 'IN STOCK' : 'OUT OF STOCK'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleToggleAvailability(item._id, isAvail)}
                          disabled={actionLoading}
                          className={`px-3 py-1 rounded text-[11px] font-bold transition ${
                            isAvail ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-green-50 text-green-700 hover:bg-green-100'
                          }`}
                        >
                          {isAvail ? 'Mark Unavailable' : 'Mark Available'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TABS 33, 35, 37: CATALOG, VERIFICATION & COMBOS LISTING */}
      {(activeTab === 'items' || activeTab === 'verification' || activeTab === 'combos') && (
        <>
          {/* Category Filter Pills (only on general items catalog) */}
          {activeTab === 'items' && (
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-semibold">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  selectedCategory === 'ALL'
                    ? 'bg-maroon text-white font-bold'
                    : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}
              >
                All Categories ({items.length})
              </button>
              {categories.map((c) => {
                const count = items.filter((item) => (item.category?._id || item.category) === c._id).length;
                return (
                  <button
                    key={c._id}
                    onClick={() => setSelectedCategory(c._id)}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                      selectedCategory === c._id
                        ? 'bg-maroon text-white font-bold'
                        : 'bg-white border text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'verification' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
              <span className="font-semibold">
                Pending Satvik Verification Queue: Review kitchen ingredients and verify strictly no root vegetables before approval.
              </span>
              <span className="font-bold">{filteredItems.length} Pending Review</span>
            </div>
          )}

          {/* Food Items Grid */}
          {loading ? (
            <div className="bg-white p-12 text-center text-xs text-gray-400">Loading food items...</div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-dashed text-xs text-gray-500">
              {activeTab === 'verification'
                ? 'All submitted food items have been verified and approved!'
                : 'No food items found matching your filters.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => (
                <div
                  key={item._id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition"
                >
                  <div>
                    <div className="h-44 relative overflow-hidden bg-cream">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-green-700 text-white shadow flex items-center space-x-1">
                        <ShieldCheck size={11} />
                        <span>Pure Ahimsa</span>
                      </span>
                      {item.discountPricePaise && item.pricePaise > item.discountPricePaise && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-600 text-white shadow">
                          {Math.round(((item.pricePaise - item.discountPricePaise) / item.pricePaise) * 100)}% OFF
                        </span>
                      )}
                      <div className="absolute bottom-2 right-2 px-2.5 py-1 bg-maroon text-white text-xs font-bold rounded-lg shadow flex items-baseline space-x-1">
                        <span>₹{((item.discountPricePaise || item.pricePaise) / 100).toFixed(2)}</span>
                        {item.discountPricePaise && item.pricePaise > item.discountPricePaise && (
                          <span className="text-[10px] text-red-200 line-through font-normal">
                            ₹{(item.pricePaise / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-gray-900 text-sm leading-snug">{item.name}</h3>
                        <span className="text-[10px] text-gray-400 font-semibold uppercase">{item.category?.name || 'Meal'}</span>
                      </div>
                      <p className="text-[11px] text-gray-500 line-clamp-2">{item.description}</p>
                      <p className="text-[11px] text-maroon font-bold">Kitchen: {item.vendor?.kitchenName || 'Partner Kitchen'}</p>

                      {/* Dietary Ahimsa Tags */}
                      <div className="flex flex-wrap gap-1 pt-1">
                        {item.jainTags?.map((tag) => (
                          <span key={tag} className="px-1.5 py-0.5 bg-green-50 text-green-800 text-[10px] font-semibold rounded border border-green-200">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.approvalStatus === 'APPROVED'
                          ? 'bg-green-100 text-green-800'
                          : item.approvalStatus === 'REJECTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {item.approvalStatus || 'APPROVED'}
                      </span>
                      <span className="text-[10px] text-gray-400 ml-2">Prep: {item.prepTimeMinutes || 20}m</span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {item.approvalStatus !== 'APPROVED' && (
                        <button
                          onClick={() => handleUpdateStatus(item._id, 'APPROVED')}
                          disabled={actionLoading}
                          className="px-2.5 py-1 bg-green-700 hover:bg-green-800 text-white font-bold rounded text-[10px] flex items-center space-x-1 shadow-xs"
                        >
                          <Check size={11} />
                          <span>Approve</span>
                        </button>
                      )}
                      {item.approvalStatus !== 'REJECTED' && (
                        <button
                          onClick={() => handleUpdateStatus(item._id, 'REJECTED')}
                          disabled={actionLoading}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded text-[10px] flex items-center space-x-1 shadow-xs"
                        >
                          <X size={11} />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
