import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Users, Search, Ban, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function CustomersView() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/customers?search=${search}`);
      if (res.success) {
        setCustomers(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleToggleBlock = async (customerId) => {
    try {
      const res = await api.put(`/admin/customers/${customerId}/toggle-block`);
      if (res.success) {
        alert(res.message);
        fetchCustomers();
      }
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Passenger Customer Directory</h1>
          <p className="text-xs text-gray-500">View registered passengers with masked sensitive PII & access controls</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <form onSubmit={(e) => { e.preventDefault(); fetchCustomers(); }} className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search passenger name or phone..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-maroon"
          />
        </form>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Passenger Name</th>
                <th className="py-3 px-4">Masked Mobile</th>
                <th className="py-3 px-4">Masked Email</th>
                <th className="py-3 px-4">Registration Date</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-center">Safety Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-gray-500">
                    <Users size={36} className="mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-700 text-sm">No Registered Passengers Yet</p>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                      All dummy test data has been removed. Newly registered railway passengers will appear here.
                    </p>
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50">
                  <td className="py-3 px-4 font-bold text-gray-900">{c.name || 'Railway Passenger'}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-gray-700">{c.phone}</td>
                  <td className="py-3 px-4 font-mono text-gray-500">{c.email || 'N/A'}</td>
                  <td className="py-3 px-4 text-gray-500">
                    {new Date(c.createdAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      c.isBlocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {c.isBlocked ? 'BLOCKED' : 'ACTIVE'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => handleToggleBlock(c._id)}
                      className={`px-3 py-1 rounded text-xs font-semibold transition ${
                        c.isBlocked
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {c.isBlocked ? 'Unblock' : 'Block Access'}
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

