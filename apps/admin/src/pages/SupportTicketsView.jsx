import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { HeadphonesIcon, CheckCircle2, Clock, MessageSquare, AlertCircle } from 'lucide-react';

export default function SupportTicketsView() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [resolutionText, setResolutionText] = useState('');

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Customer & Operations Support Helpdesk</h1>
          <p className="text-xs text-gray-500">Track and resolve complaints, delivery delays, missing items & refund requests</p>
        </div>
      </div>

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
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-500">
                    No active support tickets found. All passenger complaints are resolved!
                  </td>
                </tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t._id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-gray-900">{t.ticketNumber}</td>
                    <td className="py-3 px-4 font-semibold text-gray-800">{t.raisedBy?.name || 'Passenger'} ({t.role})</td>
                    <td className="py-3 px-4 text-gray-700 font-medium">{t.category}</td>
                    <td className="py-3 px-4 text-gray-900 max-w-xs truncate">{t.subject}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-100 text-amber-800">
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedTicket(t)}
                        className="px-3 py-1 bg-maroon text-white rounded text-xs font-semibold hover:bg-maroon-dark"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTicket && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-sm text-maroon">Ticket #{selectedTicket.ticketNumber}</h3>
              <button onClick={() => setSelectedTicket(null)} className="font-bold text-gray-400">✕</button>
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm">{selectedTicket.subject}</p>
              <p className="text-gray-600 mt-2 p-3 bg-gray-50 rounded border">{selectedTicket.description}</p>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Official Resolution Note</label>
              <textarea
                rows={3}
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                placeholder="Enter customer explanation and resolution steps..."
                className="w-full border rounded p-2 text-xs"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2 border-t">
              <button
                onClick={handleResolve}
                className="px-3 py-1.5 bg-green-700 text-white rounded font-bold text-xs"
              >
                Resolve Ticket
              </button>
              <button
                onClick={() => setSelectedTicket(null)}
                className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

