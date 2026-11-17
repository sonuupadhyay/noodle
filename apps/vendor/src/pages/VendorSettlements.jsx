import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { DollarSign, FileText, CheckCircle2, Clock } from 'lucide-react';

export default function VendorSettlements() {
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSettlements = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/settlements');
      if (res.success) {
        setSettlements(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Bank Settlements & Payouts</h1>
          <p className="text-xs text-gray-500">Track 80% net food revenue transfers, platform commission deductions & bank UTR numbers</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Settlement Batch</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Orders Count</th>
                <th className="py-3 px-4">Gross Sales</th>
                <th className="py-3 px-4">Commission (20%)</th>
                <th className="py-3 px-4">Net Payout (80%)</th>
                <th className="py-3 px-4">Status & UTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {settlements.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-500">
                    No settlements processed yet. Weekly settlements occur automatically on Mondays.
                  </td>
                </tr>
              ) : (
                settlements.map((s) => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-gray-900">{s.settlementBatchId}</td>
                    <td className="py-3 px-4 text-gray-600">
                      {new Date(s.periodStart).toLocaleDateString()} - {new Date(s.periodEnd).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-700">{s.orderCount}</td>
                    <td className="py-3 px-4 font-bold text-gray-900">₹{(s.grossSalesPaise / 100).toFixed(2)}</td>
                    <td className="py-3 px-4 text-red-700 font-semibold">-₹{(s.commissionDeductedPaise / 100).toFixed(2)}</td>
                    <td className="py-3 px-4 text-green-700 font-bold text-sm">₹{(s.netPayablePaise / 100).toFixed(2)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'PROCESSED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {s.status}
                      </span>
                      {s.utrNumber && <p className="text-[10px] text-gray-500 font-mono mt-0.5">UTR: {s.utrNumber}</p>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

