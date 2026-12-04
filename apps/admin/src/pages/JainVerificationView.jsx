import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import {
  ShieldCheck,
  MapPin,
  Star,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  Search,
  RefreshCw
} from 'lucide-react';

export default function JainVerificationView({ defaultTab = 'verifications' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || defaultTab;

  const [verifications, setVerifications] = useState([]);
  const [serviceAreas, setServiceAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [saving, setSaving] = useState(false);

  const [certForm, setCertForm] = useState({
    status: 'VERIFIED',
    purityLevel: 'PURE_JAIN_SATVIK',
    inspectionNotes: '',
    noOnionGarlic: true,
    noRootVegetables: true,
    separateKitchen: true,
    dedicatedUtensils: true,
    freshOilOnly: true
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'service-areas') {
        const res = await api.get('/admin/service-areas');
        if (res.success) setServiceAreas(res.data || []);
      } else {
        const res = await api.get('/admin/jain-verifications');
        if (res.success) setVerifications(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleOpenInspect = (item) => {
    const v = item.vendor || item;
    const cert = item.certification || v.jainCertification || {};
    setSelectedVendor(v);
    setCertForm({
      status: cert.status || 'VERIFIED',
      purityLevel: cert.purityLevel || v.jainClassification || 'PURE_JAIN_SATVIK',
      inspectionNotes: cert.inspectionNotes || '',
      noOnionGarlic: cert.checklist?.noOnionGarlic ?? true,
      noRootVegetables: cert.checklist?.noRootVegetables ?? true,
      separateKitchen: cert.checklist?.separateKitchen ?? true,
      dedicatedUtensils: cert.checklist?.dedicatedUtensils ?? true,
      freshOilOnly: cert.checklist?.freshOilOnly ?? true
    });
  };

  const handleSaveCertification = async (e) => {
    e.preventDefault();
    if (!selectedVendor?._id) return;
    setSaving(true);
    try {
      const res = await api.put(`/admin/vendors/${selectedVendor._id}/jain-certification`, {
        status: certForm.status,
        purityLevel: certForm.purityLevel,
        inspectionNotes: certForm.inspectionNotes,
        checklist: {
          noOnionGarlic: certForm.noOnionGarlic,
          noRootVegetables: certForm.noRootVegetables,
          separateKitchen: certForm.separateKitchen,
          dedicatedUtensils: certForm.dedicatedUtensils,
          freshOilOnly: certForm.freshOilOnly
        }
      });
      if (res.success) {
        setSelectedVendor(null);
        fetchData();
      }
    } catch (err) {
      alert(err.message || 'Failed to update certification');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (vendorId, field, currentValue) => {
    try {
      const res = await api.patch(`/admin/vendors/${vendorId}/featured`, {
        [field]: !currentValue
      });
      if (res.success) fetchData();
    } catch (err) {
      alert(err.message || 'Failed to update vendor spotlight status');
    }
  };

  const filteredVerifications = verifications.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const v = item.vendor || item;
    return (
      v.kitchenName?.toLowerCase().includes(q) ||
      v.address?.city?.toLowerCase().includes(q) ||
      (v.serviceCities || []).join(' ').toLowerCase().includes(q)
    );
  });

  const filteredAreas = serviceAreas.filter((area) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      area.city?.toLowerCase().includes(q) ||
      (area.pincodes || []).join(' ').includes(q) ||
      (area.localities || []).join(' ').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F1D9DC] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[#8F2638]">
            {activeTab === 'service-areas'
              ? 'Marketplace Cities & PIN Code Service Areas'
              : 'Kitchen Hygiene & Quality Audit Governance'}
          </h1>
          <p className="text-xs text-[#66565A] mt-0.5">
            {activeTab === 'service-areas'
              ? 'Audit city coverage, active restaurants, and serviceable PIN codes across the Noodle marketplace'
              : 'Verify kitchen hygiene standards, food safety checklists, and featured homepage spotlights'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSearchParams({ tab: 'verifications' })}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeTab !== 'service-areas'
                ? 'bg-[#C94C5A] text-white shadow-sm'
                : 'bg-white border border-[#F1D9DC] text-[#66565A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="inline-flex items-center space-x-1.5">
              <ShieldCheck size={14} />
              <span>Kitchen Audits</span>
            </span>
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'service-areas' })}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'service-areas'
                ? 'bg-[#C94C5A] text-white shadow-sm'
                : 'bg-white border border-[#F1D9DC] text-[#66565A] hover:bg-[#FFF3F3]'
            }`}
          >
            <span className="inline-flex items-center space-x-1.5">
              <MapPin size={14} />
              <span>Service Areas</span>
            </span>
          </button>
          <button
            onClick={fetchData}
            className="p-2 bg-white border border-[#F1D9DC] rounded-xl text-[#8F2638] hover:bg-[#FCE8E8]"
            title="Refresh"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-2.5 text-[#94858A]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            activeTab === 'service-areas'
              ? 'Search by city, locality or PIN code...'
              : 'Search by restaurant name or city...'
          }
          className="w-full pl-10 pr-4 py-2 text-xs bg-white border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A]"
        />
      </div>

      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-[#F1D9DC] text-center text-xs text-[#66565A]">
          Loading marketplace governance records...
        </div>
      ) : activeTab === 'service-areas' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAreas.length === 0 ? (
            <div className="col-span-full bg-white p-12 rounded-2xl border border-[#F1D9DC] text-center text-xs text-[#66565A]">
              No active marketplace cities configured yet.
            </div>
          ) : (
            filteredAreas.map((area, idx) => (
              <div key={idx} className="bg-white p-5 rounded-2xl border border-[#F1D9DC] shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-[#FFF3F3] pb-2.5">
                  <div className="flex items-center space-x-2">
                    <div className="p-2 rounded-xl bg-[#FCE8E8] text-[#8F2638]">
                      <MapPin size={16} />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#171219]">{area.city || 'Unnamed City'}</h3>
                      <p className="text-[11px] text-[#66565A]">{area.vendorCount || 0} active kitchens</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FCE8E8] text-[#8F2638]">
                    {(area.pincodes || []).length} PINs
                  </span>
                </div>

                {area.localities && area.localities.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#94858A] block mb-1">Localities</span>
                    <div className="flex flex-wrap gap-1">
                      {area.localities.slice(0, 8).map((loc) => (
                        <span key={loc} className="px-2 py-0.5 bg-[#FFF3F3] text-[#651B2B] text-[10px] rounded border border-[#F1D9DC]">
                          {loc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[10px] font-bold uppercase text-[#94858A] block mb-1">Serviceable PIN Codes</span>
                  <div className="flex flex-wrap gap-1">
                    {(area.pincodes || []).slice(0, 10).map((pin) => (
                      <span key={pin} className="px-2 py-0.5 bg-white text-[#8F2638] font-mono font-bold text-[10px] rounded border border-[#EBD0D4]">
                        {pin}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#F1D9DC] shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FFF3F3] border-b border-[#F1D9DC] text-[#651B2B] font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Restaurant / Kitchen</th>
                <th className="py-3.5 px-4">City & Service Areas</th>
                <th className="py-3.5 px-4">Purity Classification</th>
                <th className="py-3.5 px-4">Audit Status</th>
                <th className="py-3.5 px-4 text-center">Marketplace Spotlight</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FFF3F3]">
              {filteredVerifications.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-[#66565A]">
                    No kitchen quality audit records matched.
                  </td>
                </tr>
              ) : (
                filteredVerifications.map((item) => {
                  const v = item.vendor || item;
                  const cert = item.certification || v.jainCertification || {};
                  const status = cert.status || 'PENDING';
                  return (
                    <tr key={v._id} className="hover:bg-[#FFFAFA] transition">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#171219]">{v.kitchenName}</p>
                        <p className="text-[11px] text-[#66565A]">{v.ownerName || 'Kitchen Partner'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#171219]">{v.address?.city || (v.serviceCities || [])[0] || 'N/A'}</p>
                        <p className="text-[10px] font-mono text-[#66565A]">
                          {(v.servicePincodes || []).slice(0, 4).join(', ') || v.address?.pincode || 'No PINs'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 bg-[#FCE8E8] text-[#8F2638] rounded-full text-[10px] font-bold">
                          {({
                            PURE_JAIN_SATVIK: 'Noodle Gold Verified',
                            PURE_JAIN: 'Noodle Gold Verified',
                            ZERO_ONION_GARLIC: 'Pure Veg & Diet Friendly',
                            PURE_VEG_SATVIK: 'Standard Hygiene Certified'
                          }[cert.purityLevel || v.jainClassification] || 'Verified Partner')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center space-x-1 ${
                            status === 'VERIFIED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'REJECTED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {status === 'VERIFIED' ? (
                            <CheckCircle2 size={11} />
                          ) : status === 'REJECTED' ? (
                            <XCircle size={11} />
                          ) : (
                            <AlertCircle size={11} />
                          )}
                          <span>{status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center space-x-1.5">
                        <button
                          onClick={() => handleToggleFeatured(v._id, 'isFeatured', v.isFeatured)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                            v.isFeatured
                              ? 'bg-[#C94C5A] text-white border-[#C94C5A]'
                              : 'bg-white text-[#66565A] border-[#EBD0D4] hover:border-[#C94C5A]'
                          }`}
                        >
                          <Sparkles size={10} className="inline mr-1" />
                          {v.isFeatured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          onClick={() => handleToggleFeatured(v._id, 'isRecommended', v.isRecommended)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                            v.isRecommended
                              ? 'bg-[#8F2638] text-white border-[#8F2638]'
                              : 'bg-white text-[#66565A] border-[#EBD0D4] hover:border-[#8F2638]'
                          }`}
                        >
                          <Star size={10} className="inline mr-1" />
                          {v.isRecommended ? 'Recommended' : 'Recommend'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenInspect(item)}
                          className="px-3 py-1.5 bg-[#FCE8E8] hover:bg-[#F8D7DA] text-[#8F2638] rounded-xl font-bold text-[11px] transition"
                        >
                          Inspect / Certify
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Inspect & Certify Modal */}
      {selectedVendor && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCertification} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#F1D9DC] space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#F1D9DC] pb-3">
              <div>
                <h3 className="font-bold text-base text-[#8F2638] font-display">Kitchen Quality Audit</h3>
                <p className="text-[11px] text-[#66565A]">{selectedVendor.kitchenName}</p>
              </div>
              <button type="button" onClick={() => setSelectedVendor(null)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#171219] mb-1">Certification Status</label>
                <select
                  value={certForm.status}
                  onChange={(e) => setCertForm({ ...certForm, status: e.target.value })}
                  className="w-full p-2 border border-[#EBD0D4] rounded-xl bg-white"
                >
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="PENDING">PENDING</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#171219] mb-1">Kitchen Tier</label>
                <select
                  value={certForm.purityLevel}
                  onChange={(e) => setCertForm({ ...certForm, purityLevel: e.target.value })}
                  className="w-full p-2 border border-[#EBD0D4] rounded-xl bg-white"
                >
                  <option value="PURE_JAIN_SATVIK">Noodle Gold Verified</option>
                  <option value="ZERO_ONION_GARLIC">Pure Veg &amp; Diet Friendly</option>
                  <option value="PURE_VEG_SATVIK">Standard Hygiene Certified</option>
                </select>
              </div>
            </div>

            <div className="bg-[#FFF3F3] p-3 rounded-xl border border-[#F1D9DC] space-y-2">
              <p className="font-bold text-[#651B2B] text-[11px]">Mandatory Kitchen Verification Checklist</p>
              {[
                ['noOnionGarlic', 'Verified Fresh Raw Ingredients & Storage'],
                ['noRootVegetables', 'Tamper-Evident Packaging Compliance'],
                ['separateKitchen', 'Clean Prep Counters & Sanitized Equipment'],
                ['dedicatedUtensils', 'Segregated Vegetarian Cooking Stations'],
                ['freshOilOnly', 'Fresh Oil & Filtered Water Standard']
              ].map(([key, label]) => (
                <label key={key} className="flex items-center space-x-2 text-[#171219]">
                  <input
                    type="checkbox"
                    checked={Boolean(certForm[key])}
                    onChange={(e) => setCertForm({ ...certForm, [key]: e.target.checked })}
                    className="accent-[#C94C5A]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="block font-semibold text-[#171219] mb-1">Inspection Remarks</label>
              <textarea
                rows={2}
                value={certForm.inspectionNotes}
                onChange={(e) => setCertForm({ ...certForm, inspectionNotes: e.target.value })}
                placeholder="Inspector notes, verification proof or remediation remarks..."
                className="w-full p-2 border border-[#EBD0D4] rounded-xl"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-[#F1D9DC]">
              <button
                type="button"
                onClick={() => setSelectedVendor(null)}
                className="px-4 py-2 rounded-xl border border-[#EBD0D4] text-[#66565A] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold"
              >
                {saving ? 'Saving...' : 'Save Certification'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
