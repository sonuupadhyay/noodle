import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { compressImageFile, compressToDataUrl } from '../utils/imageCompressor';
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
  Tag,
  Layers,
  MapPin,
  Train,
  Search,
  Truck,
  Star
} from 'lucide-react';

export default function VendorMenu({ defaultTab }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || defaultTab || 'menu';
  const isCategoriesTab = currentTab === 'categories';

  const [menu, setMenu] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Category Creation Modal state
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    description: '',
    imageUrl: '',
    sortOrder: 0
  });
  const [savingCategory, setSavingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState('');

  // Inline category interface state inside Add Dish modal
  const [showInlineCategory, setShowInlineCategory] = useState(false);
  const [inlineCategoryName, setInlineCategoryName] = useState('');
  const [inlineCategoryImage, setInlineCategoryImage] = useState('');
  const [uploadingInlineCategory, setUploadingInlineCategory] = useState(false);
  const [savingInlineCategory, setSavingInlineCategory] = useState(false);

  const DEFAULT_POPULAR_STATIONS = [
    { stationCode: 'NDLS', stationName: 'New Delhi', city: 'Delhi' },
    { stationCode: 'BPL', stationName: 'Bhopal Junction', city: 'Bhopal' },
    { stationCode: 'RKMP', stationName: 'Rani Kamalapati', city: 'Bhopal' },
    { stationCode: 'KOTA', stationName: 'Kota Junction', city: 'Kota' },
    { stationCode: 'RTM', stationName: 'Ratlam Junction', city: 'Ratlam' },
    { stationCode: 'BRC', stationName: 'Vadodara Junction', city: 'Vadodara' },
    { stationCode: 'ST', stationName: 'Surat', city: 'Surat' },
    { stationCode: 'MMCT', stationName: 'Mumbai Central', city: 'Mumbai' },
    { stationCode: 'BVI', stationName: 'Borivali', city: 'Mumbai' },
    { stationCode: 'ADI', stationName: 'Ahmedabad Junction', city: 'Ahmedabad' },
    { stationCode: 'ET', stationName: 'Itarsi Junction', city: 'Itarsi' },
    { stationCode: 'NGP', stationName: 'Nagpur Junction', city: 'Nagpur' },
    { stationCode: 'CNB', stationName: 'Kanpur Central', city: 'Kanpur' },
    { stationCode: 'PRYJ', stationName: 'Prayagraj Junction', city: 'Prayagraj' },
    { stationCode: 'DDU', stationName: 'Pt. Deen Dayal Upadhyaya', city: 'Mughalsarai' },
    { stationCode: 'PNBE', stationName: 'Patna Junction', city: 'Patna' },
    { stationCode: 'HWH', stationName: 'Howrah Junction', city: 'Kolkata' },
    { stationCode: 'JP', stationName: 'Jaipur Junction', city: 'Jaipur' },
    { stationCode: 'BSB', stationName: 'Varanasi Junction', city: 'Varanasi' },
    { stationCode: 'LKO', stationName: 'Lucknow Charbagh', city: 'Lucknow' }
  ];

  const initialFormState = {
    name: '',
    description: '',
    categoryId: '',
    priceRupees: '',
    discountPriceRupees: '',
    discountOffRupees: '',
    discountPercent: '',
    deliveryChargeRupees: '0',
    prepTimeMinutes: 20,
    portionSize: '1 Serving Box',
    imageUrl: '',
    ingredients: '',
    deliveryStations: [],
    jainTags: ['Pure Satvik', 'No Onion', 'No Garlic', 'No Root Vegetables']
  };

  const [formData, setFormData] = useState(initialFormState);
  const [stationList, setStationList] = useState(DEFAULT_POPULAR_STATIONS);
  const [vendorStations, setVendorStations] = useState([]);
  const [stationInput, setStationInput] = useState('');
  const [showStationDropdown, setShowStationDropdown] = useState(false);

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
      const [menuRes, catRes, stnRes, profileRes] = await Promise.all([
        api.get('/vendor/menu'),
        api.get('/food/categories'),
        api.get('/railway/stations').catch(() => ({ success: false })),
        api.get('/vendor/profile').catch(() => ({ success: false }))
      ]);
      if (menuRes.success) setMenu(menuRes.data || []);
      if (catRes.success) {
        setCategories(catRes.data || []);
        if (catRes.data.length > 0 && !formData.categoryId) {
          setFormData((prev) => ({ ...prev, categoryId: catRes.data[0]._id }));
        }
      }
      if (stnRes.success && Array.isArray(stnRes.data) && stnRes.data.length > 0) {
        setStationList(stnRes.data);
      }
      if (profileRes.success && profileRes.data?.deliveryStations) {
        setVendorStations(profileRes.data.deliveryStations);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestedStation = (code) => {
    if (!code) return;
    const cleanCode = code.trim().toUpperCase();
    setFormData(prev => {
      const existing = prev.deliveryStations || [];
      if (existing.includes(cleanCode)) return prev;
      return { ...prev, deliveryStations: [...existing, cleanCode] };
    });
    setStationInput('');
    setShowStationDropdown(false);
  };

  const handleAddCustomStation = () => {
    const raw = stationInput.trim();
    if (!raw) return;
    // Extract code or sanitize
    let code = raw.toUpperCase();
    if (code.includes('-')) {
      code = code.split('-')[0].trim();
    }
    setFormData(prev => {
      const existing = prev.deliveryStations || [];
      if (existing.includes(code)) return prev;
      return { ...prev, deliveryStations: [...existing, code] };
    });
    setStationInput('');
    setShowStationDropdown(false);
  };

  const handleRemoveStation = (code) => {
    setFormData(prev => ({
      ...prev,
      deliveryStations: (prev.deliveryStations || []).filter(s => s !== code)
    }));
  };

  const handleAddAllVendorStations = () => {
    if (!vendorStations || vendorStations.length === 0) {
      alert('No delivery stations registered in your kitchen profile yet.');
      return;
    }
    setFormData(prev => {
      const existing = new Set(prev.deliveryStations || []);
      vendorStations.forEach(s => existing.add(s.toUpperCase()));
      return { ...prev, deliveryStations: Array.from(existing) };
    });
  };

  const filteredStationSuggestions = stationList.filter(s => {
    const q = stationInput.trim().toLowerCase();
    if (!q) return true;
    return (
      s.stationCode.toLowerCase().includes(q) ||
      (s.stationName && s.stationName.toLowerCase().includes(q)) ||
      (s.city && s.city.toLowerCase().includes(q))
    );
  }).slice(0, 8);

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);

    try {
      const processedFile = await compressImageFile(file, 1280, 0.78);
      const data = new FormData();
      data.append('image', processedFile);
      data.append('file', processedFile);
      data.append('folder', 'jain-food-menu');

      const res = await api.post('/upload/image', data, { timeout: 15000 });
      if (res.success && res.data?.url) {
        setFormData(prev => ({ ...prev, imageUrl: res.data.url }));
      }
    } catch (err) {
      try {
        const compactDataUrl = await compressToDataUrl(file, 1200, 0.75);
        setFormData(prev => ({ ...prev, imageUrl: compactDataUrl }));
      } catch (readErr) {
        alert(err.message || 'Image upload failed. Please try a different image.');
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCategoryImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingCategoryImage(true);
    setCategoryError('');

    try {
      const processedFile = await compressImageFile(file, 1280, 0.78);
      const data = new FormData();
      data.append('image', processedFile);
      data.append('file', processedFile);
      data.append('folder', 'jain-categories');

      const res = await api.post('/upload/image', data, { timeout: 15000 });
      if (res.success && res.data?.url) {
        setCategoryFormData(prev => ({ ...prev, imageUrl: res.data.url }));
      }
    } catch (err) {
      try {
        const compactDataUrl = await compressToDataUrl(file, 1200, 0.75);
        setCategoryFormData(prev => ({ ...prev, imageUrl: compactDataUrl }));
      } catch (readErr) {
        setCategoryError(err.message || 'Image upload failed. Please try a different image.');
      }
    } finally {
      setUploadingCategoryImage(false);
    }
  };

  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryFormData({
      name: '',
      description: '',
      imageUrl: '',
      sortOrder: categories.length + 1
    });
    setCategoryError('');
    setShowAddCategoryModal(true);
  };

  const handleEditCategory = (cat, e) => {
    if (e) e.stopPropagation();
    setEditingCategory(cat);
    setCategoryFormData({
      name: cat.name || '',
      description: cat.description || '',
      imageUrl: cat.imageUrl || '',
      sortOrder: cat.sortOrder || 0
    });
    setCategoryError('');
    setShowAddCategoryModal(true);
  };

  const handleDeleteCategory = async (catId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete or deactivate this category?')) return;
    try {
      const res = await api.delete(`/food/categories/${catId}`);
      if (res.success) {
        await fetchMenu();
      }
    } catch (err) {
      alert(err.message || 'Failed to delete category');
    }
  };

  const handleSaveCategory = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!categoryFormData.name.trim()) {
      setCategoryError('Category name is required.');
      return;
    }
    setSavingCategory(true);
    setCategoryError('');
    try {
      if (editingCategory) {
        const res = await api.put(`/food/categories/${editingCategory._id}`, categoryFormData);
        if (res.success) {
          setShowAddCategoryModal(false);
          await fetchMenu();
        }
      } else {
        const res = await api.post('/food/categories', categoryFormData);
        if (res.success) {
          setShowAddCategoryModal(false);
          const newCat = res.data;
          await fetchMenu();
          if (newCat?._id) {
            setFormData(prev => ({ ...prev, categoryId: newCat._id }));
          }
        }
      }
    } catch (err) {
      setCategoryError(err.message || 'Failed to save category');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleInlineCategoryUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingInlineCategory(true);

    try {
      const processedFile = await compressImageFile(file, 1280, 0.78);
      const data = new FormData();
      data.append('image', processedFile);
      data.append('file', processedFile);
      data.append('folder', 'jain-categories');

      const res = await api.post('/upload/image', data, { timeout: 15000 });
      if (res.success && res.data?.url) {
        setInlineCategoryImage(res.data.url);
      }
    } catch (err) {
      try {
        const compactDataUrl = await compressToDataUrl(file, 1200, 0.75);
        setInlineCategoryImage(compactDataUrl);
      } catch (readErr) {
        alert('Failed to upload category image. Please try another file.');
      }
    } finally {
      setUploadingInlineCategory(false);
    }
  };

  const handleSaveInlineCategory = async () => {
    if (!inlineCategoryName.trim()) {
      alert('Please enter a category name');
      return;
    }
    setSavingInlineCategory(true);
    try {
      const res = await api.post('/food/categories', {
        name: inlineCategoryName.trim(),
        imageUrl: inlineCategoryImage,
        sortOrder: categories.length + 1
      });
      if (res.success && res.data) {
        const newCat = res.data;
        await fetchMenu();
        setFormData(prev => ({ ...prev, categoryId: newCat._id }));
        setShowInlineCategory(false);
        setInlineCategoryName('');
        setInlineCategoryImage('');
      }
    } catch (err) {
      alert(err.message || 'Failed to create category');
    } finally {
      setSavingInlineCategory(false);
    }
  };

  const handleRegularPriceChange = (val) => {
    const reg = parseFloat(val);
    setFormData((prev) => {
      if (!val || isNaN(reg) || reg <= 0) {
        return { ...prev, priceRupees: val, discountOffRupees: '', discountPriceRupees: '', discountPercent: '' };
      }
      if (prev.discountPercent && !isNaN(parseFloat(prev.discountPercent))) {
        const pct = parseFloat(prev.discountPercent);
        const off = ((reg * pct) / 100);
        const sell = Math.max(0, reg - off);
        return {
          ...prev,
          priceRupees: val,
          discountOffRupees: off.toFixed(2),
          discountPriceRupees: sell.toFixed(2)
        };
      } else if (prev.discountOffRupees && !isNaN(parseFloat(prev.discountOffRupees))) {
        const off = parseFloat(prev.discountOffRupees);
        const sell = Math.max(0, reg - off);
        const pct = Math.round((off / reg) * 100);
        return {
          ...prev,
          priceRupees: val,
          discountPriceRupees: sell.toFixed(2),
          discountPercent: pct > 0 ? pct.toString() : ''
        };
      } else if (prev.discountPriceRupees && !isNaN(parseFloat(prev.discountPriceRupees))) {
        const sell = parseFloat(prev.discountPriceRupees);
        if (sell < reg && sell > 0) {
          const off = reg - sell;
          const pct = Math.round((off / reg) * 100);
          return {
            ...prev,
            priceRupees: val,
            discountOffRupees: off.toFixed(2),
            discountPercent: pct.toString()
          };
        }
      }
      return { ...prev, priceRupees: val };
    });
  };

  const handleDiscountOffChange = (val) => {
    setFormData((prev) => {
      const reg = parseFloat(prev.priceRupees);
      if (!val || isNaN(parseFloat(val)) || parseFloat(val) <= 0) {
        return { ...prev, discountOffRupees: val, discountPriceRupees: '', discountPercent: '' };
      }
      const off = parseFloat(val);
      if (!isNaN(reg) && reg > 0) {
        const sell = Math.max(0, reg - off);
        const pct = Math.round((off / reg) * 100);
        return {
          ...prev,
          discountOffRupees: val,
          discountPriceRupees: sell.toFixed(2),
          discountPercent: pct.toString()
        };
      }
      return { ...prev, discountOffRupees: val };
    });
  };

  const handleSellingPriceChange = (val) => {
    setFormData((prev) => {
      const reg = parseFloat(prev.priceRupees);
      if (!val || isNaN(parseFloat(val))) {
        return { ...prev, discountPriceRupees: val, discountOffRupees: '', discountPercent: '' };
      }
      const sell = parseFloat(val);
      if (!isNaN(reg) && reg > 0 && sell < reg && sell > 0) {
        const off = reg - sell;
        const pct = Math.round((off / reg) * 100);
        return {
          ...prev,
          discountPriceRupees: val,
          discountOffRupees: off.toFixed(2),
          discountPercent: pct.toString()
        };
      }
      return { ...prev, discountPriceRupees: val, discountOffRupees: '', discountPercent: '' };
    });
  };

  const handlePresetDiscount = (pct) => {
    const reg = parseFloat(formData.priceRupees);
    if (isNaN(reg) || reg <= 0) {
      alert('Please enter a valid regular price first.');
      return;
    }
    const off = parseFloat(((reg * pct) / 100).toFixed(2));
    const sell = parseFloat((reg - off).toFixed(2));
    setFormData((prev) => ({
      ...prev,
      discountPercent: pct.toString(),
      discountOffRupees: off.toString(),
      discountPriceRupees: sell.toString()
    }));
  };

  const handleClearDiscount = () => {
    setFormData((prev) => ({
      ...prev,
      discountPercent: '',
      discountOffRupees: '',
      discountPriceRupees: ''
    }));
  };

  const handleOpenAddModal = (presetCatId = null) => {
    setEditingItem(null);
    const defaultCatId = presetCatId || (categories.length > 0 ? categories[0]._id : '');
    setFormData({
      ...initialFormState,
      categoryId: defaultCatId
    });
    setShowInlineCategory(false);
    setShowAddModal(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    try {
      const regPrice = parseFloat(formData.priceRupees);
      if (isNaN(regPrice) || regPrice <= 0) {
        alert('Please enter a valid regular price (MRP) in Rupees.');
        return;
      }

      const effectiveCatId = formData.categoryId || (categories.length > 0 ? categories[0]._id : '');
      if (!effectiveCatId) {
        alert('Please select or create a food category first.');
        return;
      }

      const sellPrice = formData.discountPriceRupees ? parseFloat(formData.discountPriceRupees) : null;
      const validDiscount = sellPrice && !isNaN(sellPrice) && sellPrice > 0 && sellPrice < regPrice ? sellPrice : null;

      const delCharge = formData.deliveryChargeRupees !== undefined && formData.deliveryChargeRupees !== ''
        ? parseFloat(formData.deliveryChargeRupees)
        : 0;
      if (isNaN(delCharge) || delCharge < 0) {
        alert('Please enter a valid non-negative delivery charge (₹).');
        return;
      }

      const payload = {
        name: formData.name,
        description: formData.description,
        categoryId: effectiveCatId,
        priceRupees: regPrice,
        discountPriceRupees: validDiscount,
        deliveryChargeRupees: delCharge,
        deliveryCharge: delCharge,
        prepTimeMinutes: parseInt(formData.prepTimeMinutes, 10) || 20,
        portionSize: formData.portionSize || '1 Serving Box',
        imageUrl: formData.imageUrl || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&q=80',
        ingredients: formData.ingredients ? formData.ingredients.split(',').map(s => s.trim()).filter(Boolean) : [],
        deliveryStations: formData.deliveryStations || [],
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
      const msg = Array.isArray(err.data) ? err.data.join(', ') : (err.message || 'Failed to save menu item');
      alert(msg);
    }
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    const regPrice = item.pricePaise ? (item.pricePaise / 100).toString() : '';
    const hasDiscount = item.discountPricePaise && item.discountPricePaise < item.pricePaise;
    const sellPrice = hasDiscount ? (item.discountPricePaise / 100).toString() : '';
    const discountOff = hasDiscount ? (((item.pricePaise - item.discountPricePaise) / 100)).toFixed(2) : '';
    const discountPct = hasDiscount ? Math.round(((item.pricePaise - item.discountPricePaise) / item.pricePaise) * 100).toString() : '';

    const delCharge = item.deliveryCharge !== undefined && item.deliveryCharge !== null
      ? item.deliveryCharge.toString()
      : (item.deliveryChargePaise ? (item.deliveryChargePaise / 100).toString() : '0');

    setFormData({
      name: item.name,
      description: item.description,
      categoryId: item.category?._id || item.category || '',
      priceRupees: regPrice,
      discountPriceRupees: sellPrice,
      discountOffRupees: discountOff,
      discountPercent: discountPct,
      deliveryChargeRupees: delCharge,
      prepTimeMinutes: item.prepTimeMinutes || 20,
      portionSize: item.portionSize || '1 Serving Box',
      imageUrl: item.imageUrl || '',
      ingredients: item.ingredients?.join(', ') || '',
      deliveryStations: item.deliveryStations || [],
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
      {/* Top Tab Bar: 9. Food Menu vs 10. Categories */}
      <div className="flex border-b border-gray-200 gap-6 text-xs font-bold">
        <button
          onClick={() => {
            setSearchParams({});
            setSelectedCategory('ALL');
          }}
          className={`pb-3 px-1 border-b-2 transition flex items-center space-x-2 ${
            !isCategoriesTab
              ? 'border-maroon text-maroon font-extrabold'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <UtensilsCrossed size={16} />
          <span>9. Food Menu ({menu.length} Dishes)</span>
        </button>
        <button
          onClick={() => setSearchParams({ tab: 'categories' })}
          className={`pb-3 px-1 border-b-2 transition flex items-center space-x-2 ${
            isCategoriesTab
              ? 'border-maroon text-maroon font-extrabold'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Layers size={16} />
          <span>10. Categories ({categories.length} Categories)</span>
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">
            {isCategoriesTab ? 'Pure Jain Food Categories' : 'Kitchen Menu & Food Catalog'}
          </h1>
          <p className="text-xs text-gray-500">
            {isCategoriesTab
              ? 'Browse certified Jain Satvik categories, view active dishes per category, and add menu items'
              : 'Manage pure Jain Satvik dishes, prices & instant availability'}
          </p>
        </div>
        {isCategoriesTab ? (
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenAddCategory}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow transition"
            >
              <Plus size={14} />
              <span>+ Add New Category</span>
            </button>
            <button
              onClick={() => handleOpenAddModal()}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold transition border border-gray-200"
            >
              <Plus size={14} />
              <span>Add Dish</span>
            </button>
          </div>
        ) : (
          <button
            onClick={() => handleOpenAddModal()}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow"
          >
            <Plus size={14} />
            <span>Add New Dish</span>
          </button>
        )}
      </div>

      {/* VIEW 1: CATEGORIES TAB (Item 10) */}
      {isCategoriesTab ? (
        <div className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-12 text-center space-y-4 max-w-lg mx-auto my-8">
              <div className="w-16 h-16 rounded-2xl bg-cream border border-saffron/40 flex items-center justify-center mx-auto text-maroon text-2xl shadow-xs">
                <Layers size={32} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">No Food Categories Found</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Create your first certified pure Jain Satvik category or load standard categories to start organizing your dishes.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleOpenAddCategory}
                  className="px-5 py-2.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition"
                >
                  <Plus size={15} />
                  <span>+ Create First Category</span>
                </button>
                <button
                  onClick={fetchMenu}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition"
                >
                  Refresh Categories
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((c) => {
                const count = menu.filter((item) => (item.category?._id || item.category) === c._id).length;
                return (
                  <div
                    key={c._id}
                    className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between text-xs group"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between">
                        <div className="w-12 h-12 rounded-xl bg-cream border border-saffron/40 flex items-center justify-center text-xl font-bold text-maroon shadow-2xs group-hover:scale-105 transition overflow-hidden">
                          {c.imageUrl ? (
                            <img src={c.imageUrl} alt={c.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>🍛</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleEditCategory(c, e)}
                            title="Edit Category"
                            className="p-1.5 text-gray-400 hover:text-maroon hover:bg-cream rounded-lg transition"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteCategory(c._id, e)}
                            title="Delete Category"
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          >
                            <Trash2 size={14} />
                          </button>
                          <span className="text-[10px] font-bold text-green-800 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span>🌿</span>
                            <span>Satvik</span>
                          </span>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-extrabold text-sm text-gray-900 group-hover:text-maroon transition">{c.name}</h3>
                        <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                          {c.description || 'Strictly prepared with pure Satvik ingredients with Zero Onion, Zero Garlic and Zero Root Vegetables.'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1 text-[11px]">
                        <span className={`font-bold px-2 py-0.5 rounded ${count > 0 ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'bg-gray-100 text-gray-500'}`}>
                          {count} {count === 1 ? 'Dish' : 'Dishes'} in Menu
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 mt-3 flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedCategory(c._id);
                          setSearchParams({});
                        }}
                        className="flex-1 py-1.5 px-2 bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-lg text-center font-bold text-[11px] border border-gray-200 transition"
                      >
                        View Dishes ({count})
                      </button>
                      <button
                        onClick={() => handleOpenAddModal(c._id)}
                        className="py-1.5 px-3 bg-maroon hover:bg-maroon-dark text-white rounded-lg text-center font-bold text-[11px] transition flex items-center gap-1 shadow-2xs"
                      >
                        <Plus size={12} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* VIEW 2: FOOD MENU DISHES (Item 9) */
        <>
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
            onClick={() => handleOpenAddModal()}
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
            .map((item) => {
              const hasDiscount = item.discountPricePaise && item.discountPricePaise < item.pricePaise;
              const savingsPaise = hasDiscount ? item.pricePaise - item.discountPricePaise : 0;
              const discountPercent = hasDiscount ? Math.round((savingsPaise / item.pricePaise) * 100) : 0;

              return (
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

                    {/* Discount Badge on Top Right */}
                    {hasDiscount && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white text-[10px] font-extrabold rounded-lg shadow-md border border-emerald-300 flex items-center space-x-1">
                        <Tag size={10} className="fill-white" />
                        <span>{discountPercent}% OFF</span>
                      </span>
                    )}

                    {/* Price Tag with Strikethrough on Bottom Right */}
                    <div className="absolute bottom-2 right-2 px-2.5 py-1 bg-maroon/95 backdrop-blur-sm text-white rounded-lg shadow-md flex items-baseline space-x-1.5">
                      <span className="font-extrabold text-xs">
                        ₹{((hasDiscount ? item.discountPricePaise : item.pricePaise) / 100).toFixed(2)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[10px] text-red-200 line-through font-normal">
                          ₹{(item.pricePaise / 100).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-sm text-gray-900 leading-snug">{item.name}</h3>
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] text-gray-400 uppercase font-semibold">{item.category?.name || 'Meal'}</span>
                        <div className="flex items-center space-x-1 text-amber-500 font-bold text-[10px] mt-0.5">
                          <Star size={10} className="fill-amber-400 text-amber-400" />
                          <span>{(item.rating?.average || 4.8).toFixed(1)}</span>
                          <span className="text-gray-400 font-medium">({item.rating?.count || 0})</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 line-clamp-2">{item.description}</p>

                    <div className="flex items-center space-x-2 text-[10px] text-gray-400">
                      <Clock size={12} className="text-maroon" />
                      <span>Prep: {item.prepTimeMinutes} mins</span>
                      <span>•</span>
                      <span>Portion: {item.portionSize}</span>
                    </div>

                    <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                      <Truck size={11} className="text-sky-600" />
                      <span>Delivery Charge: ₹{Number(item.deliveryCharge ?? ((item.deliveryChargePaise || 0) / 100)).toFixed(2)}</span>
                    </div>

                    {/* Discount Savings Banner on Card */}
                    {hasDiscount && (
                      <div className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <Sparkles size={11} className="text-emerald-600" />
                        <span>Offer: Save ₹{(savingsPaise / 100).toFixed(2)} ({discountPercent}% OFF)</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1 pt-1">
                      {item.jainTags?.map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 bg-green-50 text-green-800 text-[9px] font-semibold rounded border border-green-200">
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Delivery Stations Info on Card */}
                    <div className="pt-1.5 flex items-center gap-1.5 text-[10px] text-gray-600 border-t border-gray-100">
                      <MapPin size={11} className="text-maroon shrink-0" />
                      <span className="font-semibold text-gray-500">Stations:</span>
                      {item.deliveryStations && item.deliveryStations.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {item.deliveryStations.slice(0, 4).map((stn) => (
                            <span key={stn} className="px-1.5 py-0.2 bg-red-50 text-maroon font-bold rounded border border-red-200 text-[9px]">
                              {stn}
                            </span>
                          ))}
                          {item.deliveryStations.length > 4 && (
                            <span className="text-[9px] text-gray-500 font-semibold">
                              +{item.deliveryStations.length - 4} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 text-[9px]">
                          All Kitchen Stations
                        </span>
                      )}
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
          );
        })}
        </div>
      )}
        </>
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

              <div className="space-y-2.5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-gray-700 font-semibold">Category *</label>
                      <button
                        type="button"
                        onClick={() => setShowInlineCategory(!showInlineCategory)}
                        className={`text-[11px] font-bold flex items-center gap-1 px-2 py-0.5 rounded-md border transition ${
                          showInlineCategory
                            ? 'bg-maroon text-white border-maroon'
                            : 'bg-cream hover:bg-saffron/20 text-maroon border-saffron/40'
                        }`}
                      >
                        <Plus size={12} />
                        <span>{showInlineCategory ? 'Close' : 'Create New'}</span>
                      </button>
                    </div>
                    <select
                      value={formData.categoryId}
                      required
                      onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                      className="w-full p-2.5 border rounded-xl bg-white focus:outline-none focus:border-maroon font-medium"
                    >
                      {categories.length === 0 && (
                        <option value="">No categories yet - click Create New</option>
                      )}
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1">
                      Delivery Charge (₹) – Required *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        required
                        value={formData.deliveryChargeRupees}
                        onChange={(e) => setFormData({ ...formData, deliveryChargeRupees: e.target.value })}
                        placeholder="0.00"
                        className="w-full pl-8 pr-3 py-2.5 border rounded-xl bg-white focus:outline-none focus:border-maroon font-medium"
                      />
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1">
                      Configured delivery fee paid directly to the delivery partner upon coach handover. Default: ₹0.
                    </p>
                  </div>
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

                {/* INLINE CATEGORY CREATION INTERFACE */}
                {showInlineCategory && (
                  <div className="p-4 bg-gradient-to-br from-cream/90 via-amber-50/70 to-cream/90 border-2 border-dashed border-saffron/70 rounded-2xl space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="flex items-center justify-between border-b border-saffron/30 pb-2">
                      <div className="flex items-center gap-1.5 text-maroon font-bold text-xs">
                        <Layers size={15} />
                        <span>Add New Pure Jain Food Category</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowInlineCategory(false)}
                        className="text-gray-400 hover:text-gray-600 p-0.5 rounded-md hover:bg-white transition"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-gray-700 font-semibold text-[11px] mb-1">
                          Category Name *
                        </label>
                        <input
                          type="text"
                          autoFocus
                          value={inlineCategoryName}
                          onChange={(e) => setInlineCategoryName(e.target.value)}
                          placeholder="e.g. Jain Thali, Fasting Food, Travel Snacks, Sweets..."
                          className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon text-xs font-medium bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-gray-700 font-semibold text-[11px] mb-1">
                          Category Photo (Optional)
                        </label>
                        {inlineCategoryImage ? (
                          <div className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-gray-200">
                            <img src={inlineCategoryImage} alt="Preview" className="w-12 h-12 object-cover rounded-lg border border-gray-200 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-gray-800 truncate">Photo uploaded</p>
                              <p className="text-[9px] text-green-700 font-semibold">Ready to save</p>
                              <button
                                type="button"
                                onClick={() => setInlineCategoryImage('')}
                                className="text-[10px] text-red-600 hover:underline font-semibold mt-0.5"
                              >
                                Remove Photo
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label className={`flex items-center justify-center gap-2 p-3 bg-white border-2 border-dashed border-gray-300 hover:border-maroon rounded-xl cursor-pointer transition text-[11px] text-gray-700 font-medium ${
                            uploadingInlineCategory ? 'opacity-60 bg-gray-50' : ''
                          }`}>
                            <Upload size={14} className="text-maroon shrink-0" />
                            <span>{uploadingInlineCategory ? 'Uploading photo...' : 'Click to Upload Category Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingInlineCategory}
                              onChange={handleInlineCategoryUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-saffron/20">
                        <button
                          type="button"
                          onClick={() => {
                            setShowInlineCategory(false);
                            setInlineCategoryName('');
                            setInlineCategoryImage('');
                          }}
                          className="px-3 py-1.5 text-gray-600 hover:bg-white rounded-lg text-xs font-semibold transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingInlineCategory || !inlineCategoryName.trim()}
                          onClick={handleSaveInlineCategory}
                          className="px-4 py-1.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow disabled:opacity-50 transition flex items-center gap-1.5"
                        >
                          <Check size={14} />
                          <span>{savingInlineCategory ? 'Saving...' : 'Save & Select Category'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Pricing & Discount Configuration */}
              <div className="bg-sky-50/50 p-3.5 rounded-2xl border border-sky-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-maroon flex items-center space-x-1.5">
                    <Tag size={13} className="text-maroon" />
                    <span>Price & Discount Configuration</span>
                  </label>
                  {(formData.discountPriceRupees || formData.discountOffRupees) && (
                    <button
                      type="button"
                      onClick={handleClearDiscount}
                      className="text-[10px] text-red-600 hover:text-red-800 font-bold hover:underline"
                    >
                      Clear Discount
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-1 text-[11px]">
                      Regular Price (₹ MRP) *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={formData.priceRupees}
                      onChange={(e) => handleRegularPriceChange(e.target.value)}
                      placeholder="e.g. 456"
                      className="w-full p-2 border rounded-xl font-bold text-gray-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-semibold mb-1 text-[11px]">
                      Discount (₹ OFF)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.discountOffRupees}
                      onChange={(e) => handleDiscountOffChange(e.target.value)}
                      placeholder="e.g. 90"
                      className="w-full p-2 border rounded-xl text-emerald-700 font-bold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-semibold mb-1 text-[11px]">
                      Final Offer Price (₹)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.discountPriceRupees}
                      onChange={(e) => handleSellingPriceChange(e.target.value)}
                      placeholder="e.g. 366"
                      className="w-full p-2 border-2 border-emerald-400 rounded-xl font-black text-maroon bg-white"
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center space-x-1.5 text-[10px] flex-wrap gap-y-1">
                  <span className="text-gray-500 font-semibold">Quick Presets:</span>
                  {[10, 15, 20, 25, 30, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handlePresetDiscount(pct)}
                      className={`px-2 py-0.5 rounded-md font-bold transition border ${
                        formData.discountPercent === pct.toString()
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white hover:bg-emerald-50 text-gray-700 border-gray-300'
                      }`}
                    >
                      {pct}% OFF
                    </button>
                  ))}
                </div>

                {/* Live Calculation Preview Banner */}
                {(() => {
                  const reg = parseFloat(formData.priceRupees);
                  const sell = parseFloat(formData.discountPriceRupees);
                  const hasReg = !isNaN(reg) && reg > 0;
                  const hasSell = !isNaN(sell) && sell > 0;

                  if (hasReg && hasSell && sell >= reg) {
                    return (
                      <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[11px] font-semibold">
                        ⚠️ Discounted selling price (₹{sell}) must be less than regular price (₹{reg}).
                      </div>
                    );
                  }

                  if (hasReg && hasSell && sell < reg) {
                    const savings = (reg - sell).toFixed(2);
                    const pct = Math.round(((reg - sell) / reg) * 100);
                    return (
                      <div className="p-2.5 bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-300 rounded-xl text-xs space-y-1 shadow-sm">
                        <div className="flex justify-between items-center text-emerald-900 font-extrabold text-[11px]">
                          <span className="flex items-center space-x-1">
                            <Sparkles size={12} className="text-emerald-600" />
                            <span>Live Discount Summary</span>
                          </span>
                          <span className="px-2 py-0.5 bg-emerald-600 text-white rounded font-bold text-[10px]">
                            {pct}% OFF
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-emerald-200 text-gray-700">
                          <div>
                            <span className="text-gray-400 text-[10px] block">Regular MRP:</span>
                            <span className="font-semibold line-through text-gray-500">₹{reg.toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-gray-400 text-[10px] block">Customer Saves:</span>
                            <span className="font-bold text-emerald-700">₹{savings} ({pct}%)</span>
                          </div>
                          <div>
                            <span className="text-gray-400 text-[10px] block">Customer Pays:</span>
                            <span className="font-extrabold text-maroon text-xs">₹{sell.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return null;
                })()}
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

              {/* Delivery Stations Multi-Selector */}
              <div className="bg-amber-50/40 p-3.5 rounded-2xl border border-amber-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <MapPin size={14} className="text-maroon" />
                    <label className="text-xs font-bold text-maroon">
                      Available Delivery Stations *
                    </label>
                  </div>
                  {formData.deliveryStations?.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, deliveryStations: [] }))}
                      className="text-[10px] text-red-600 hover:text-red-800 font-bold hover:underline"
                    >
                      Clear All Stations
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-gray-500 leading-snug">
                  Select or type multiple railway stations where your kitchen delivers this dish. Passengers searching these stations will see this dish in real time.
                </p>

                {/* Selected Stations Chips */}
                <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2 bg-white rounded-xl border border-gray-200">
                  {(!formData.deliveryStations || formData.deliveryStations.length === 0) ? (
                    <span className="text-[11px] text-gray-400 italic flex items-center gap-1.5 py-0.5">
                      <span>🚆</span>
                      <span>No specific stations selected (Available at all your registered kitchen stations)</span>
                    </span>
                  ) : (
                    formData.deliveryStations.map((stn) => (
                      <span
                        key={stn}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 text-maroon border border-red-200 rounded-lg text-xs font-bold shadow-2xs group"
                      >
                        <Train size={12} className="text-maroon" />
                        <span>{stn}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveStation(stn)}
                          className="text-red-400 hover:text-red-700 ml-1 rounded p-0.5 hover:bg-red-100 transition"
                          title={`Remove ${stn}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Input & Autocomplete Dropdown */}
                <div className="relative">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                      <input
                        type="text"
                        value={stationInput}
                        onChange={(e) => {
                          setStationInput(e.target.value);
                          setShowStationDropdown(true);
                        }}
                        onFocus={() => setShowStationDropdown(true)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomStation();
                          }
                        }}
                        placeholder="Type station name or code (e.g. NDLS, Bhopal, KOTA)..."
                        className="w-full pl-8 pr-3 py-2 text-xs border rounded-xl bg-white focus:outline-none focus:border-maroon font-medium text-gray-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCustomStation}
                      className="px-3.5 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1 shrink-0"
                    >
                      <Plus size={13} />
                      <span>Add Station</span>
                    </button>
                  </div>

                  {/* Autocomplete Dropdown */}
                  {showStationDropdown && (
                    <div
                      className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-48 overflow-y-auto text-xs"
                    >
                      <div className="p-1.5 bg-gray-50 border-b border-gray-100 flex justify-between items-center text-[10px] text-gray-500 font-bold px-3">
                        <span>Select a Station or Press Enter to Add</span>
                        <button
                          type="button"
                          onClick={() => setShowStationDropdown(false)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          Close
                        </button>
                      </div>
                      {filteredStationSuggestions.length === 0 ? (
                        <div className="p-3 text-center text-gray-400 text-[11px]">
                          Press "Add Station" to add "{stationInput.trim().toUpperCase()}"
                        </div>
                      ) : (
                        filteredStationSuggestions.map((stn) => {
                          const isAlreadySelected = formData.deliveryStations?.includes(stn.stationCode);
                          return (
                            <button
                              key={stn.stationCode}
                              type="button"
                              onClick={() => handleSelectSuggestedStation(stn.stationCode)}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-cream/60 transition border-b border-gray-50 last:border-b-0 ${
                                isAlreadySelected ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'text-gray-800'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-maroon font-mono">{stn.stationCode}</span>
                                <span className="text-gray-600 font-medium">{stn.stationName}</span>
                                {stn.city && <span className="text-gray-400 text-[10px]">({stn.city})</span>}
                              </div>
                              {isAlreadySelected ? (
                                <span className="text-[10px] text-green-700 font-bold">✓ Added</span>
                              ) : (
                                <span className="text-[10px] text-maroon font-bold">+ Add</span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Quick Presets & Vendor Stations Shortcut */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] pt-1">
                  <span className="text-gray-500 font-bold">Popular Stations:</span>
                  {['NDLS', 'BPL', 'KOTA', 'BRC', 'ST', 'MMCT', 'ET', 'NGP', 'CNB', 'PRYJ'].map((code) => {
                    const isAdded = formData.deliveryStations?.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => isAdded ? handleRemoveStation(code) : handleSelectSuggestedStation(code)}
                        className={`px-2 py-0.5 rounded-md font-bold transition border ${
                          isAdded
                            ? 'bg-maroon text-white border-maroon'
                            : 'bg-white hover:bg-amber-50 text-gray-700 border-gray-200'
                        }`}
                      >
                        {isAdded ? '✓ ' : '+ '}{code}
                      </button>
                    );
                  })}

                  {vendorStations && vendorStations.length > 0 && (
                    <button
                      type="button"
                      onClick={handleAddAllVendorStations}
                      className="ml-auto px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-md font-bold transition flex items-center gap-1"
                    >
                      <span>⚡ Add All My Kitchen Stations ({vendorStations.length})</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Dish Photo Upload */}
              <div>
                <label className="block text-gray-700 font-semibold mb-1.5">Dish Photo</label>
                {formData.imageUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-cream/40 border border-saffron/40 rounded-2xl">
                    <img
                      src={formData.imageUrl}
                      alt="Dish Preview"
                      className="w-16 h-16 object-cover rounded-xl border border-gray-200 shadow-xs shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-800 truncate">Photo Uploaded</p>
                      <p className="text-[10px] text-green-700 font-medium">Ready for customer menu</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <label className="px-2.5 py-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs">
                          <Upload size={12} />
                          <span>{uploadingImage ? 'Uploading...' : 'Change Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingImage}
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, imageUrl: '' }))}
                          className="px-2 py-1 text-red-600 hover:bg-red-50 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition ${
                    uploadingImage ? 'bg-gray-50 border-gray-300 opacity-60' : 'bg-cream/20 hover:bg-cream/50 border-saffron/50 hover:border-maroon'
                  }`}>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImage}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <div className="w-10 h-10 rounded-full bg-cream border border-saffron/40 flex items-center justify-center text-maroon mb-2">
                      {uploadingImage ? (
                        <div className="w-5 h-5 border-2 border-maroon border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Upload size={18} />
                      )}
                    </div>
                    <span className="text-xs font-bold text-gray-800">
                      {uploadingImage ? 'Uploading Photo to Cloud...' : 'Click to Upload Dish Photo'}
                    </span>
                    <span className="text-[10px] text-gray-500 mt-0.5">
                      JPG, PNG, WebP up to 10MB
                    </span>
                  </label>
                )}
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

      {/* CREATE / EDIT FOOD CATEGORY MODAL */}
      {showAddCategoryModal && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-4"
          style={{ zIndex: 100 }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border space-y-4 text-xs animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-cream border border-saffron/40 flex items-center justify-center text-maroon">
                  <Layers size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-maroon font-display">
                    {editingCategory ? 'Edit Food Category' : 'Create Pure Jain Food Category'}
                  </h3>
                  <p className="text-[10px] text-gray-500">Certified Satvik Menu Classification</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCategoryModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            {categoryError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
                {categoryError}
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="space-y-3.5">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={categoryFormData.name}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                  placeholder="e.g. Jain Thali, Travel Snacks, Sweets, South Indian Satvik"
                  className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon font-medium text-gray-900"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={categoryFormData.description}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                  placeholder="Describe meals belonging in this category (e.g. Traditional thali with 4 rotis, paneer subzi, dal tadka with zero root veg)..."
                  className="w-full p-2.5 border rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>

              {/* Category Image Upload */}
              <div>
                <label className="block text-gray-700 font-semibold mb-1.5">Category Image</label>
                {categoryFormData.imageUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-cream/40 border border-saffron/40 rounded-2xl">
                    <img
                      src={categoryFormData.imageUrl}
                      alt="Category Preview"
                      className="w-16 h-16 object-cover rounded-xl border border-gray-200 shadow-xs shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-800 truncate">Category Image Uploaded</p>
                      <p className="text-[10px] text-green-700 font-medium">Displayed on customer app & menu</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <label className="px-2.5 py-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs">
                          <Upload size={12} />
                          <span>{uploadingCategoryImage ? 'Uploading...' : 'Change Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingCategoryImage}
                            onChange={handleCategoryImageUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setCategoryFormData(prev => ({ ...prev, imageUrl: '' }))}
                          className="px-2 py-1 text-red-600 hover:bg-red-50 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition ${
                    uploadingCategoryImage ? 'bg-gray-50 border-gray-300 opacity-60' : 'bg-cream/20 hover:bg-cream/50 border-saffron/50 hover:border-maroon'
                  }`}>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingCategoryImage}
                      onChange={handleCategoryImageUpload}
                      className="hidden"
                    />
                    <div className="w-10 h-10 rounded-full bg-cream border border-saffron/40 flex items-center justify-center text-maroon mb-2">
                      {uploadingCategoryImage ? (
                        <div className="w-5 h-5 border-2 border-maroon border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Upload size={18} />
                      )}
                    </div>
                    <span className="text-xs font-bold text-gray-800">
                      {uploadingCategoryImage ? 'Uploading Category Image...' : 'Click to Upload Category Image'}
                    </span>
                    <span className="text-[10px] text-gray-500 mt-0.5">
                      JPG, PNG, WebP up to 10MB
                    </span>
                  </label>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Display Sort Order</label>
                <input
                  type="number"
                  min="0"
                  value={categoryFormData.sortOrder}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, sortOrder: parseInt(e.target.value, 10) || 0 })}
                  className="w-full p-2.5 border rounded-xl"
                  placeholder="Order (e.g. 1, 2, 3)"
                />
              </div>

              <div className="p-2.5 bg-green-50 border border-green-200 rounded-xl text-[11px] text-green-800 flex items-center space-x-2">
                <ShieldCheck size={16} className="text-green-700 shrink-0" />
                <span>All dishes assigned to this category must follow 100% Satvik Jain Ahimsa preparation standards.</span>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCategory || !categoryFormData.name.trim()}
                  className="px-5 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold shadow disabled:opacity-50 transition"
                >
                  {savingCategory ? 'Saving...' : (editingCategory ? 'Update Category' : 'Create Category')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
