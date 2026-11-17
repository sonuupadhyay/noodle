import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Building2, Plus, Search, MapPin } from 'lucide-react';

export default function StationsView() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStation, setNewStation] = useState({
    stationCode: '',
    stationName: '',
    city: '',
    state: '',
    platforms: 6
  });

  const fetchStations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/stations');
      if (res.success) {
        setStations(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations();
  }, []);

  const handleCreateStation = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/stations', newStation);
      if (res.success) {
        alert('Station added to Master Registry!');
        setShowAddModal(false);
        fetchStations();
      }
    } catch (err) {
      alert(err.message || 'Failed to add station');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Railway Stations Master</h1>
          <p className="text-xs text-gray-500">All registered station hubs with platform count and delivery vendor coverage</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center space-x-2 px-3 py-2 bg-maroon hover:bg-maroon-dark text-white text-xs font-semibold rounded-lg shadow-sm"
        >
          <Plus size={14} />
          <span>Add Railway Station</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Station Code</th>
                <th className="py-3 px-4">Station Name</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4">Platforms</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stations.map((s) => (
                <tr key={s._id} className="hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono font-bold text-maroon text-sm">{s.stationCode}</td>
                  <td className="py-3 px-4 font-bold text-gray-900">{s.stationName}</td>
                  <td className="py-3 px-4 font-semibold text-gray-800">{s.city}</td>
                  <td className="py-3 px-4 text-gray-600">{s.state}</td>
                  <td className="py-3 px-4 font-bold text-gray-700">{s.platforms} Platforms</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                      DELIVERY ACTIVE
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border space-y-4">
            <h3 className="font-bold text-base text-maroon">Add Station to Master Registry</h3>
            <form onSubmit={handleCreateStation} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Station Code (e.g. BPL)</label>
                <input
                  type="text"
                  required
                  value={newStation.stationCode}
                  onChange={(e) => setNewStation({ ...newStation, stationCode: e.target.value.toUpperCase() })}
                  className="w-full border rounded p-2 uppercase font-mono"
                  placeholder="BPL"
                />
              </div>
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Station Full Name</label>
                <input
                  type="text"
                  required
                  value={newStation.stationName}
                  onChange={(e) => setNewStation({ ...newStation, stationName: e.target.value })}
                  className="w-full border rounded p-2"
                  placeholder="Bhopal Junction"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 font-semibold mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={newStation.city}
                    onChange={(e) => setNewStation({ ...newStation, city: e.target.value })}
                    className="w-full border rounded p-2"
                    placeholder="Bhopal"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 font-semibold mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={newStation.state}
                    onChange={(e) => setNewStation({ ...newStation, state: e.target.value })}
                    className="w-full border rounded p-2"
                    placeholder="Madhya Pradesh"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-maroon text-white rounded text-xs font-semibold"
                >
                  Save Station
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

