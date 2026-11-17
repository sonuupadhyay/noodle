import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import {
  UtensilsCrossed,
  Plus,
  Check,
  Trash2,
  Edit,
  X,
  Upload,
  Clock,
  Sparkles,
  ShieldCheck,
  Tag
} from 'lucide-react';

export default function VendorMenu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [menu, setMenu] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const initialFormState = {
    name: '',
    description: '',
    categoryId: '',
    priceRupees: '',
    discountPriceRupees: '',
    prepTimeMinutes: 20,
    portionSize: '1 Serving Box',
    imageUrl: '',
    ingredients: '',
    jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables']
  };

  const [formData, setFormData] = useState(initialFormState);

  const availableJainTags = [
    'Pure Satvik',
    'No Onion',
    'No Garlic',
    'No Root Vegetables',
    'Temple Style',
    'Swamivatsalya',
    'Homemade',
    'Less Oil',
    'Less Spicy',
    'Fasting Food'
  ];

  const fetchMenu = async () => {
    setLoading(true);
    try {
      const [menuRes, catRes] = await Promise.all([
        api.get('/vendor/menu'),
        api.get('/food/categories')
      ]);
      if (menuRes.success) setMenu(menuRes.data || []);
      if (catRes.success) {
        setCategories(catRes.data || []);
        if (catRes.data.length > 0 && !formData.categoryId) {
          setFormData((prev) => ({ ...prev, categoryId: catRes.data[0]._id }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    const data = new FormData();
    data.append('file', file);
    data.append('folder', 'jain-food-menu');

    try {
      const res = await api.post('/upload/image', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.success && res.data?.url) {
        setFormData(prev => ({ ...prev, imageUrl: res.data.url }));
      }
    } catch (err) {
      alert(err.message || 'Image upload failed. You can paste an image URL instead.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        categoryId: formData.categoryId,
        priceRupees: parseFloat(formData.priceRupees),
        discountPriceRupees: formData.discountPriceRupees ? parseFloat(formData.discountPriceRupees) : undefined,
        prepTimeMinutes: parseInt(formData.prepTimeMinutes, 10),
        portionSize: formData.portionSize,
        imageUrl: formData.imageUrl || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80',
        ingredients: formData.ingredients.split(',').map(s => s.trim()).filter(Boolean),
        jainTags: formData.jainTags
      };

      if (editingItem) {
        const res = await api.put(`/vendor/menu/${editingItem._id}`, payload);
        if (res.success) {
          setShowAddModal(false);
          setEditingItem(null);
          setFormData(initialFormState);
          fetchMenu();
        }
      } else {
        const res = await api.post('/vendor/menu', payload);
        if (res.success) {
          setShowAddModal(false);
          setFormData(initialFormState);
          fetchMenu();
        }
      }
    } catch (err) {
      alert(err.message || 'Failed to save menu item');
    }
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      categoryId: item.category?._id || item.category || '',
      priceRupees: (item.pricePaise / 100).toString(),
      discountPriceRupees: item.discountPricePaise ? (item.discountPricePaise / 100).toString() : '',
      prepTimeMinutes: item.prepTimeMinutes || 20,
      portionSize: item.portionSize || '1 Serving Box',
      imageUrl: item.imageUrl || '',
      ingredients: item.ingredients?.join(', ') || '',
      jainTags: item.jainTags || ['Pure Satvik', 'No Onion', 'No Garlic']
    });
    setShowAddModal(true);
  };

  const handleToggleAvailability = async (item) => {
    try {
      const res = await api.put(`/vendor/menu/${item._id}`, { isAvailable: !item.isAvailable });
      if (res.success) {
        fetchMenu();
      }
    } catch (err) {
      alert(err.message || 'Update failed');
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Remove this food item from your kitchen menu?')) return;
    try {
      const res = await api.delete(`/vendor/menu/${itemId}`);
      if (res.success) {
        fetchMenu();
      }
    } catch (err) {
      alert(err.message || 'Delete failed');
    }
  };

  const toggleTag = (tag) => {
    if (formData.jainTags.includes(tag)) {
      setFormData(prev => ({ ...prev, jainTags: prev.jainTags.filter(t => t !== tag) }));
    } else {
      setFormData(prev => ({ ...prev, jainTags: [...prev.jainTags, tag] }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Menu & Food Catalog</h1>
          <p className="text-xs text-gray-500">Manage pure Jain Satvik dishes, prices & instant availability</p>
        </div>
        <button
          onClick={() => { setEditingItem(null); setFormData(initialFormState); setShowAddModal(true); }}
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow"
        >
          <Plus size={14} />
          <span>Add New Dish</span>
        </button>
      </div>

      {/* Category Filter Pills (Navigation Item 10) */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-semibold">
        <button
          onClick={() => setSelectedCategory('ALL')}
          className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
            selectedCategory === 'ALL'
              ? 'bg-maroon text-white font-bold'
              : 'bg-white border text-gray-600 hover:bg-gray-50'
          }`}
        >
          All Dishes ({menu.length})
        </button>
        {categories.map((c) => {
          const count = menu.filter((item) => (item.category?._id || item.category) === c._id).length;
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

      {/* Menu Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : menu.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-gray-200">
          <UtensilsCrossed size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No dishes listed in your kitchen menu yet.</p>
          <button
            onClick={() => { setEditingItem(null); setFormData(initialFormState); setShowAddModal(true); }}
            className="mt-3 px-4 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow"
          >
            + Add First Satvik Dish
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {menu
            .filter((item) => {
              if (selectedCategory === 'ALL') return true;
              return (item.category?._id || item.category) === selectedCategory;
            })
            .map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition text-xs"
            >
              <div>
                <div className="h-44 relative bg-cream overflow-hidden">
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  <span className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold shadow ${
                    item.isAvailable ? 'bg-green-700 text-white' : 'bg-red-700 text-white'
                  }`}>
                    {item.isAvailable ? 'Available' : 'Out of Stock'}
                  </span>
                  <span className="absolute bottom-2 right-2 px-2.5 py-1 bg-maroon text-white font-bold text-xs rounded-lg shadow">
                    ₹{((item.discountPricePaise || item.pricePaise) / 100).toFixed(2)}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-sm text-gray-900">{item.name}</h3>
                    <span className="text-[10px] text-gray-400 uppercase font-semibold">{item.category?.name || 'Meal'}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 line-clamp-2">{item.description}</p>

                  <div className="flex items-center space-x-2 text-[10px] text-gray-400">
                    <Clock size={12} className="text-maroon" />
                    <span>Prep: {item.prepTimeMinutes} mins</span>
                    <span>•</span>
                    <span>Portion: {item.portionSize}</span>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {item.jainTags?.map((tag) => (
                      <span key={tag} className="px-1.5 py-0.5 bg-green-50 text-green-800 text-[9px] font-semibold rounded border border-green-200">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleToggleAvailability(item)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-[10px] transition ${
                    item.isAvailable
                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                      : 'bg-green-50 text-green-700 hover:bg-green-100'
                  }`}
                >
                  {item.isAvailable ? 'Mark Sold Out' : 'Mark Available'}
                </button>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => handleOpenEdit(item)}
                    className="p-1.5 text-gray-500 hover:text-maroon hover:bg-gray-100 rounded-lg transition"
                    title="Edit dish"
                  >
                    <Edit size={15} />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item._id)}
                    className="p-1.5 text-gray-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                    title="Delete dish"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD / EDIT FOOD ITEM MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border space-y-4 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-base text-maroon font-display">
                {editingItem ? 'Edit Dish Details' : 'Add New Pure Satvik Dish'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Shahi Jain Paneer Thali"
                  className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe meal items (e.g. 4 Butter Phulkas, Paneer Gravy, Dal Tadka, Jeera Rice)..."
                  className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Category *</label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Portion Size</label>
                  <input
                    type="text"
                    value={formData.portionSize}
                    onChange={(e) => setFormData({ ...formData, portionSize: e.target.value })}
                    placeholder="1 Executive Thali / 500g"
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Regular Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={formData.priceRupees}
                    onChange={(e) => setFormData({ ...formData, priceRupees: e.target.value })}
                    placeholder="250"
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Discount Price (₹)</label>
                  <input
                    type="number"
                    value={formData.discountPriceRupees}
                    onChange={(e) => setFormData({ ...formData, discountPriceRupees: e.target.value })}
                    placeholder="220"
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Prep Time (Mins)</label>
                  <input
                    type="number"
                    value={formData.prepTimeMinutes}
                    onChange={(e) => setFormData({ ...formData, prepTimeMinutes: e.target.value })}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Ingredients (Comma-separated)</label>
                <input
                  type="text"
                  value={formData.ingredients}
                  onChange={(e) => setFormData({ ...formData, ingredients: e.target.value })}
                  placeholder="Fresh Paneer, Tomatoes, Desi Ghee, Cashew Paste, Wheat Flour"
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              {/* Image Upload / URL */}
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Dish Photo (Cloudinary Upload or URL)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 p-2.5 border rounded-xl text-xs font-mono"
                  />
                  <label className="px-3 py-2 bg-cream hover:bg-saffron/20 border border-saffron/40 text-maroon rounded-xl font-bold cursor-pointer flex items-center space-x-1 shrink-0">
                    <Upload size={14} />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Jain Ahimsa Declarations */}
              <div>
                <label className="block text-gray-700 font-bold mb-1.5 uppercase text-[10px] tracking-wider">
                  Select Ahimsa Compliance Badges:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {availableJainTags.map((tag) => {
                    const selected = formData.jainTags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition ${
                          selected
                            ? 'bg-green-700 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {selected ? '✓ ' : ''}{tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold shadow"
                >
                  {editingItem ? 'Save Changes' : 'Add to Kitchen Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
