import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Layers,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  CheckCircle2,
  Minus,
  RefreshCw,
  X
} from 'lucide-react';

export default function VendorInventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const initialForm = {
    name: '',
    quantity: '',
    unit: 'kg',
    minStock: 5,
    costPerUnitRupees: 0,
    inStock: true
  };

  const [formData, setFormData] = useState(initialForm);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/inventory');
      if (res.success) {
        setInventory(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleSaveIngredient = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        id: editingItem ? editingItem._id : undefined,
        name: formData.name,
        quantity: parseFloat(formData.quantity) || 0,
        unit: formData.unit,
        minStock: parseFloat(formData.minStock) || 5,
        costPerUnitRupees: parseFloat(formData.costPerUnitRupees) || 0,
        inStock: formData.inStock
      };

      const res = await api.post('/vendor/inventory', payload);
      if (res.success) {
        setShowAddModal(false);
        setEditingItem(null);
        setFormData(initialForm);
        fetchInventory();
      }
    } catch (err) {
      alert(err.message || 'Failed to save inventory item');
    }
  };

  const handleAdjustStock = async (item, delta) => {
    const newQty = Math.max(0, item.quantity + delta);
    try {
      const res = await api.post('/vendor/inventory', {
        id: item._id,
        quantity: newQty,
        inStock: newQty > 0
      });
      if (res.success) {
        fetchInventory();
      }
    } catch (err) {
      alert(err.message || 'Stock adjustment failed');
    }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm('Remove this ingredient from inventory tracker?')) return;
    try {
      const res = await api.delete(`/vendor/inventory/${id}`);
      if (res.success) {
        fetchInventory();
      }
    } catch (err) {
      alert(err.message || 'Delete failed');
    }
  };

  const lowStockItems = inventory.filter(i => i.quantity <= i.minStock);

  return (
    <div className="space-y-6 text-xs">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Grocery & Ingredient Inventory</h1>
          <p className="text-xs text-gray-500">Track kitchen raw materials, stock levels and low-stock replenishment alerts</p>
        </div>
        <button
          onClick={() => { setEditingItem(null); setFormData(initialForm); setShowAddModal(true); }}
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold shadow"
        >
          <Plus size={14} />
          <span>Add Ingredient</span>
        </button>
      </div>

      {/* Low Stock Warning Banner */}
      {lowStockItems.length > 0 && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 flex items-start space-x-3">
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm">Low Stock Alert ({lowStockItems.length} items below minimum threshold)</h4>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Replenish: {lowStockItems.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : inventory.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-gray-200">
          <Layers size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No ingredients logged in inventory yet.</p>
          <button
            onClick={() => { setEditingItem(null); setFormData(initialForm); setShowAddModal(true); }}
            className="mt-3 px-4 py-2 bg-maroon text-white font-bold text-xs rounded-xl shadow"
          >
            + Add First Ingredient
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left divide-y divide-gray-100">
              <thead className="bg-gray-50 text-[10px] text-gray-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="p-4">Ingredient Name</th>
                  <th className="p-4">Available Quantity</th>
                  <th className="p-4">Min Threshold</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Quick Adjust</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inventory.map((item) => {
                  const isLow = item.quantity <= item.minStock;
                  return (
                    <tr key={item._id} className="hover:bg-cream/20 transition">
                      <td className="p-4 font-bold text-gray-900">{item.name}</td>
                      <td className="p-4 font-mono font-bold text-sm">
                        {item.quantity} <span className="text-xs text-gray-500 font-normal">{item.unit}</span>
                      </td>
                      <td className="p-4 font-mono text-gray-500">{item.minStock} {item.unit}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLow ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => handleAdjustStock(item, -1)}
                            className="p-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg"
                            title="Stock Out (-1)"
                          >
                            <Minus size={12} />
                          </button>
                          <button
                            onClick={() => handleAdjustStock(item, 1)}
                            className="p-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg"
                            title="Stock In (+1)"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => {
                            setEditingItem(item);
                            setFormData({
                              name: item.name,
                              quantity: item.quantity.toString(),
                              unit: item.unit,
                              minStock: item.minStock,
                              costPerUnitRupees: item.costPerUnitRupees || 0,
                              inStock: item.inStock
                            });
                            setShowAddModal(true);
                          }}
                          className="text-gray-500 hover:text-maroon"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item._id)}
                          className="text-gray-400 hover:text-red-700"
                        >
                          <Trash2 size={14} />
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

      {/* ADD / EDIT INGREDIENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-sm text-maroon">
                {editingItem ? 'Edit Ingredient' : 'Add Kitchen Ingredient'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveIngredient} className="space-y-3">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Ingredient Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Fresh Paneer, Desi Ghee"
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Current Quantity *</label>
                  <input
                    type="number"
                    required
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    placeholder="10"
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Unit</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full p-2.5 border rounded-xl bg-white"
                  >
                    <option value="kg">kg (Kilograms)</option>
                    <option value="grams">grams</option>
                    <option value="liters">liters</option>
                    <option value="packets">packets</option>
                    <option value="pieces">pieces</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Low Stock Alert Level</label>
                <input
                  type="number"
                  value={formData.minStock}
                  onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                  placeholder="5"
                  className="w-full p-2.5 border rounded-xl"
                />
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
                  className="px-5 py-2 bg-maroon text-white rounded-xl font-bold"
                >
                  Save Ingredient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

