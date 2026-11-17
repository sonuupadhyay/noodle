import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Settings, Save, ShieldCheck, Cloud, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export default function SettingsView() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cloudinaryStatus, setCloudinaryStatus] = useState(null);
  const [testingCloudinary, setTestingCloudinary] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      if (res.success) {
        setSettings(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const checkCloudinary = async () => {
    setTestingCloudinary(true);
    try {
      const res = await api.get('/upload/status');
      setCloudinaryStatus(res);
    } catch (err) {
      setCloudinaryStatus({ success: false, message: err.message });
    } finally {
      setTestingCloudinary(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    checkCloudinary();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/admin/settings', settings);
      if (res.success) {
        alert('Platform Global Settings updated successfully!');
        setSettings(res.data);
      }
    } catch (err) {
      alert(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return <div className="p-8 text-center text-xs">Loading Settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Global Platform & Feasibility Engine Settings</h1>
          <p className="text-xs text-gray-500">Configure brand identity, financial commission defaults & delivery time safety buffers</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Brand General Details */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Platform Identity & Legal</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Brand Name (Configurable)</label>
              <input
                type="text"
                value={settings.general?.brandName || ''}
                onChange={(e) => setSettings({ ...settings, general: { ...settings.general, brandName: e.target.value } })}
                className="w-full border rounded p-2"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Tagline</label>
              <input
                type="text"
                value={settings.general?.tagline || ''}
                onChange={(e) => setSettings({ ...settings, general: { ...settings.general, tagline: e.target.value } })}
                className="w-full border rounded p-2"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">FSSAI Master License</label>
              <input
                type="text"
                value={settings.general?.fssaiLicense || ''}
                onChange={(e) => setSettings({ ...settings, general: { ...settings.general, fssaiLicense: e.target.value } })}
                className="w-full border rounded p-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Contact Phone</label>
              <input
                type="text"
                value={settings.general?.contactPhone || ''}
                onChange={(e) => setSettings({ ...settings, general: { ...settings.general, contactPhone: e.target.value } })}
                className="w-full border rounded p-2"
              />
            </div>
          </div>
        </div>

        {/* Booking Rules & Safety Buffers */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-gray-900 border-b pb-2">
            Delivery Feasibility Engine Buffers (Minutes)
          </h3>
          <p className="text-[11px] text-gray-500">
            Formula: Required Time = Preparation Buffer + Packing Buffer + Station Travel Buffer + Minimum Safety Buffer. Orders are accepted only when Available Train ETA &gt;= Required Time.
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Default Prep Buffer (mins)</label>
              <input
                type="number"
                value={settings.bookingRules?.defaultPrepBufferMinutes || 25}
                onChange={(e) => setSettings({
                  ...settings,
                  bookingRules: { ...settings.bookingRules, defaultPrepBufferMinutes: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Packing Buffer (mins)</label>
              <input
                type="number"
                value={settings.bookingRules?.defaultPackingBufferMinutes || 5}
                onChange={(e) => setSettings({
                  ...settings,
                  bookingRules: { ...settings.bookingRules, defaultPackingBufferMinutes: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Station Travel Buffer (mins)</label>
              <input
                type="number"
                value={settings.bookingRules?.defaultTravelBufferMinutes || 20}
                onChange={(e) => setSettings({
                  ...settings,
                  bookingRules: { ...settings.bookingRules, defaultTravelBufferMinutes: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Minimum Safety Buffer (mins)</label>
              <input
                type="number"
                value={settings.bookingRules?.minSafetyBufferMinutes || 15}
                onChange={(e) => setSettings({
                  ...settings,
                  bookingRules: { ...settings.bookingRules, minSafetyBufferMinutes: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Max Orders / Hour / Vendor</label>
              <input
                type="number"
                value={settings.bookingRules?.maxOrdersPerHourPerVendor || 25}
                onChange={(e) => setSettings({
                  ...settings,
                  bookingRules: { ...settings.bookingRules, maxOrdersPerHourPerVendor: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
            </div>
          </div>
        </div>

        {/* Financial Settings */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Financial Commission Defaults</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Platform Commission (%)</label>
              <input
                type="number"
                value={settings.financial?.defaultCommissionPercent || 20}
                onChange={(e) => setSettings({
                  ...settings,
                  financial: { ...settings.financial, defaultCommissionPercent: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2 font-bold text-maroon"
              />
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Platform Fee (Paise)</label>
              <input
                type="number"
                value={settings.financial?.platformFeePaise || 1000}
                onChange={(e) => setSettings({
                  ...settings,
                  financial: { ...settings.financial, platformFeePaise: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
              <span className="text-[10px] text-gray-500">1000 paise = ₹10.00</span>
            </div>
            <div>
              <label className="block text-gray-600 font-semibold mb-1">Delivery Fee (Paise)</label>
              <input
                type="number"
                value={settings.financial?.deliveryFeePaise || 5000}
                onChange={(e) => setSettings({
                  ...settings,
                  financial: { ...settings.financial, deliveryFeePaise: parseInt(e.target.value, 10) }
                })}
                className="w-full border rounded p-2"
              />
              <span className="text-[10px] text-gray-500">5000 paise = ₹50.00</span>
            </div>
          </div>
        </div>

        {/* Cloudinary Media & Document Storage */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center space-x-2">
              <Cloud className="text-blue-600" size={18} />
              <h3 className="font-bold text-sm text-gray-900">Cloudinary Media & Document Storage</h3>
            </div>
            <button
              type="button"
              onClick={checkCloudinary}
              disabled={testingCloudinary}
              className="px-3 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition"
            >
              <RefreshCw size={12} className={testingCloudinary ? 'animate-spin' : ''} />
              <span>{testingCloudinary ? 'Testing...' : 'Test Connection'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-[10px] text-gray-500 uppercase font-bold block">Cloud Name</span>
              <span className="font-mono font-bold text-gray-800 text-sm">{cloudinaryStatus?.data?.cloudName || 'df21o9qn5'}</span>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-[10px] text-gray-500 uppercase font-bold block">API Key</span>
              <span className="font-mono text-gray-800 text-sm">877568751356167</span>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-[10px] text-gray-500 uppercase font-bold block">Connection Status</span>
              <div className="flex items-center space-x-1.5 mt-0.5">
                {cloudinaryStatus?.success ? (
                  <>
                    <CheckCircle2 size={16} className="text-green-600" />
                    <span className="font-bold text-green-700 text-xs">Connected & Active (Ping OK)</span>
                  </>
                ) : (
                  <>
                    <AlertCircle size={16} className="text-amber-500" />
                    <span className="font-bold text-amber-700 text-xs">Checking Connection...</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-gray-500">
            Powered by Cloudinary CDN. Automatically stores and optimizes all FSSAI licenses, pure Jain kitchen photos, vendor affidavits, delivery partner KYC documents, and food item photographs.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-maroon hover:bg-maroon-dark text-white font-bold rounded-xl shadow flex items-center space-x-2 disabled:opacity-50"
        >
          <Save size={16} />
          <span>{saving ? 'Saving...' : 'Save Global Platform Settings'}</span>
        </button>
      </form>
    </div>
  );
}

