import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  HeadphonesIcon,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertCircle,
  ShoppingBag,
  CreditCard,
  RotateCcw,
  ShieldAlert,
  Search,
  Check
} from 'lucide-react';

export default function SupportTicketsView() {
  const location = useLocation();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [resolutionText, setResolutionText] = useState('');
  const [search, setSearch] = useState('');

  // Sync tab with URL query parameter
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = ['order-complaints', 'payment-complaints', 'refund-requests', 'escalations'];
    if (tab && validTabs.includes(tab)) return tab;
    return 'all';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    setActiveTab(getTabFromUrl());
  }, [location.search]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'all') {
      navigate('/admin/support');
    } else {
      navigate(`/admin/support?tab=${tabKey}`);
    }
  };

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/support/tickets');
      if (res.success) {
        setTickets(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleResolve = async () => {
    if (!resolutionText || !selectedTicket) return;
    try {
      const res = await api.put(`/admin/support/tickets/${selectedTicket._id}/resolve`, {
        resolutionText,
        status: 'RESOLVED'
      });
      if (res.success) {
        alert('Ticket resolved successfully.');
        setSelectedTicket(null);
        setResolutionText('');
        fetchTickets();
      }
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  const isOrderComplaint = (t) => {
    const cat = (t.category || '').toUpperCase();
    const sub = (t.subject || '').toLowerCase();
    return (
      cat.includes('ORDER') ||
      cat.includes('FOOD') ||
      cat.includes('DELIVERY') ||
      cat.includes('COACH') ||
      cat.includes('MISS') ||
      cat.includes('TAMPER') ||
      cat.includes('DELAY') ||
      cat.includes('QUALITY') ||
      cat.includes('AHIMSA') ||
      (!cat && !isPaymentComplaint(t) && !isRefundRequest(t))
    );
  };

  const isPaymentComplaint = (t) => {
    const cat = (t.category || '').toUpperCase();
    const sub = (t.subject || '').toLowerCase();
    return (
      cat.includes('PAYMENT') ||
      cat.includes('BILLING') ||
      cat.includes('SETTLEMENT') ||
      cat.includes('COMMISSION') ||
      sub.includes('payment') ||
      sub.includes('bank')
    );
  };

  const isRefundRequest = (t) => {
    const cat = (t.category || '').toUpperCase();
    const sub = (t.subject || '').toLowerCase();
    return cat.includes('REFUND') || sub.includes('refund') || cat.includes('CANCEL') || sub.includes('cancel');
  };

  // Filter tickets by activeTab
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      !search ||
      t.ticketNumber?.toLowerCase().includes(search.toLowerCase()) ||
      t.subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.raisedBy?.name?.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (activeTab === 'order-complaints') {
      return isOrderComplaint(t);
    }
    if (activeTab === 'payment-complaints') {
      return isPaymentComplaint(t);
    }
    if (activeTab === 'refund-requests') {
      return isRefundRequest(t);
    }
    if (activeTab === 'escalations') {
      return t.priority === 'URGENT' || t.priority === 'HIGH' || t.status === 'ESCALATED';
    }
    return true;
  });

  const tabs = [
    { id: 'all', label: '60. Support Tickets (All)', count: tickets.length, icon: HeadphonesIcon },
    { id: 'order-complaints', label: '61. Order Complaints', count: tickets.filter(isOrderComplaint).length, icon: ShoppingBag },
    { id: 'payment-complaints', label: '62. Payment Complaints', count: tickets.filter(isPaymentComplaint).length, icon: CreditCard },
    { id: 'refund-requests', label: '63. Refund Requests', count: tickets.filter(isRefundRequest).length, icon: RotateCcw },
    { id: 'escalations', label: '64. Escalations', count: tickets.filter(t => t.priority === 'URGENT' || t.priority === 'HIGH' || t.status === 'ESCALATED').length, icon: ShieldAlert }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Customer & Operations Support Helpdesk</h1>
          <p className="text-xs text-gray-500">Track and resolve passenger complaints, delivery delays, missing items & refund requests</p>
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search ticket #, passenger, topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs border rounded-lg w-64 focus:outline-none focus:ring-1 focus:ring-maroon bg-white"
          />
        </div>
      </div>

      {/* Tabs */}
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
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-cream/60 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Ticket Number</th>
                <th className="py-3 px-4">Raised By</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-500">
                    No active support tickets found in this section.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr key={t._id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-gray-900">{t.ticketNumber}</td>
                    <td className="py-3 px-4 font-semibold text-gray-800">{t.raisedBy?.name || 'Passenger'} ({t.role || 'CUSTOMER'})</td>
                    <td className="py-3 px-4 text-gray-700 font-medium">{t.category || 'General'}</td>
                    <td className="py-3 px-4 text-gray-900 max-w-xs truncate">{t.subject}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        t.priority === 'URGENT' || t.priority === 'HIGH'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {t.priority || 'NORMAL'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {t.status || 'OPEN'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedTicket(t)}
                        className="px-3 py-1 bg-maroon text-white rounded text-xs font-semibold hover:bg-maroon-dark"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resolution Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-base text-gray-900">
                Resolve Ticket #{selectedTicket.ticketNumber}
              </h3>
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>
            <div className="text-xs space-y-2">
              <p><strong>Raised By:</strong> {selectedTicket.raisedBy?.name} ({selectedTicket.role})</p>
              <p><strong>Subject:</strong> {selectedTicket.subject}</p>
              <p><strong>Description:</strong> {selectedTicket.description}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Resolution Note to Passenger</label>
              <textarea
                rows={4}
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                placeholder="Detail resolution steps, refund reference or action taken..."
                className="w-full border rounded-lg p-2 text-xs focus:ring-1 focus:ring-maroon"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 border rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleResolve}
                className="px-4 py-2 bg-green-700 text-white rounded-lg text-xs font-bold hover:bg-green-800 flex items-center space-x-1"
              >
                <Check size={14} />
                <span>Mark Resolved</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
