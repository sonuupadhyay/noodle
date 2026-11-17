import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  LifeBuoy,
  AlertCircle,
  Plus,
  Phone,
  MessageSquare,
  Clock,
  CheckCircle2,
  FileQuestion,
  X,
  Send,
  ShieldAlert,
  Headphones,
  Train
} from 'lucide-react';

export default function VendorSupport() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  const [formData, setFormData] = useState({
    category: 'ORDER_DISPUTE',
    subject: '',
    description: '',
    orderId: ''
  });

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/support/tickets');
      if (res.success && res.data) {
        setTickets(res.data);
      }
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.description) {
      alert('Please fill in both subject and description.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/vendor/support/tickets', formData);
      if (res.success) {
        setShowModal(false);
        setFormData({
          category: 'ORDER_DISPUTE',
          subject: '',
          description: '',
          orderId: ''
        });
        fetchTickets();
      }
    } catch (err) {
      alert(err.message || 'Failed to submit support ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const openTickets = tickets.filter(t => t.status === 'OPEN').length;
  const inProgressTickets = tickets.filter(t => t.status === 'IN_PROGRESS').length;
  const resolvedTickets = tickets.filter(t => t.status === 'RESOLVED').length;

  const filteredTickets = tickets.filter(t => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'OPEN') return t.status === 'OPEN';
    if (activeTab === 'IN_PROGRESS') return t.status === 'IN_PROGRESS';
    if (activeTab === 'RESOLVED') return t.status === 'RESOLVED';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Kitchen Support & Complaints Desk</h1>
          <p className="text-xs text-gray-500">
            Direct operations escalation for runner pickup issues, train delays, payouts & customer order grievances
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-maroon text-white font-bold rounded-xl text-xs hover:bg-maroon-dark transition shadow-sm"
        >
          <Plus size={16} />
          <span>Raise Ticket / Complaint</span>
        </button>
      </div>

      {/* Emergency Helpline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-cream/80 border border-saffron/40 p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-maroon text-white flex items-center justify-center">
              <Phone size={18} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-xs">Station Runner & Train Departure Helpline</h3>
              <p className="text-[11px] text-gray-600">Urgent delivery runner coordination or train delay escalation</p>
            </div>
          </div>
          <a
            href="tel:+9118002008899"
            className="px-3 py-1.5 bg-maroon text-white text-xs font-bold rounded-lg hover:bg-maroon-dark transition"
          >
            1800-200-8899
          </a>
        </div>

        <div className="bg-green-50 border border-green-200 p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-green-700 text-white flex items-center justify-center">
              <Headphones size={18} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-xs">WhatsApp Kitchen Operations Desk</h3>
              <p className="text-[11px] text-gray-600">Quick chat for menu updates, stock issues & settlement queries</p>
            </div>
          </div>
          <a
            href="https://wa.me/919820099999"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 bg-green-700 text-white text-xs font-bold rounded-lg hover:bg-green-800 transition"
          >
            Chat Support
          </a>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-500 uppercase">Total Tickets</span>
          <p className="text-xl font-bold text-gray-900 mt-1">{tickets.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-[11px] font-semibold text-amber-600 uppercase">Open Enquiries</span>
          <p className="text-xl font-bold text-amber-600 mt-1">{openTickets}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-[11px] font-semibold text-blue-600 uppercase">In Progress</span>
          <p className="text-xl font-bold text-blue-600 mt-1">{inProgressTickets}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <span className="text-[11px] font-semibold text-green-700 uppercase">Resolved</span>
          <p className="text-xl font-bold text-green-700 mt-1">{resolvedTickets}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-3 border-b text-xs font-semibold pb-1">
        {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-2 border-b-2 transition ${
              activeTab === tab
                ? 'border-maroon text-maroon font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white p-8 rounded-xl border text-center text-gray-400 text-sm">
            Loading support inquiries...
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-dashed border-gray-300 text-center">
            <FileQuestion size={36} className="mx-auto text-gray-300 mb-2" />
            <h3 className="font-bold text-gray-800 text-sm">No support tickets found</h3>
            <p className="text-xs text-gray-500 mt-1">
              Have an issue with a delivery runner, settlement payout, or train timing? Click "Raise Ticket" above.
            </p>
          </div>
        ) : (
          filteredTickets.map((t) => (
            <div key={t._id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2 mb-2">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-xs text-maroon bg-cream px-2 py-0.5 rounded border border-saffron/30">
                    {t.ticketNumber}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                    {t.category.replace('_', ' ')}
                  </span>
                  {t.order && (
                    <span className="text-[11px] text-gray-500">
                      Order: #{t.order.orderNumber}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    t.status === 'RESOLVED'
                      ? 'bg-green-100 text-green-800'
                      : t.status === 'IN_PROGRESS'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {t.status}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <h4 className="font-bold text-gray-900 text-sm">{t.subject}</h4>
              <p className="text-xs text-gray-600 mt-1 leading-relaxed">{t.description}</p>

              {t.resolutionNotes && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg text-xs text-green-900">
                  <p className="font-bold flex items-center space-x-1">
                    <CheckCircle2 size={13} className="text-green-700" />
                    <span>Admin Resolution Note:</span>
                  </p>
                  <p className="mt-1">{t.resolutionNotes}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Create Ticket Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
                <LifeBuoy className="text-maroon" size={20} />
                <span>Raise New Grievance / Support Ticket</span>
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Issue Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                >
                  <option value="ORDER_DISPUTE">Order Dispute & Passenger Cancellation</option>
                  <option value="RUNNER_DELAY">Delivery Runner No-Show / Delay</option>
                  <option value="SETTLEMENT_PAYOUT">Bank Settlement & Commission Discrepancy</option>
                  <option value="MENU_APPROVAL">Food Menu Item Approval & Revision</option>
                  <option value="TRAIN_DELAY">Train Schedule Delay / Reschedule</option>
                  <option value="AHIMSA_STANDARDS">Ahimsa Purity & Packing Materials</option>
                  <option value="OTHER">Other Operational Request</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Delivery runner arrived late for train 12952"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  required
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  placeholder="Provide precise details, train number, and operational difficulty experienced..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-maroon focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-maroon text-white font-bold rounded-lg hover:bg-maroon-dark transition flex items-center space-x-1.5"
                >
                  <Send size={14} />
                  <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

