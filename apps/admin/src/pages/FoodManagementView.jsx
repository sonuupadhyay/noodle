import React, { useState, useEffect } from 'react';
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
  XCircle
} from 'lucide-react';

export default function FoodManagementView() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [actionLoading, setActionLoading] = useState(false);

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

  const filteredItems = items.filter((item) => {
    const matchesCategory =
      selectedCategory === 'ALL' || (item.category?._id || item.category) === selectedCategory;
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.vendor?.kitchenName?.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Jain Food Items & Dietary Claims Oversight</h1>
          <p className="text-xs text-gray-500">
            Audit pure Ahimsa compliance, verify No-Onion-No-Garlic declarations & approve partner kitchen dishes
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
            className="pl-8 pr-3 py-1.5 text-xs border rounded-lg w-64 focus:outline-none focus:ring-1 focus:ring-maroon"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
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

      {/* Food Items Grid */}
      {loading ? (
        <div className="bg-white p-12 text-center text-xs text-gray-400">Loading food items...</div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed text-xs text-gray-500">
          No food items found matching your filters.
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
    </div>
  );
}
