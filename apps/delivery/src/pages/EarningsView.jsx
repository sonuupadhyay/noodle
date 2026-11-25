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
  RefreshCw,
  ShoppingBag,
  MapPin,
  UtensilsCrossed,
  ShieldCheck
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

  const { earnings = {}, metrics = {}, totalDeliveries = 0, history = [], settlements = [] } = data;
  const totalRupees = ((metrics.totalEarningsPaise ?? earnings.total ?? 0) / 100).toFixed(2);
  const todayRupees = ((metrics.todayEarningsPaise ?? earnings.today ?? 0) / 100).toFixed(2);
  const weeklyRupees = ((metrics.weeklyEarningsPaise ?? earnings.weekly ?? 0) / 100).toFixed(2);
  const monthlyRupees = ((metrics.monthlyEarningsPaise ?? earnings.monthly ?? 0) / 100).toFixed(2);
  const pendingRupees = ((metrics.pendingEarningsPaise ?? earnings.pendingSettlement ?? 0) / 100).toFixed(2);
  const completedDropsCount = metrics.completedDeliveries ?? (history.length || totalDeliveries || 0);

  return (
    <DeliveryLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 font-display">
              Delivery Earnings & Wallet
            </h1>
            <p className="text-xs text-gray-500">
              100% of dish delivery fees credited directly to your partner wallet upon completed passenger drop-off.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchEarnings}
              className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 text-xs font-bold shadow-xs flex items-center space-x-1.5 transition"
              title="Refresh ledger"
            >
              <RefreshCw size={14} />
              <span>Sync</span>
            </button>
            <button
              onClick={handleDownloadStatement}
              className="px-4 py-2 bg-maroon text-white hover:bg-maroon-dark rounded-xl text-xs font-bold shadow-xs flex items-center space-x-1.5 transition"
            >
              <Download size={14} />
              <span>Print Ledger</span>
            </button>
          </div>
        </div>

        {/* 6 Core KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* 1. Total Delivery Earnings */}
          <div className="bg-gradient-to-br from-maroon to-maroon-dark text-white p-4 rounded-2xl shadow-sm flex flex-col justify-between space-y-2 col-span-2 sm:col-span-1 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-saffron uppercase font-bold tracking-wider">Total Earnings</span>
              <DollarSign size={16} className="text-saffron" />
            </div>
            <div>
              <p className="text-2xl font-black font-display">₹{totalRupees}</p>
              <p className="text-[10px] text-white/70 mt-0.5">All-time deliveries</p>
            </div>
          </div>

          {/* 2. Today's Earnings */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Today's Earnings</span>
              <Calendar size={16} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-900 font-display">₹{todayRupees}</p>
              <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">Active shift payouts</p>
            </div>
          </div>

          {/* 3. Weekly Earnings */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Weekly Earnings</span>
              <TrendingUp size={16} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-900 font-display">₹{weeklyRupees}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Current cycle</p>
            </div>
          </div>

          {/* 4. Monthly Earnings */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Monthly Earnings</span>
              <Building size={16} className="text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-900 font-display">₹{monthlyRupees}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">This calendar month</p>
            </div>
          </div>

          {/* 5. Pending Earnings */}
          <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs bg-amber-50/20 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-amber-800 uppercase font-bold tracking-wider">Pending Earnings</span>
              <Clock size={16} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-amber-700 font-display">₹{pendingRupees}</p>
              <p className="text-[10px] text-amber-700 font-medium mt-0.5">Awaiting Tuesday UTR</p>
            </div>
          </div>

          {/* 6. Completed Deliveries */}
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Completed Drops</span>
              <CheckCircle2 size={16} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-900 font-display">{completedDropsCount}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Verified OTP drop-offs</p>
            </div>
          </div>
        </div>

        {/* Detailed Earnings History Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center space-x-2">
                <ShoppingBag size={16} className="text-maroon" />
                <span>Earnings History & Completed Deliveries ({history.length})</span>
              </h2>
              <p className="text-[11px] text-gray-500">
                Order-wise delivery charge breakdown credited for each successful coach drop-off.
              </p>
            </div>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 self-start sm:self-auto">
              100% Delivery Charge = Partner Earning
            </span>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <ShoppingBag size={32} className="mx-auto text-gray-300" />
              <p className="text-xs font-bold text-gray-700">No Completed Deliveries Yet</p>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Once you complete train platform deliveries and verify passenger OTPs, your dynamic delivery fee earnings will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Restaurant Name</th>
                    <th className="py-3 px-4">Delivery Date</th>
                    <th className="py-3 px-4">Delivery Station</th>
                    <th className="py-3 px-4 text-right">Delivery Charge</th>
                    <th className="py-3 px-4 text-right">Partner Earnings</th>
                    <th className="py-3 px-4 text-center">Settlement Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {history.map((ord) => {
                    const isSettled = ord.settlementStatus === 'SETTLED' || ord.settlementStatus === 'PROCESSED';
                    return (
                      <tr key={ord._id || ord.orderNumber} className="hover:bg-gray-50/60 transition">
                        <td className="py-3 px-4 font-mono font-bold text-gray-900">
                          #{ord.orderNumber}
                        </td>
                        <td className="py-3 px-4 font-bold text-gray-900">
                          <div className="flex items-center gap-1.5">
                            <UtensilsCrossed size={13} className="text-maroon shrink-0" />
                            <span>{ord.restaurantName || 'Jain Kitchen Partner'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                          {ord.deliveryDate
                            ? new Date(ord.deliveryDate).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : 'Recently'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-railBlue font-bold text-[11px]">
                            <MapPin size={11} />
                            <span>{ord.deliveryStation || ord.deliveryStationCode || 'BPL Platform'}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-gray-700">
                          ₹{Number(ord.deliveryCharge || 0).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-extrabold text-emerald-700 text-sm">
                          +₹{Number(ord.partnerEarnings || 0).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                              isSettled
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {ord.settlementStatus || 'PENDING'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bank Settlement History */}
        <div className="bg-white p-5 md:p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs md:text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-2">
              <CreditCard size={16} className="text-maroon" />
              <span>Bank Settlement History ({settlements.length})</span>
            </h2>
            <span className="text-[11px] text-gray-500">Every Tuesday Bank NEFT / IMPS</span>
          </div>

          {settlements.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-gray-200 rounded-2xl space-y-2">
              <CreditCard size={32} className="mx-auto text-gray-300" />
              <p className="font-bold text-xs text-gray-700">No Past Bank Settlements Yet</p>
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

