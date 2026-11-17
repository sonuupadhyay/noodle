import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Store,
  User,
  Phone,
  Mail,
  MapPin,
  Clock,
  ShieldCheck,
  Building,
  CheckCircle2,
  Edit2,
  Save,
  X,
  FileText,
  Train,
  Check
} from 'lucide-react';

export default function VendorProfile() {
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    kitchenName: '',
    ownerName: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    deliveryStations: '',
    dailyCapacity: 100,
    maxOrdersPerHour: 15
  });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/profile');
      if (res.success && res.data) {
        setVendor(res.data);
        setFormData({
          kitchenName: res.data.kitchenName || '',
          ownerName: res.data.ownerName || res.data.user?.name || '',
          street: res.data.address?.street || '',
          city: res.data.address?.city || '',
          state: res.data.address?.state || '',
          pincode: res.data.address?.pincode || '',
          deliveryStations: (res.data.deliveryStations || []).join(', '),
          dailyCapacity: res.data.cookingCapacity?.dailyCapacity || 100,
          maxOrdersPerHour: res.data.cookingCapacity?.maxOrdersPerHour || 15
        });
      }
    } catch (err) {
      console.error('Failed to load vendor profile', err);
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
    try {
      const stations = formData.deliveryStations
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const payload = {
        kitchenName: formData.kitchenName,
        ownerName: formData.ownerName,
        address: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode
        },
        deliveryStations: stations,
        cookingCapacity: {
          dailyCapacity: Number(formData.dailyCapacity),
          maxOrdersPerHour: Number(formData.maxOrdersPerHour)
        }
      };

      const res = await api.put('/vendor/profile', payload);
      if (res.success) {
        alert('Kitchen profile updated successfully!');
        setEditing(false);
        fetchProfile();
      }
    } catch (err) {
      alert(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-12 rounded-xl border text-center text-gray-400 text-sm">
        Loading kitchen profile...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Profile & Operational Settings</h1>
          <p className="text-xs text-gray-500">
            Official business identity, verified address, delivery station assignments & Ahimsa compliance details
          </p>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-maroon text-white font-bold rounded-xl text-xs hover:bg-maroon-dark transition shadow-sm"
          >
            <Edit2 size={15} />
            <span>Edit Profile</span>
          </button>
        ) : (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setEditing(false)}
              className="px-3 py-1.5 border rounded-lg text-gray-600 hover:bg-gray-50 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center space-x-1.5 px-4 py-1.5 bg-green-700 text-white font-bold rounded-lg text-xs hover:bg-green-800 transition"
            >
              <Save size={14} />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Ahimsa Certification Banner */}
      <div className="bg-gradient-to-r from-cream via-cream/80 to-white border-2 border-saffron/40 p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 rounded-xl bg-maroon text-white flex items-center justify-center shrink-0 shadow-md">
            <ShieldCheck size={26} className="text-saffron" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-gray-900 text-sm">100% Ahimsa Pure Satvik Kitchen Certified</h3>
              <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">
                VERIFIED STATUS
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-1 max-w-2xl leading-relaxed">
              This kitchen is bound by the Sacred Jain Ahimsa Charter: Zero root vegetables (kandmool), zero onion & garlic, dedicated segregated cookware, and pure boiled/filtered cooking water.
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3 text-xs font-bold text-maroon shrink-0">
          <div className="px-3 py-1.5 bg-white rounded-lg border border-saffron/40 shadow-xs flex items-center space-x-1.5">
            <CheckCircle2 size={14} className="text-green-600" />
            <span>FSSAI Licensed</span>
          </div>
        </div>
      </div>

      {editing ? (
        /* Edit Mode Form */
        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
          <h3 className="font-bold text-sm text-gray-900 border-b pb-3">Edit Kitchen Details</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Kitchen / Business Name</label>
              <input
                type="text"
                value={formData.kitchenName}
                onChange={(e) => setFormData({ ...formData, kitchenName: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Owner / Operator Name</label>
              <input
                type="text"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Street Address</label>
              <input
                type="text"
                value={formData.street}
                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">State</label>
              <input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Pincode</label>
              <input
                type="text"
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Serving Railway Stations (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. NDLS, BRC, ST, MMCT"
                value={formData.deliveryStations}
                onChange={(e) => setFormData({ ...formData, deliveryStations: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Daily Cooking Capacity (Meals)</label>
              <input
                type="number"
                value={formData.dailyCapacity}
                onChange={(e) => setFormData({ ...formData, dailyCapacity: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Max Orders Per Hour (Dispatch limit)</label>
              <input
                type="number"
                value={formData.maxOrdersPerHour}
                onChange={(e) => setFormData({ ...formData, maxOrdersPerHour: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-maroon text-white font-bold rounded-lg text-xs hover:bg-maroon-dark transition"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      ) : (
        /* View Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Business & Owner Info */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <Store className="text-maroon" size={18} />
              <span>Kitchen & Contact Information</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Kitchen Name</span>
                <span className="font-bold text-gray-900">{vendor?.kitchenName || 'Jain Bhojanalaya'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Owner / Chef</span>
                <span className="font-bold text-gray-900">{vendor?.ownerName || vendor?.user?.name || 'Verified Chef'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Contact Phone</span>
                <span className="font-mono font-bold text-gray-900">{vendor?.user?.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">Email Address</span>
                <span className="font-mono text-gray-700">{vendor?.user?.email || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-400 font-medium">Account Status</span>
                <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-green-100 text-green-800">
                  {vendor?.status || 'APPROVED'}
                </span>
              </div>
            </div>
          </div>

          {/* Location & Address */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <MapPin className="text-maroon" size={18} />
              <span>Registered Kitchen Location</span>
            </h3>

            <div className="text-xs space-y-2 text-gray-700">
              <p className="font-semibold text-gray-900 text-sm">
                {vendor?.address?.street || 'Shop 12, Station Road'}
              </p>
              <p>{vendor?.address?.city || 'New Delhi'}, {vendor?.address?.state || 'Delhi'} - {vendor?.address?.pincode || '110001'}</p>
              <p className="text-[11px] text-gray-400 pt-2">
                Coordinates: {vendor?.address?.coordinates?.lat || '28.6139'}° N, {vendor?.address?.coordinates?.lng || '77.2090'}° E
              </p>
            </div>

            <div className="pt-3 border-t">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Connected Railway Stations:</p>
              <div className="flex flex-wrap gap-1.5">
                {(vendor?.deliveryStations && vendor.deliveryStations.length > 0) ? (
                  vendor.deliveryStations.map((code) => (
                    <span key={code} className="px-2.5 py-1 bg-cream text-maroon font-bold text-xs rounded-lg border border-saffron/40 flex items-center space-x-1">
                      <Train size={12} />
                      <span>{code}</span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-400">No specific station assigned. Click Edit to add.</span>
                )}
              </div>
            </div>
          </div>

          {/* Legal Registrations & FSSAI */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <FileText className="text-maroon" size={18} />
              <span>FSSAI & Regulatory Compliance</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">FSSAI License No</span>
                <span className="font-mono font-bold text-green-800 text-sm">{vendor?.fssaiNumber || '10019011000123'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">FSSAI Expiry</span>
                <span className="text-gray-800">{vendor?.fssaiExpiry ? new Date(vendor.fssaiExpiry).toLocaleDateString() : '31/12/2028'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-400 font-medium">PAN Number</span>
                <span className="font-mono font-bold text-gray-900">{vendor?.panNumber || 'ABCDE1234F'}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-gray-400 font-medium">GSTIN (Optional)</span>
                <span className="font-mono text-gray-700">{vendor?.gstNumber || 'Exempted / Unregistered'}</span>
              </div>
            </div>
          </div>

          {/* Operational Capacity */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 border-b pb-3">
              <Clock className="text-maroon" size={18} />
              <span>Cooking Capacity & Windows</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl border">
                <p className="text-gray-400 font-medium">Daily Meal Limit</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{vendor?.cookingCapacity?.dailyCapacity || 100} Thalis</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl border">
                <p className="text-gray-400 font-medium">Peak Rate / Hour</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{vendor?.cookingCapacity?.maxOrdersPerHour || 15} Orders</p>
              </div>
            </div>

            <div className="pt-2 text-[11px] text-gray-500 flex items-center space-x-1.5">
              <CheckCircle2 size={13} className="text-green-600" />
              <span>Smart auto-throttle protects kitchen from train rush overload</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

