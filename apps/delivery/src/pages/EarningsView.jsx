import React, { useState, useEffect } from 'react';
import api from '../services/api';
import DeliveryLayout from '../components/DeliveryLayout';
import {
  DollarSign,
  TrendingUp,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  CreditCard,
  Building,
  RefreshCw
} from 'lucide-react';

export default function EarningsView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchEarnings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/delivery/earnings');
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const handleDownloadStatement = () => {
    window.print();
  };

  if (loading || !data) {
    return (
      <DeliveryLayout>
        <div className="py-20 text-center text-xs text-gray-400">Loading wallet earnings...</div>
      </DeliveryLayout>
    );
  }

  const { earnings = {}, totalDeliveries = 0, history = [], settlements = [] } = data;
  const totalRupees = ((earnings.total || 0) / 100).toFixed(2);
  const pendingRupees = ((earnings.pendingSettlement || 0) / 100).toFixed(2);
  const paidRupees = ((earnings.paid || 0) / 100).toFixed(2);

  return (
    <DeliveryLayout>
      <div className="space-y-5 md:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg md:text-xl font-extrabold text-gray-900 font-display">
              Wallet & Payout Settlements
            </h1>
            <p className="text-xs text-gray-500">Fixed ₹35.00 payout per completed passenger drop-off</p>
          </div>

          <button
            onClick={handleDownloadStatement}
            className="self-start sm:self-auto px-4 py-2 bg-white border border-gray-200 rounded-xl text-maroon hover:bg-gray-50 text-xs font-bold shadow-xs flex items-center space-x-1.5 transition"
          >
            <Download size={15} />
            <span>Print Ledger</span>
          </button>
        </div>

        {/* Top KPI Cards (Responsive grid on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Primary Wallet Balance Card */}
          <div className="bg-gradient-to-br from-maroon via-maroon-dark to-maroon text-white p-5 rounded-2xl shadow-md space-y-3 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-saffron uppercase font-bold tracking-wider">
                Total Fleet Earnings
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/20 text-white">
                Weekly Cycle
              </span>
            </div>

            <p className="text-3xl font-extrabold font-display">₹{totalRupees}</p>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
              <div>
                <span className="text-[10px] text-white/60 block">Pending Payout</span>
                <span className="font-bold text-amber-300 text-sm">₹{pendingRupees}</span>
              </div>
              <div>
                <span className="text-[10px] text-white/60 block">Cleared Settlements</span>
                <span className="font-bold text-emerald-300 text-sm">₹{paidRupees}</span>
              </div>
            </div>
          </div>

          {/* Delivery Performance Stats */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Completed Drops</p>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-gray-900 mt-2">{totalDeliveries}</p>
            <p className="text-xs text-emerald-700 font-semibold mt-1">₹35.00 × {totalDeliveries} platform drop-offs</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Next Bank Transfer</p>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-railBlue flex items-center justify-center">
                <Building size={18} />
              </div>
            </div>
            <p className="text-xl font-bold text-railBlue mt-2">Every Tuesday</p>
            <p className="text-xs text-gray-400 mt-1">Direct NEFT / IMPS Bank Payout</p>
          </div>
        </div>

        {/* Settlement Records */}
        <div className="bg-white p-5 md:p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs md:text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-2">
              <CreditCard size={16} className="text-maroon" />
              <span>Bank Settlement History ({settlements.length})</span>
            </h2>
            <button
              onClick={fetchEarnings}
              className="text-xs font-bold text-maroon hover:underline flex items-center space-x-1"
            >
              <RefreshCw size={12} />
              <span>Refresh Ledger</span>
            </button>
          </div>

          {settlements.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-gray-200 rounded-2xl space-y-2">
              <CreditCard size={32} className="mx-auto text-gray-300" />
              <p className="font-bold text-xs text-gray-700">No Past Settlements Yet</p>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Completed deliveries are accumulated weekly and transferred directly to your registered bank account on Tuesday.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {settlements.map((s) => (
                <div
                  key={s._id}
                  className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-extrabold text-sm text-gray-900 font-mono">
                      ₹{(s.amountPaise / 100).toFixed(2)}
                    </span>
                    <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                      UTR: {s.utr || 'Pending clearance'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 border border-green-200">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DeliveryLayout>
  );
}

