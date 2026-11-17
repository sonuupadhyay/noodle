import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Calendar,
  Power,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Save,
  Train,
  Sliders
} from 'lucide-react';

export default function VendorAvailability() {
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    isOpen: true,
    breakfastAvailable: true,
    lunchAvailable: true,
    dinnerAvailable: true,
    deliveryStations: '',
    maxOrdersPerHour: 25,
    dailyCapacity: 120,
    openTime: '06:00',
    closeTime: '23:00'
  });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/profile');
      if (res.success && res.data) {
        setVendor(res.data);
        setFormData({
          isOpen: res.data.operatingHours?.isOpen !== false,
          breakfastAvailable: res.data.operatingHours?.breakfastAvailable !== false,
          lunchAvailable: res.data.operatingHours?.lunchAvailable !== false,
          dinnerAvailable: res.data.operatingHours?.dinnerAvailable !== false,
          deliveryStations: res.data.deliveryStations?.join(', ') || '',
          maxOrdersPerHour: res.data.cookingCapacity?.maxOrdersPerHour || 25,
          dailyCapacity: res.data.cookingCapacity?.dailyCapacity || 120,
          openTime: res.data.operatingHours?.openTime || '06:00',
          closeTime: res.data.operatingHours?.closeTime || '23:00'
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    try {
      const payload = {
        isOpen: formData.isOpen,
        breakfastAvailable: formData.breakfastAvailable,
        lunchAvailable: formData.lunchAvailable,
        dinnerAvailable: formData.dinnerAvailable,
        deliveryStations: formData.deliveryStations.split(',').map(s => s.trim().toUpperCase()).filter(Boolean),
        maxOrdersPerHour: parseInt(formData.maxOrdersPerHour, 10),
        dailyCapacity: parseInt(formData.dailyCapacity, 10),
        operatingHours: {
          openTime: formData.openTime,
          closeTime: formData.closeTime
        }
      };

      const res = await api.put('/vendor/availability', payload);
      if (res.success) {
        setSuccess('Kitchen operating hours and meal slots updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      alert(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-maroon border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6 text-xs">
      <div className="border-b pb-4">
        <h1 className="text-xl font-bold font-display text-maroon">Kitchen Operating Hours & Meal Slots</h1>
        <p className="text-xs text-gray-500">Configure real-time kitchen availability, meal shifts, capacity limits & delivery railway stations</p>
      </div>

      {success && (
        <div className="p-3 bg-green-50 text-green-800 rounded-xl border border-green-200 flex items-center space-x-2">
          <CheckCircle2 size={16} className="text-green-600 shrink-0" />
          <span className="font-semibold">{success}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Master Open / Closed Card */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-bold text-sm text-gray-900 block">Master Kitchen Status</span>
            <p className="text-[11px] text-gray-500">
              When closed, your kitchen will not appear in passenger searches for upcoming trains.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFormData({ ...formData, isOpen: !formData.isOpen })}
            className={`px-5 py-2.5 rounded-xl font-bold transition flex items-center space-x-2 shadow ${
              formData.isOpen
                ? 'bg-green-700 hover:bg-green-800 text-white'
                : 'bg-red-700 hover:bg-red-800 text-white'
            }`}
          >
            <Power size={15} />
            <span>{formData.isOpen ? 'Kitchen OPEN' : 'Kitchen CLOSED'}</span>
          </button>
        </div>

        {/* Meal Shifts & Slots */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
            <Clock size={16} className="text-maroon" />
            <span>Meal Shifts & Service Windows</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-2 ${
              formData.breakfastAvailable ? 'bg-cream/60 border-saffron/40' : 'bg-gray-50 border-gray-200 opacity-60'
            }`}>
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-maroon">Breakfast Slot</span>
                <input
                  type="checkbox"
                  checked={formData.breakfastAvailable}
                  onChange={(e) => setFormData({ ...formData, breakfastAvailable: e.target.checked })}
                  className="rounded text-maroon focus:ring-maroon"
                />
              </div>
              <p className="text-[10px] text-gray-500">06:00 AM - 11:00 AM</p>
              <span className="text-[10px] text-gray-600">Poha, Upma, Milk, Tea Snacks</span>
            </label>

            <label className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-2 ${
              formData.lunchAvailable ? 'bg-cream/60 border-saffron/40' : 'bg-gray-50 border-gray-200 opacity-60'
            }`}>
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-maroon">Lunch Slot</span>
                <input
                  type="checkbox"
                  checked={formData.lunchAvailable}
                  onChange={(e) => setFormData({ ...formData, lunchAvailable: e.target.checked })}
                  className="rounded text-maroon focus:ring-maroon"
                />
              </div>
              <p className="text-[10px] text-gray-500">11:00 AM - 04:00 PM</p>
              <span className="text-[10px] text-gray-600">Executive Thali, Dal Bati, Khichdi</span>
            </label>

            <label className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-2 ${
              formData.dinnerAvailable ? 'bg-cream/60 border-saffron/40' : 'bg-gray-50 border-gray-200 opacity-60'
            }`}>
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-maroon">Dinner Slot</span>
                <input
                  type="checkbox"
                  checked={formData.dinnerAvailable}
                  onChange={(e) => setFormData({ ...formData, dinnerAvailable: e.target.checked })}
                  className="rounded text-maroon focus:ring-maroon"
                />
              </div>
              <p className="text-[10px] text-gray-500">04:00 PM - 11:00 PM</p>
              <span className="text-[10px] text-gray-600">Satvik Dinner Boxes, Rotis, Kheer</span>
            </label>
          </div>
        </div>

        {/* Cooking Capacity & Operating Hours */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
            <Sliders size={16} className="text-maroon" />
            <span>Capacity & Railway Station Coverage</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Max Orders Cooked Per Hour</label>
              <input
                type="number"
                value={formData.maxOrdersPerHour}
                onChange={(e) => setFormData({ ...formData, maxOrdersPerHour: e.target.value })}
                className="w-full p-2.5 border rounded-xl"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">Prevents kitchen overload for tight train halts</span>
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Daily Total Meals Capacity</label>
              <input
                type="number"
                value={formData.dailyCapacity}
                onChange={(e) => setFormData({ ...formData, dailyCapacity: e.target.value })}
                className="w-full p-2.5 border rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-gray-700 font-semibold mb-1">Railway Delivery Stations (Station Codes, comma-separated)</label>
              <input
                type="text"
                value={formData.deliveryStations}
                onChange={(e) => setFormData({ ...formData, deliveryStations: e.target.value.toUpperCase() })}
                placeholder="BPL, ET"
                className="w-full p-2.5 border rounded-xl font-mono uppercase"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">Your delivery runners will service trains halting at these stations</span>
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Kitchen Open Time</label>
              <input
                type="time"
                value={formData.openTime}
                onChange={(e) => setFormData({ ...formData, openTime: e.target.value })}
                className="w-full p-2.5 border rounded-xl"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Kitchen Close Time</label>
              <input
                type="time"
                value={formData.closeTime}
                onChange={(e) => setFormData({ ...formData, closeTime: e.target.value })}
                className="w-full p-2.5 border rounded-xl"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold shadow flex items-center space-x-2 disabled:opacity-50"
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Availability Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

