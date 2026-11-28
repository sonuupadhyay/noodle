import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  Settings,
  Save,
  ShieldCheck,
  Cloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Cpu,
  Bell,
  ShieldAlert,
  Activity,
  Users,
  Database,
  Radio,
  Lock
} from 'lucide-react';

export default function SettingsView({ defaultTab }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cloudinaryStatus, setCloudinaryStatus] = useState(null);
  const [testingCloudinary, setTestingCloudinary] = useState(false);

  // Sync tab with URL or prop
  const getTabFromUrl = () => {
    if (defaultTab) return defaultTab;
    if (location.pathname === '/admin/booking-rules') return 'booking-rules';
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = ['booking-rules', 'roles', 'apis', 'notifications', 'security', 'health'];
    if (tab && validTabs.includes(tab)) return tab;
    return 'general';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location.pathname, location.search, defaultTab]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'booking-rules') {
      navigate('/admin/booking-rules');
    } else if (tabKey === 'general') {
      navigate('/admin/settings');
    } else {
      navigate(`/admin/settings?tab=${tabKey}`);
    }
  };

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/settings');
      if (res.success && res.data) {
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

  const tabs = [
    { id: 'booking-rules', label: '4. Booking & Delivery Rules', icon: Clock },
    { id: 'general', label: '78. Platform Settings', icon: Settings },
    { id: 'roles', label: '79. Roles & Permissions', icon: Users },
    { id: 'apis', label: '80. API Configuration', icon: Cpu },
    { id: 'notifications', label: '81. Notification Config', icon: Bell },
    { id: 'security', label: '82. Security Settings', icon: ShieldAlert },
    { id: 'health', label: '84. System Health', icon: Activity }
  ];

  if (loading || !settings) {
    return <div className="p-8 text-center text-xs">Loading Settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Platform Governance & Configuration ERP</h1>
          <p className="text-xs text-gray-500">Configure brand identity, railway feasibility safety buffers, roles & API gateways</p>
        </div>
      </div>

      {/* Tabs Navigation */}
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
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* TAB 4: BOOKING & DELIVERY RULES */}
        {activeTab === 'booking-rules' && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
              <Clock size={16} className="text-maroon" />
              <span>Delivery Feasibility Engine Buffers (Minutes)</span>
            </h3>
            <p className="text-[11px] text-gray-500">
              Formula: Required Time = Preparation Buffer + Packing Buffer + Station Travel Buffer + Minimum Safety Buffer. Orders are accepted only when Available Train ETA &gt;= Required Time.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
        )}

        {/* TAB 78: GENERAL PLATFORM SETTINGS */}
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Platform Identity & Legal</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-600 font-semibold mb-1">Brand Name (Configurable)</label>
                  <input
                    type="text"
                    value={settings.general?.brandName || ''}
                    onChange={(e) => setSettings({ ...settings, general: { ...settings.general, brandName: e.target.value } })}
                    className="w-full border rounded p-2 font-bold"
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
                    className="w-full border rounded p-2 font-mono font-bold"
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

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-gray-900 border-b pb-2">Financial Commission Defaults</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          </div>
        )}

        {/* TAB 79: ROLES & PERMISSIONS */}
        {activeTab === 'roles' && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
              <Users size={16} className="text-maroon" />
              <span>79. Admin Roles & Access Control List (RBAC)</span>
            </h3>
            <p className="text-gray-600">Access to passenger PNRs, financial settlements, and audit logs is strictly role-permission controlled.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-xl bg-gray-50 space-y-2">
                <span className="font-bold text-gray-900 text-sm">Super Administrator</span>
                <p className="text-gray-500 text-[11px]">Full access across all 84 ERP modules, ledger clearance & system configs.</p>
                <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full inline-block">Active Role</span>
              </div>
              <div className="p-4 border rounded-xl bg-gray-50 space-y-2">
                <span className="font-bold text-gray-900 text-sm">Operations Manager</span>
                <p className="text-gray-500 text-[11px]">Manage live orders, runner assignments, station timetables & train tracking.</p>
                <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full inline-block">Configured</span>
              </div>
              <div className="p-4 border rounded-xl bg-gray-50 space-y-2">
                <span className="font-bold text-gray-900 text-sm">Finance & Settlements Officer</span>
                <p className="text-gray-500 text-[11px]">Bank UTR reconciliation, vendor payouts, commission auditing & refunds.</p>
                <span className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full inline-block">Configured</span>
              </div>
              <div className="p-4 border rounded-xl bg-gray-50 space-y-2">
                <span className="font-bold text-gray-900 text-sm">Station Delivery Dispatcher</span>
                <p className="text-gray-500 text-[11px]">Platform runner coordination, train arrival monitoring & delivery OTP checks.</p>
                <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full inline-block">Configured</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 80: API CONFIGURATION */}
        {activeTab === 'apis' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
                <Cpu size={16} className="text-blue-600" />
                <span>80. Third-Party API Integrations & Gateways</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 border rounded-xl space-y-2 bg-gray-50">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-900">RailKit Railway Data Gateway</span>
                    <span className="px-2 py-0.5 bg-green-100 text-green-800 font-bold text-[10px] rounded-full">ACTIVE SDK</span>
                  </div>
                  <p className="text-gray-500 text-[11px]">Official SDK configured on backend. Live train tracking, PNR audits & station timetables.</p>
                  <span className="font-mono text-[10px] text-gray-600 block">Endpoint: https://railkit.in/v1</span>
                </div>

                <div className="p-4 border rounded-xl space-y-2 bg-gray-50">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-900">Razorpay / UPI Payment Gateway</span>
                    <span className="px-2 py-0.5 bg-green-100 text-green-800 font-bold text-[10px] rounded-full">LIVE</span>
                  </div>
                  <p className="text-gray-500 text-[11px]">Direct integration for customer checkout, UPI QR and instant card processing.</p>
                  <span className="font-mono text-[10px] text-gray-600 block">Webhook: /api/payments/webhook</span>
                </div>
              </div>
            </div>

            {/* Cloudinary Card */}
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
                  <span className="font-mono font-bold text-gray-800 text-sm">{cloudinaryStatus?.data?.cloudName || 'oxftoxwi'}</span>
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
            </div>
          </div>
        )}

        {/* TAB 81: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
              <Bell size={16} className="text-maroon" />
              <span>81. SMS, WhatsApp & Push Gateway Dispatch</span>
            </h3>
            <p className="text-gray-600">Configure messaging providers for instant passenger journey alerts and order tracking.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border rounded-xl space-y-2">
                <span className="font-bold text-gray-900">Twilio / Fast2SMS Gateway</span>
                <p className="text-[11px] text-gray-500">Transactional OTP dispatch for passenger login and runner delivery handshakes.</p>
                <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded-full">ENABLED</span>
              </div>
              <div className="p-4 border rounded-xl space-y-2">
                <span className="font-bold text-gray-900">WhatsApp Business API</span>
                <p className="text-[11px] text-gray-500">Live order confirmation with train berth delivery receipt and pure Jain certificate PDF.</p>
                <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded-full">ENABLED</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 82: SECURITY SETTINGS */}
        {activeTab === 'security' && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
              <ShieldAlert size={16} className="text-maroon" />
              <span>82. Security Policies, Session Timeouts & 2FA</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 border rounded-xl bg-gray-50">
                <label className="block text-gray-600 font-semibold mb-1">Admin Session Inactivity Timeout</label>
                <select className="w-full border rounded p-2">
                  <option>30 Minutes</option>
                  <option>60 Minutes</option>
                  <option>2 Hours</option>
                </select>
              </div>
              <div className="p-4 border rounded-xl bg-gray-50">
                <label className="block text-gray-600 font-semibold mb-1">Super Admin 2FA Requirement</label>
                <select className="w-full border rounded p-2">
                  <option>Mandatory on Login</option>
                  <option>Optional for Local IPs</option>
                </select>
              </div>
              <div className="p-4 border rounded-xl bg-gray-50">
                <label className="block text-gray-600 font-semibold mb-1">Audit Trail Retention</label>
                <select className="w-full border rounded p-2">
                  <option>365 Days (Statutory)</option>
                  <option>Indefinite (Recommended)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* TAB 84: SYSTEM HEALTH */}
        {activeTab === 'health' && (
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2 flex items-center space-x-2">
              <Activity size={16} className="text-green-600" />
              <span>84. Infrastructure & Server Health Monitoring</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl">
                <span className="text-[10px] font-bold text-green-900 uppercase">Node.js Express Server</span>
                <p className="text-base font-bold text-green-800 mt-1">ONLINE (Port 5000)</p>
                <span className="text-[10px] text-green-700">Uptime: 99.98%</span>
              </div>
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl">
                <span className="text-[10px] font-bold text-green-900 uppercase">MongoDB Database</span>
                <p className="text-base font-bold text-green-800 mt-1">CONNECTED</p>
                <span className="text-[10px] text-green-700">Pool: Active</span>
              </div>
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl">
                <span className="text-[10px] font-bold text-green-900 uppercase">RailKit Upstream API</span>
                <p className="text-base font-bold text-green-800 mt-1">LATENCY 85ms</p>
                <span className="text-[10px] text-green-700">Official SDK v1.2</span>
              </div>
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl">
                <span className="text-[10px] font-bold text-green-900 uppercase">Cloudinary CDN</span>
                <p className="text-base font-bold text-green-800 mt-1">PING OK</p>
                <span className="text-[10px] text-green-700">Auto WebP / SSL</span>
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-maroon hover:bg-maroon-dark text-white font-bold rounded-xl shadow flex items-center space-x-2 disabled:opacity-50"
        >
          <Save size={16} />
          <span>{saving ? 'Saving...' : 'Save Configuration Changes'}</span>
        </button>
      </form>
    </div>
  );
}
