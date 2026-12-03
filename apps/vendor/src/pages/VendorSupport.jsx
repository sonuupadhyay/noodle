import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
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
  AlertOctagon,
  Star,
  MapPin,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function VendorSupport() {
  const location = useLocation();
  const navigate = useNavigate();

  const isComplaintsMode = location.pathname.includes('complaints');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  // Reply state
  const [replyTicketId, setReplyTicketId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [formData, setFormData] = useState({
    category: isComplaintsMode ? 'Food Quality' : 'Payment Issue',
    subject: '',
    description: '',
    orderId: '',
    priority: 'HIGH'
  });

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const typeParam = isComplaintsMode ? 'complaints' : 'support';
      const res = await api.get(`/vendor/support/tickets?type=${typeParam}`);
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
  }, [location.pathname]);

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
          category: isComplaintsMode ? 'Food Quality' : 'Payment Issue',
          subject: '',
          description: '',
          orderId: '',
          priority: 'HIGH'
        });
        fetchTickets();
      }
    } catch (err) {
      alert(err.message || 'Failed to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (ticketId) => {
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await api.post(`/vendor/support/tickets/${ticketId}/reply`, {
        text: replyText
      });
      if (res.success) {
        setReplyText('');
        setReplyTicketId(null);
        fetchTickets();
      }
    } catch (err) {
      alert(err.message || 'Failed to send response');
    } finally {
      setSendingReply(false);
    }
  };

  const openCount = tickets.filter(t => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter(t => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter(t => t.status === 'RESOLVED').length;

  const filteredTickets = tickets.filter(t => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'OPEN') return t.status === 'OPEN';
    if (activeTab === 'IN_PROGRESS') return t.status === 'IN_PROGRESS';
    if (activeTab === 'RESOLVED') return t.status === 'RESOLVED';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Pill Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">
            {isComplaintsMode ? '19. Customer Complaints & Grievance Management' : '21. Kitchen Operations Support Desk'}
          </h1>
          <p className="text-xs text-gray-500">
            {isComplaintsMode
              ? 'Review customer meal complaints, delivery delays, and post official kitchen explanations'
              : 'Direct operations escalation for delivery partner pickup issues, order delays, payouts & platform queries'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            to="/vendor/reviews"
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 transition flex items-center space-x-1"
          >
            <Star size={13} className="text-amber-500 fill-amber-500" />
            <span>18. Reviews</span>
          </Link>
          <Link
            to="/vendor/complaints"
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 ${
              isComplaintsMode
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <AlertOctagon size={13} />
            <span>19. Complaints</span>
          </Link>
          <Link
            to="/vendor/support"
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 ${
              !isComplaintsMode
                ? 'bg-[#C94C5A] text-white shadow-xs'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <LifeBuoy size={13} />
            <span>21. Support</span>
          </Link>

          {!isComplaintsMode && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center space-x-1.5 px-4 py-1.5 bg-maroon text-white font-bold rounded-xl text-xs hover:bg-maroon-dark transition shadow-xs"
            >
              <Plus size={14} />
              <span>Raise Ticket</span>
            </button>
          )}
        </div>
      </div>

      {/* Emergency Helpline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-cream/80 border border-saffron/40 p-4 rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-maroon text-white flex items-center justify-center">
              <Phone size={18} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-xs">Delivery Dispatch & Order Support Helpline</h3>
              <p className="text-[11px] text-gray-600">Urgent delivery partner coordination or order dispatch escalation</p>
            </div>
          </div>
          <a
            href="tel:+9118002008899"
            className="px-3 py-1.5 bg-maroon text-white text-xs font-bold rounded-lg hover:bg-maroon-dark transition"
          >
            1800-200-8899
          </a>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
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
            className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-bold rounded-lg hover:bg-emerald-800 transition"
          >
            Chat Support
          </a>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-[10px] font-bold text-gray-500 uppercase">Total Records</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{tickets.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-xs">
          <span className="text-[10px] font-bold text-amber-700 uppercase">Open</span>
          <p className="text-2xl font-black text-amber-700 mt-1">{openCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-blue-200 bg-blue-50/40 shadow-xs">
          <span className="text-[10px] font-bold text-blue-700 uppercase">In Progress</span>
          <p className="text-2xl font-black text-blue-700 mt-1">{inProgressCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-xs">
          <span className="text-[10px] font-bold text-emerald-700 uppercase">Resolved</span>
          <p className="text-2xl font-black text-emerald-700 mt-1">{resolvedCount}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b text-xs font-semibold pb-1">
        {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-xl transition ${
              activeTab === tab
                ? 'bg-maroon text-white font-bold'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Tickets / Complaints List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white p-12 rounded-2xl border text-center text-gray-400 text-xs">
            <div className="w-7 h-7 border-3 border-maroon border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p>Loading records...</p>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-dashed border-gray-300 text-center">
            <FileQuestion size={36} className="mx-auto text-gray-300 mb-2" />
            <h3 className="font-bold text-gray-800 text-sm">
              {isComplaintsMode ? 'Zero Customer Complaints' : 'No Support Tickets Found'}
            </h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              {isComplaintsMode
                ? 'Your kitchen maintains a spotless Ahimsa Satvik delivery record with zero unresolved customer complaints.'
                : 'Need assistance from the marketplace operations or finance team? Click "Raise Ticket" above.'}
            </p>
          </div>
        ) : (
          filteredTickets.map((t) => (
            <div key={t._id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-xs text-maroon bg-cream px-2 py-0.5 rounded border border-saffron/30">
                    #{t.ticketNumber}
                  </span>
                  <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded uppercase">
                    {t.category}
                  </span>
                  {t.order && (
                    <span className="text-[11px] text-gray-600 font-medium">
                      Order: #{t.order.orderNumber}
                      {t.order.deliveryAddress?.city && ` (${t.order.deliveryAddress.locality || t.order.deliveryAddress.city})`}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    t.status === 'RESOLVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : t.status === 'IN_PROGRESS'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {t.status}
                  </span>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {new Date(t.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 text-sm">{t.subject}</h4>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">{t.description}</p>
              </div>

              {/* Passenger & Raised By info */}
              {t.raisedBy && (
                <div className="text-[11px] text-gray-500 bg-gray-50 p-2.5 rounded-xl border border-gray-100 flex items-center justify-between">
                  <span>Customer: <strong>{t.raisedBy.name || 'Passenger'}</strong></span>
                  <span className="font-mono">{t.raisedBy.phone ? t.raisedBy.phone.slice(0, 2) + '******' + t.raisedBy.phone.slice(-2) : 'Masked'}</span>
                </div>
              )}

              {/* Message Thread History */}
              {t.messages && t.messages.length > 0 && (
                <div className="space-y-2 pt-2 border-t">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Conversation & Responses:</span>
                  {t.messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl text-xs space-y-1 ${
                        m.senderRole === 'VENDOR'
                          ? 'bg-[#FCE8E8] border border-[#F1D9DC] ml-4'
                          : 'bg-gray-50 border border-gray-100 mr-4'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-bold text-gray-500">
                        <span>{m.senderRole === 'VENDOR' ? 'Your Kitchen Response' : 'Platform Support / Customer'}</span>
                        <span className="font-mono">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-gray-800">{m.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Admin Resolution Note */}
              {t.resolution && t.resolution.resolutionText && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
                  <p className="font-bold flex items-center space-x-1">
                    <CheckCircle2 size={13} className="text-emerald-700" />
                    <span>Official Resolution:</span>
                  </p>
                  <p className="mt-1">{t.resolution.resolutionText}</p>
                </div>
              )}

              {/* Reply Button & Toggle Form */}
              <div className="pt-2 border-t flex flex-col space-y-2">
                {replyTicketId === t._id ? (
                  <div className="space-y-2 bg-gray-50 p-3 rounded-xl border">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your official kitchen explanation or operational response..."
                      className="w-full p-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#C94C5A]"
                    />
                    <div className="flex justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => { setReplyTicketId(null); setReplyText(''); }}
                        className="px-3 py-1 text-xs border rounded-lg hover:bg-gray-100 text-gray-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={sendingReply || !replyText.trim()}
                        onClick={() => handleSendReply(t._id)}
                        className="px-4 py-1 bg-maroon text-white font-bold rounded-lg text-xs hover:bg-maroon-dark transition shadow-xs flex items-center space-x-1"
                      >
                        <Send size={12} />
                        <span>{sendingReply ? 'Sending...' : 'Post Reply'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setReplyTicketId(t._id); setReplyText(''); }}
                    className="self-end text-xs font-bold text-[#C94C5A] hover:underline flex items-center space-x-1"
                  >
                    <MessageSquare size={13} />
                    <span>Post Response →</span>
                  </button>
                )}
              </div>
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
                <span>Raise New Grievance / Operations Ticket</span>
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
                  <option value="Payment Issue">Payment & Settlement Issue</option>
                  <option value="Order Issue">Order Dispute / Customer Cancellation</option>
                  <option value="Delivery Delay">Delivery Partner Delay / No-Show</option>
                  <option value="Food Listing Issue">Food Menu Listing & Verification</option>
                  <option value="Customer Complaint">Customer Feedback Review</option>
                  <option value="Settlement Issue">Bank Transfer & Commission Discrepancy</option>
                  <option value="Technical Issue">Technical & App Interface Issue</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Delivery partner delayed for Order #NDL-1024"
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
                  placeholder="Provide precise details, order number, and operational difficulty experienced..."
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
