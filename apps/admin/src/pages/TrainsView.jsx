import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Train, Plus, Search, CheckCircle2 } from 'lucide-react';

export default function TrainsView() {
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTrain, setNewTrain] = useState({
    trainNumber: '',
    trainName: '',
    trainType: 'Superfast Express',
    sourceStation: '',
    destinationStation: '',
    operatingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  });

  const fetchTrains = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/trains');
      if (res.success) {
        setTrains(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrains();
  }, []);

  const handleCreateTrain = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/trains', newTrain);
      if (res.success) {
        alert('Train added to Master Registry!');
        setShowAddModal(false);
        fetchTrains();
      }
    } catch (err) {
      alert(err.message || 'Failed to add train');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Indian Railways Train Master</h1>
          <p className="text-xs text-gray-500">Master database of operating trains, schedules and route timings</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center space-x-2 px-3 py-2 bg-maroon hover:bg-maroon-dark text-white text-xs font-semibold rounded-lg shadow-sm"
        >
          <Plus size={14} />
          <span>Add Train to Master</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Train Number</th>
                <th className="py-3 px-4">Train Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Operating Days</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {trains.map((t) => (
                <tr key={t._id} className="hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono font-bold text-railBlue text-sm">{t.trainNumber}</td>
                  <td className="py-3 px-4 font-bold text-gray-900">{t.trainName}</td>
                  <td className="py-3 px-4 text-gray-600">{t.trainType}</td>
                  <td className="py-3 px-4 font-bold text-gray-800">{t.sourceStation}</td>
                  <td className="py-3 px-4 font-bold text-gray-800">{t.destinationStation}</td>
                  <td className="py-3 px-4 text-gray-500 text-[10px]">{t.operatingDays?.join(', ')}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                      ACTIVE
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
            <h3 className="font-bold text-base text-maroon">Add New Train to Master Registry</h3>
            <form onSubmit={handleCreateTrain} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Train Number (e.g. 12952)</label>
                <input
                  type="text"
                  required
                  value={newTrain.trainNumber}
                  onChange={(e) => setNewTrain({ ...newTrain, trainNumber: e.target.value })}
                  className="w-full border rounded p-2"
                />
              </div>
              <div>
                <label className="block text-gray-600 font-semibold mb-1">Train Name</label>
                <input
                  type="text"
                  required
                  value={newTrain.trainName}
                  onChange={(e) => setNewTrain({ ...newTrain, trainName: e.target.value })}
                  className="w-full border rounded p-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 font-semibold mb-1">Source Code</label>
                  <input
                    type="text"
                    required
                    value={newTrain.sourceStation}
                    onChange={(e) => setNewTrain({ ...newTrain, sourceStation: e.target.value.toUpperCase() })}
                    className="w-full border rounded p-2 uppercase"
                    placeholder="NDLS"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 font-semibold mb-1">Destination Code</label>
                  <input
                    type="text"
                    required
                    value={newTrain.destinationStation}
                    onChange={(e) => setNewTrain({ ...newTrain, destinationStation: e.target.value.toUpperCase() })}
                    className="w-full border rounded p-2 uppercase"
                    placeholder="MMCT"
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
                  Save Train
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

