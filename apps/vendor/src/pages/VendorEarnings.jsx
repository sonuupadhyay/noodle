import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
  DollarSign,
  TrendingUp,
  Percent,
  Wallet,
  Building,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Calendar,
  Layers,
  FileSpreadsheet,
  Landmark,
  MapPin,
  Loader2,
  Edit2
} from 'lucide-react';
import { fetchIFSCDetails } from '../utils/bankData';

export default function VendorEarnings() {
  const [data, setData] = useState({
    totalSalesPaise: 0,
    platformCommissionPaise: 0,
    vendorEarningsPaise: 0,
    paidSettlementsPaise: 0,
    pendingSettlementsPaise: 0,
    orderCount: 0,
    settlements: []
  });
  const [orders, setOrders] = useState([]);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [ifscDetails, setIfscDetails] = useState(null);
  const [ifscLoading, setIfscLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState('ALL');

  const fetchEarningsData = async () => {
    setLoading(true);
    try {
      const [earningsRes, ordersRes, profileRes] = await Promise.all([
        api.get('/vendor/earnings'),
        api.get('/vendor/orders?status=completed'),
        api.get('/vendor/profile')
      ]);

      if (earningsRes.success && earningsRes.data) {
        setData(earningsRes.data);
      }
      if (ordersRes.success && ordersRes.data) {
        setOrders(ordersRes.data);
      }
      if (profileRes.success && profileRes.data) {
        setVendorProfile(profileRes.data);
        const ifsc = profileRes.data.bankDetails?.ifsc;
        if (ifsc && ifsc.length === 11) {
          setIfscLoading(true);
          fetchIFSCDetails(ifsc)
            .then((r) => {
              if (r.success) setIfscDetails(r.data);
            })
            .finally(() => setIfscLoading(false));
        }
      }
    } catch (err) {
      console.error('Failed to load earnings data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsData();
  }, []);

  const totalSales = (data.totalSalesPaise || 0) / 100;
  const platformCommission = (data.platformCommissionPaise || 0) / 100;
  const netEarnings = (data.vendorEarningsPaise || 0) / 100;
  const paidSettlements = (data.paidSettlementsPaise || 0) / 100;
  const pendingSettlements = (data.pendingSettlementsPaise || 0) / 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Revenue & Financial Earnings</h1>
          <p className="text-xs text-gray-500">
            Real-time accounting of your 80% net food revenue, 20% platform commission, and bank transfers
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/vendor/settlements"
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-maroon border border-maroon/30 rounded-lg hover:bg-cream/60 transition"
          >
            <FileSpreadsheet size={15} />
            <span>Bank Settlement Statements</span>
          </Link>
        </div>
      </div>

      {/* Top Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 uppercase">Gross Food Sales</span>
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <DollarSign size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-gray-900">₹{totalSales.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-1">{data.orderCount} Delivered Orders</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 uppercase">Platform Fee (20%)</span>
            <div className="p-1.5 rounded-lg bg-red-50 text-red-600">
              <Percent size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-red-700">-₹{platformCommission.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-1">Railway coordination & runner tech</p>
        </div>

        <div className="bg-white p-4 rounded-xl border-2 border-saffron/40 shadow-sm bg-gradient-to-br from-cream/40 to-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-maroon uppercase">Net Kitchen Share (80%)</span>
            <div className="p-1.5 rounded-lg bg-amber-100 text-maroon">
              <TrendingUp size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-maroon">₹{netEarnings.toFixed(2)}</p>
          <p className="text-[10px] text-green-700 font-semibold mt-1">Your 80% food earnings</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 uppercase">Settled to Bank</span>
            <div className="p-1.5 rounded-lg bg-green-50 text-green-700">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-green-700">₹{paidSettlements.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-1">UTR Verified transfers</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 uppercase">Pending Settlement</span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <Clock size={16} />
            </div>
          </div>
          <p className="text-xl font-bold text-amber-700">₹{pendingSettlements.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-1">Disbursing next Monday</p>
        </div>
      </div>

      {/* Bank Account Details & Payout Schedule Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
              <Landmark className="text-maroon" size={18} />
              <span>Designated Payout Bank Account</span>
            </h2>
            <Link
              to="/vendor/profile"
              className="text-xs text-maroon hover:text-maroon-dark font-bold flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-maroon/20 hover:bg-cream/50 transition"
            >
              <Edit2 size={13} />
              <span>Change Account</span>
            </Link>
          </div>

          {vendorProfile?.bankDetails?.accountNumber ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-50/80 p-4 rounded-xl border border-gray-200 text-xs">
                <div>
                  <p className="text-gray-400 font-medium">Bank Name</p>
                  <p className="font-bold text-gray-900 text-sm mt-0.5 flex items-center gap-1.5">
                    <Building size={14} className="text-maroon shrink-0" />
                    {vendorProfile.bankDetails.bankName || 'Verified Bank'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-medium">Account Number</p>
                  <p className="font-mono font-bold text-gray-900 text-sm mt-0.5">
                    •••• •••• {vendorProfile.bankDetails.accountNumber.slice(-4)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-medium">IFSC Code</p>
                  <p className="font-mono font-bold text-maroon text-sm mt-0.5">{vendorProfile.bankDetails.ifsc || 'N/A'}</p>
                </div>
                <div className="sm:col-span-3 pt-2 border-t text-[11px] text-gray-500 flex items-center space-x-1.5">
                  <ShieldCheck size={14} className="text-green-600" />
                  <span>Account Holder: <strong>{vendorProfile.bankDetails.accountHolder || vendorProfile.ownerName}</strong> (KYC Verified for 80% Net Settlements)</span>
                </div>
              </div>

              {/* Verified RBI Branch Location Card */}
              {ifscDetails ? (
                <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start space-x-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Landmark size={16} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-emerald-950 text-sm">{ifscDetails.bank}</h4>
                          <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center gap-1">
                            <CheckCircle2 size={11} />
                            <span>RBI Verified Branch</span>
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-emerald-800 mt-0.5">
                          Branch: {ifscDetails.branch}
                        </p>
                      </div>
                    </div>
                    {ifscDetails.micr && (
                      <span className="text-[11px] font-mono text-gray-500 bg-white/80 px-2 py-1 rounded-lg border border-emerald-200">
                        MICR: {ifscDetails.micr}
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-emerald-200/70 text-xs text-gray-700 space-y-1.5">
                    <div className="flex items-start gap-1.5">
                      <MapPin size={14} className="text-emerald-700 shrink-0 mt-0.5" />
                      <span><strong>Official Branch Address:</strong> {ifscDetails.address}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] bg-white/80 p-2.5 rounded-xl border border-emerald-200/50">
                      <div><span className="text-gray-500">City / Centre:</span> <strong className="text-gray-900 block">{ifscDetails.city || 'N/A'}</strong></div>
                      <div><span className="text-gray-500">District:</span> <strong className="text-gray-900 block">{ifscDetails.district || 'N/A'}</strong></div>
                      <div><span className="text-gray-500">State:</span> <strong className="text-gray-900 block">{ifscDetails.state || 'N/A'}</strong></div>
                      <div>
                        <span className="text-gray-500">Settlement Rails:</span>
                        <span className="text-emerald-700 font-bold block">
                          {[ifscDetails.neft && 'NEFT', ifscDetails.rtgs && 'RTGS', ifscDetails.imps && 'IMPS', ifscDetails.upi && 'UPI'].filter(Boolean).join(' • ') || 'NEFT/RTGS'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : ifscLoading ? (
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center space-x-2 text-xs text-gray-600">
                  <Loader2 size={14} className="animate-spin text-maroon" />
                  <span>Loading verified RBI branch location details...</span>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
              <span>No bank account linked yet. Please complete your bank details to receive weekly settlements.</span>
              <Link to="/vendor/profile" className="px-3 py-1.5 bg-amber-600 text-white font-bold rounded-lg hover:bg-amber-700 transition shrink-0 ml-3">
                Configure Payout Bank
              </Link>
            </div>
          )}
        </div>

        <div className="bg-cream/80 border border-saffron/40 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-maroon font-bold text-xs uppercase tracking-wider mb-2">
              <Calendar size={16} />
              <span>Settlement Cycle</span>
            </div>
            <h3 className="font-bold text-gray-900 text-sm">Weekly Direct Bank Transfer</h3>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              Every Monday at 11:00 AM, our automated clearing engine calculates the net 80% food earnings for all orders delivered in the preceding cycle and initiates IMPS/NEFT transfers.
            </p>
          </div>
          <div className="pt-3 border-t border-saffron/20 mt-3 flex items-center justify-between text-[11px] font-semibold text-maroon">
            <span>Next Payout Window:</span>
            <span className="px-2 py-0.5 bg-saffron text-maroon rounded-full font-bold">Upcoming Monday</span>
          </div>
        </div>
      </div>

      {/* Delivered Orders Revenue Ledger */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-gray-900">Delivered Orders Earnings Ledger</h3>
            <p className="text-xs text-gray-500">Individual calculation of 80% net earnings per delivered order</p>
          </div>
          <span className="text-xs bg-green-100 text-green-800 font-bold px-2.5 py-1 rounded-full">
            {orders.length} Delivered
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/40 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Order No</th>
                <th className="py-3 px-4">Date & Station</th>
                <th className="py-3 px-4">Train Details</th>
                <th className="py-3 px-4 text-right">Food Subtotal</th>
                <th className="py-3 px-4 text-right">Commission (20%)</th>
                <th className="py-3 px-4 text-right">Net Share (80%)</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">Loading earnings ledger...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-500">
                    No delivered orders yet. Once passengers receive their orders at train stations, net earnings will reflect here.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const subtotal = (o.pricing?.foodSubtotalPaise || 0) / 100;
                  const commission = (o.pricing?.platformCommissionPaise || 0) / 100;
                  const net = (o.pricing?.vendorPayablePaise || 0) / 100;
                  return (
                    <tr key={o._id} className="hover:bg-gray-50 transition">
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">#{o.orderNumber}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-gray-800">{new Date(o.createdAt).toLocaleDateString()}</p>
                        <p className="text-[10px] text-gray-500">{o.deliveryStationName || o.deliveryStationCode}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-gray-900">{o.trainNumber} - {o.trainName}</p>
                        <p className="text-[10px] text-gray-500">Coach {o.coach} / Seat {o.seatNumber}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-gray-900">₹{subtotal.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-red-600 font-semibold">-₹{commission.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right text-green-700 font-bold text-sm">₹{net.toFixed(2)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800">
                          {o.orderStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

