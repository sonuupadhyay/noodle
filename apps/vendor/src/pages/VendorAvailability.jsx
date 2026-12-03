import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Sliders, Save, CheckCircle2, MapPin, Power } from 'lucide-react';

export default function VendorAvailability() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    isOpen: true,
    serviceCities: '',
    serviceLocalities: '',
    servicePincodes: '',
    deliveryRadiusKm: 10,
    maxOrdersPerHour: 25,
    openTime: '07:00',
    closeTime: '22:30'
  });

  useEffect(() => {
    api.get('/vendor/profile')
      .then((res) => {
        if (res.success && res.data) {
          setFormData({
            isOpen: res.data.operatingHours?.isOpen !== false,
            serviceCities: (res.data.serviceCities || []).join(', '),
            serviceLocalities: (res.data.serviceLocalities || []).join(', '),
            servicePincodes: (res.data.servicePincodes || []).join(', '),
            deliveryRadiusKm: res.data.deliveryRadiusKm || 10,
            maxOrdersPerHour: res.data.cookingCapacity?.maxOrdersPerHour || 25,
            openTime: res.data.operatingHours?.openTime || '07:00',
            closeTime: res.data.operatingHours?.closeTime || '22:30'
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    try {
      const payload = {
        isOpen: formData.isOpen,
        openTime: formData.openTime,
        closeTime: formData.closeTime,
        serviceCities: formData.serviceCities.split(',').map((s) => s.trim()).filter(Boolean),
        serviceLocalities: formData.serviceLocalities.split(',').map((s) => s.trim()).filter(Boolean),
        servicePincodes: formData.servicePincodes.split(',').map((s) => s.trim()).filter(Boolean),
        deliveryRadiusKm: Number(formData.deliveryRadiusKm) || 10,
        maxOrdersPerHour: parseInt(formData.maxOrdersPerHour, 10) || 25
      };

      const res = await api.put('/vendor/availability', payload);
      if (res.success) {
        setSuccess('Restaurant operating hours & home delivery coverage saved!');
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
        <div className="w-8 h-8 border-4 border-[#C94C5A] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs max-w-4xl">
      <div className="border-b border-[#F1D9DC] pb-4">
        <h1 className="text-xl font-bold font-display text-[#8F2638]">Kitchen Availability & Delivery Service Areas</h1>
        <p className="text-xs text-gray-500">Manage open/closed status, kitchen capacity, delivery radius, and serviceable PIN codes</p>
      </div>

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-bold flex items-center gap-2">
          <CheckCircle2 size={16} /> <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${formData.isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-[#FCE8E8] text-[#8F2638]'}`}>
              <Power size={18} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#24151A]">Accepting Marketplace Orders</h3>
              <p className="text-xs text-gray-500">When closed, customers cannot place new orders from your restaurant.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFormData({ ...formData, isOpen: !formData.isOpen })}
            className={`px-4 py-2 rounded-xl font-bold text-xs ${formData.isOpen ? 'bg-emerald-600 text-white' : 'bg-[#8F2638] text-white'}`}
          >
            {formData.isOpen ? 'OPEN NOW' : 'CLOSED'}
          </button>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#24151A] flex items-center gap-1.5">
            <MapPin size={16} className="text-[#C94C5A]" />
            <span>Home Delivery Service Areas & Radius</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Service Cities (comma-separated)</label>
              <input
                type="text"
                value={formData.serviceCities}
                onChange={(e) => setFormData({ ...formData, serviceCities: e.target.value })}
                placeholder="Indore, Ujjain"
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Delivery Radius (km)</label>
              <input
                type="number"
                min={1}
                max={50}
                value={formData.deliveryRadiusKm}
                onChange={(e) => setFormData({ ...formData, deliveryRadiusKm: e.target.value })}
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-gray-700 font-semibold mb-1">Serviceable Localities (comma-separated)</label>
              <input
                type="text"
                value={formData.serviceLocalities}
                onChange={(e) => setFormData({ ...formData, serviceLocalities: e.target.value })}
                placeholder="Palasia, Vijay Nagar, MG Road"
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-gray-700 font-semibold mb-1">Serviceable PIN Codes (comma-separated)</label>
              <input
                type="text"
                value={formData.servicePincodes}
                onChange={(e) => setFormData({ ...formData, servicePincodes: e.target.value })}
                placeholder="452001, 452002, 452010"
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl font-mono"
              />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#24151A] flex items-center gap-1.5">
            <Sliders size={16} className="text-[#C94C5A]" />
            <span>Kitchen Capacity & Operating Hours</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Max Orders Per Hour</label>
              <input
                type="number"
                value={formData.maxOrdersPerHour}
                onChange={(e) => setFormData({ ...formData, maxOrdersPerHour: e.target.value })}
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Kitchen Open Time</label>
              <input
                type="time"
                value={formData.openTime}
                onChange={(e) => setFormData({ ...formData, openTime: e.target.value })}
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Kitchen Close Time</label>
              <input
                type="time"
                value={formData.closeTime}
                onChange={(e) => setFormData({ ...formData, closeTime: e.target.value })}
                className="w-full p-2.5 border border-[#EBD0D4] rounded-xl"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs flex items-center gap-2"
        >
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save Coverage & Hours'}</span>
        </button>
      </form>
    </div>
  );
}
