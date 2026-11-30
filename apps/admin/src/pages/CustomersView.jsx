import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { subscribeToRealtimeUpdates, getSocket } from '../services/socket';
import {
  Users,
  Search,
  Ban,
  CheckCircle2,
  ShieldAlert,
  Train,
  Star,
  AlertOctagon,
  Calendar,
  MapPin,
  Clock,
  ShoppingBag,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowLeft,
  CreditCard,
  UtensilsCrossed,
  Copy,
  Check,
  Package,
  RefreshCw,
  Camera,
  Upload,
  X,
  ThumbsUp,
  Heart,
  Flower2,
  Flag,
  Send,
  Trash2,
  Edit3
} from 'lucide-react';

export default function CustomersView() {
  const location = useLocation();
  const navigate = useNavigate();

  // Read initial tab from URL query param
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'journeys') return 'journeys';
    if (tab === 'reviews') return 'reviews';
    if (tab === 'complaints') return 'complaints';
    return 'directory';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [revealedEmails, setRevealedEmails] = useState({});
  const [revealAllEmails, setRevealAllEmails] = useState(true);

  // Dedicated Customer Detail State
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [customerDetail, setCustomerDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState('bookings');
  const [copiedField, setCopiedField] = useState(null);
  const [photoUploading, setPhotoUploading] = useState(false);

  // Complaint Inspector & Resolution State
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [resolutionText, setResolutionText] = useState('');
  const [resolvingLoading, setResolvingLoading] = useState(false);

  const toggleRevealEmail = (id) => {
    setRevealedEmails(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Admin Reviews State
  const [adminReviews, setAdminReviews] = useState([]);
  const [adminReviewsStats, setAdminReviewsStats] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsFilterStatus, setReviewsFilterStatus] = useState('ALL');
  const [reviewsFilterRating, setReviewsFilterRating] = useState('ALL');
  const [reviewSearchTerm, setReviewSearchTerm] = useState('');
  const [moderatingId, setModeratingId] = useState(null);
  const [activeAdminReplyId, setActiveAdminReplyId] = useState(null);
  const [adminReplyTextMap, setAdminReplyTextMap] = useState({});
  const [adminReplyingId, setAdminReplyingId] = useState(null);
  const [adminDeletingReplyId, setAdminDeletingReplyId] = useState(null);
  const [adminReactingId, setAdminReactingId] = useState(null);

  const fetchAdminReviews = async () => {
    setReviewsLoading(true);
    try {
      const res = await api.get(
        `/admin/reviews?status=${reviewsFilterStatus}&rating=${reviewsFilterRating}&search=${encodeURIComponent(reviewSearchTerm)}`
      );
      if (res && res.success && res.data) {
        setAdminReviews(res.data.reviews || []);
        if (res.data.stats) {
          setAdminReviewsStats(res.data.stats);
        }
      }
    } catch (err) {
      console.warn('Failed to load admin reviews:', err);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleModerateReview = async (reviewId, newStatus) => {
    let reason = '';
    if (newStatus === 'HIDDEN') {
      const input = prompt('Enter moderation reason for hiding this review (e.g., Inappropriate language, policy violation):');
      if (input === null) return;
      reason = input.trim();
    }

    try {
      setModeratingId(reviewId);
      const res = await api.put(`/admin/reviews/${reviewId}/moderate`, {
        status: newStatus,
        moderationReason: reason
      });
      if (res && res.success) {
        setAdminReviews(prev =>
          prev.map(r =>
            r._id === reviewId
              ? { ...r, status: newStatus, moderationReason: reason }
              : r
          )
        );
        fetchAdminReviews();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to moderate review');
    } finally {
      setModeratingId(null);
    }
  };

  const handleAdminReply = async (reviewId) => {
    const replyText = adminReplyTextMap[reviewId];
    if (!replyText || !replyText.trim()) return;

    try {
      setAdminReplyingId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/admin-reply`, { reply: replyText.trim() });
      if (res && res.success) {
        setAdminReviews(prev =>
          prev.map(r =>
            r._id === reviewId
              ? {
                  ...r,
                  adminReply: replyText.trim(),
                  adminRepliedAt: new Date(),
                  adminRepliedBy: { name: 'Pavitra Jain Meals Support' }
                }
              : r
          )
        );
        setActiveAdminReplyId(null);
        setAdminReplyTextMap(prev => ({ ...prev, [reviewId]: '' }));
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to submit official response');
    } finally {
      setAdminReplyingId(null);
    }
  };

  const handleDeleteAdminReply = async (reviewId) => {
    if (!window.confirm('Delete official admin response?')) return;
    try {
      setAdminDeletingReplyId(reviewId);
      const res = await api.delete(`/reviews/${reviewId}/admin-reply`);
      if (res && res.success) {
        setAdminReviews(prev =>
          prev.map(r =>
            r._id === reviewId ? { ...r, adminReply: null, adminRepliedAt: null, adminRepliedBy: null } : r
          )
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete official response');
    } finally {
      setAdminDeletingReplyId(null);
    }
  };

  const handleAdminReaction = async (reviewId, type) => {
    try {
      setAdminReactingId(reviewId);
      const res = await api.post(`/reviews/${reviewId}/react`, { type });
      if (res && res.success && res.data) {
        setAdminReviews(prev =>
          prev.map(r =>
            String(r._id) === String(reviewId)
              ? {
                  ...r,
                  reactionSummary: res.data.reactionSummary,
                  userReaction: res.data.activeType
                }
              : r
          )
        );
      }
    } catch (err) {
      console.warn('Admin reaction error:', err);
    } finally {
      setAdminReactingId(null);
    }
  };

  // Real-time synchronization for Admin Reviews
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleReviewCreated = () => {
      fetchAdminReviews();
    };

    const handleReviewUpdated = (data) => {
      if (!data?._id) return;
      setAdminReviews(prev =>
        prev.map(r => (String(r._id) === String(data._id) ? { ...r, ...data } : r))
      );
    };

    const handleReactionUpdated = (data) => {
      if (!data?.reviewId) return;
      setAdminReviews(prev =>
        prev.map(r =>
          String(r._id) === String(data.reviewId)
            ? { ...r, reactionSummary: data.reactionSummary }
            : r
        )
      );
    };

    socket.on('review_created', handleReviewCreated);
    socket.on('review_updated', handleReviewUpdated);
    socket.on('review_reaction_updated', handleReactionUpdated);

    return () => {
      socket.off('review_created', handleReviewCreated);
      socket.off('review_updated', handleReviewUpdated);
      socket.off('review_reaction_updated', handleReactionUpdated);
    };
  }, []);

  // Sync tab when URL query changes
  useEffect(() => {
    setActiveTab(getTabFromUrl());
    const params = new URLSearchParams(location.search);
    const customerId = params.get('customerId');
    if (customerId && customerId !== selectedCustomerId) {
      fetchCustomerDetail(customerId);
    } else if (!customerId && selectedCustomerId) {
      setSelectedCustomerId(null);
      setCustomerDetail(null);
    }
  }, [location.search]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const [custRes, ordersRes, ticketsRes] = await Promise.all([
        api.get(`/admin/customers?search=${search}`),
        api.get('/admin/orders').catch(() => ({ data: [] })),
        api.get('/admin/support/tickets').catch(() => ({ data: [] }))
      ]);

      if (custRes.success) setCustomers(custRes.data || []);
      if (ordersRes.success) setOrders(ordersRes.data || []);
      if (ticketsRes.success) setSupportTickets(ticketsRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchAdminReviews();
    const unsubscribe = subscribeToRealtimeUpdates(() => {
      fetchCustomers();
      fetchAdminReviews();
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'reviews') {
      fetchAdminReviews();
    }
  }, [activeTab, reviewsFilterStatus, reviewsFilterRating, reviewSearchTerm]);

  const handleResolveComplaint = async () => {
    if (!selectedComplaint || !resolutionText.trim()) return;
    setResolvingLoading(true);
    try {
      const res = await api.put(`/admin/support/tickets/${selectedComplaint._id}/resolve`, {
        resolutionText: resolutionText.trim(),
        status: 'RESOLVED'
      });
      if (res.success) {
        alert('Complaint marked as resolved successfully.');
        setSelectedComplaint(null);
        setResolutionText('');
        fetchCustomers();
      }
    } catch (err) {
      alert(err.message || 'Failed to resolve ticket');
    } finally {
      setResolvingLoading(false);
    }
  };

  const fetchCustomerDetail = async (customerId) => {
    setSelectedCustomerId(customerId);
    setDetailLoading(true);
    try {
      const res = await api.get(`/admin/customers/${customerId}`);
      if (res.success && res.data) {
        setCustomerDetail(res.data);
      }
    } catch (err) {
      console.error('Failed to load passenger dossier', err);
      alert(err.message || 'Error loading passenger detail');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSelectCustomer = (customerId) => {
    navigate(`/admin/customers?customerId=${customerId}`);
    fetchCustomerDetail(customerId);
  };

  const handleBackToDirectory = () => {
    setSelectedCustomerId(null);
    setCustomerDetail(null);
    navigate('/admin/customers');
  };

  const handleToggleBlock = async (customerId) => {
    try {
      const res = await api.put(`/admin/customers/${customerId}/toggle-block`);
      if (res.success) {
        alert(res.message);
        fetchCustomers();
        if (selectedCustomerId === customerId) {
          fetchCustomerDetail(customerId);
        }
      }
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  const copyToClipboard = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleUploadProfilePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !customerDetail?.customer?._id) return;

    setPhotoUploading(true);
    try {
      let uploadedUrl = '';
      try {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('folder', 'pavitra-jain-meals/customers/profiles');
        const uploadRes = await api.post('/upload/image', formData);
        if (uploadRes.success && uploadRes.data?.url) {
          uploadedUrl = uploadRes.data.url;
        }
      } catch (uploadErr) {
        console.warn('Direct upload failed, falling back to base64 reader', uploadErr);
      }

      // If Cloudinary isn't configured in development or failed, read file as base64 data URL
      if (!uploadedUrl) {
        uploadedUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      const updateRes = await api.put(`/admin/customers/${customerDetail.customer._id}/profile-photo`, {
        profilePhoto: uploadedUrl
      });

      if (updateRes.success) {
        setCustomerDetail(prev => ({
          ...prev,
          customer: {
            ...prev.customer,
            profilePhoto: uploadedUrl
          }
        }));
        setCustomers(prev => prev.map(c => c._id === customerDetail.customer._id ? { ...c, profilePhoto: uploadedUrl } : c));
      }
    } catch (err) {
      console.error('Failed to update passenger photo', err);
      alert(err.message || 'Error uploading profile photo');
    } finally {
      setPhotoUploading(false);
    }
  };

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSelectedCustomerId(null);
    setCustomerDetail(null);
    navigate(`/admin/customers${tabId === 'directory' ? '' : `?tab=${tabId}`}`);
  };

  const filteredCustomers = customers.filter(c =>
    !search ||
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-gray-900">Customer & Passenger Management</h1>
          <p className="text-xs text-gray-500">Manage registered passengers, train journey histories, verified meal reviews, and customer complaints</p>
        </div>
      </div>

      {/* Module Sub-Tabs (5, 6, 7, 8) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2">
        <button
          onClick={() => switchTab('directory')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'directory' && !selectedCustomerId
              ? 'bg-[#0284C7] text-white shadow-xs'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Users size={14} />
          <span>5. Customers Directory ({customers.length})</span>
        </button>

        <button
          onClick={() => switchTab('journeys')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'journeys'
              ? 'bg-[#0284C7] text-white shadow-xs'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Train size={14} />
          <span>6. Customer Journey History ({orders.length})</span>
        </button>

        <button
          onClick={() => switchTab('reviews')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'reviews'
              ? 'bg-[#0284C7] text-white shadow-xs'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Star size={14} />
          <span>7. Customer Reviews & Ratings ({adminReviews.length})</span>
        </button>

        <button
          onClick={() => switchTab('complaints')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'complaints'
              ? 'bg-[#0284C7] text-white shadow-xs'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <AlertOctagon size={14} />
          <span>8. Customer Complaints ({supportTickets.length})</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* PASSENGER DETAIL PAGE (WHEN A USER IS CLICKED) */}
      {/* ============================================================== */}
      {selectedCustomerId && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Back button & Title */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleBackToDirectory}
              className="inline-flex items-center space-x-2 px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-[#0284C7] font-bold text-xs rounded-xl shadow-xs transition"
            >
              <ArrowLeft size={14} />
              <span>Back to Passenger Directory</span>
            </button>
            <span className="text-[11px] font-mono text-gray-400">
              Passenger ID: {selectedCustomerId}
            </span>
          </div>

          {detailLoading || !customerDetail ? (
            <div className="bg-white p-16 rounded-2xl border border-gray-200 text-center">
              <div className="w-8 h-8 border-3 border-[#0284C7] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-gray-500 font-semibold">Loading Passenger Bookings & Profile...</p>
            </div>
          ) : (
            <>
              {/* Passenger Hero Profile Card */}
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                  <div className="flex items-center space-x-4">
                    {/* Passenger Profile Photo */}
                    <div className="relative group shrink-0 w-16 h-16">
                      {customerDetail.customer?.profilePhoto ? (
                        <img
                          src={customerDetail.customer.profilePhoto}
                          alt={customerDetail.customer.name || 'Passenger Photo'}
                          className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md ring-2 ring-sky-200"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const fb = document.getElementById(`avatar-fallback-${customerDetail.customer?._id}`);
                            if (fb) fb.style.display = 'flex';
                          }}
                        />
                      ) : null}

                      <div
                        id={`avatar-fallback-${customerDetail.customer?._id}`}
                        style={{ display: customerDetail.customer?.profilePhoto ? 'none' : 'flex' }}
                        className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0C4A6E] to-[#0284C7] text-white items-center justify-center font-black text-xl shadow-md uppercase"
                      >
                        {customerDetail.customer?.name ? customerDetail.customer.name.slice(0, 2) : 'PJ'}
                      </div>

                      {/* Photo Upload/Change Action Overlay */}
                      <label
                        className={`absolute inset-0 rounded-2xl bg-black/50 text-white flex flex-col items-center justify-center cursor-pointer transition opacity-0 group-hover:opacity-100 ${
                          photoUploading ? 'opacity-100' : ''
                        }`}
                        title="Upload/Change Profile Photo"
                      >
                        {photoUploading ? (
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Camera size={16} />
                            <span className="text-[9px] font-bold mt-0.5">Change</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={photoUploading}
                          onChange={handleUploadProfilePhoto}
                        />
                      </label>
                    </div>

                    <div>
                      <div className="flex items-center space-x-3">
                        <h2 className="text-xl font-bold font-display text-gray-900">
                          {customerDetail.customer?.name || 'Railway Passenger'}
                        </h2>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          customerDetail.customer?.isBlocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {customerDetail.customer?.isBlocked ? 'Blocked Account' : 'Active Passenger'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Registered Member • 100% Satvik Ahimsa Train Journey Meal Subscriber
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleToggleBlock(customerDetail.customer?._id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs ${
                        customerDetail.customer?.isBlocked
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                      }`}
                    >
                      {customerDetail.customer?.isBlocked ? 'Unblock Passenger' : 'Block Access'}
                    </button>
                    <button
                      onClick={() => fetchCustomerDetail(selectedCustomerId)}
                      className="p-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 transition"
                      title="Refresh"
                    >
                      <RefreshCw size={14} className={detailLoading ? 'animate-spin' : ''} />
                    </button>
                  </div>
                </div>

                {/* Profile Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Mobile Phone</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="font-mono font-bold text-gray-900">{customerDetail.customer?.phone}</span>
                      <button
                        onClick={() => copyToClipboard(customerDetail.customer?.phone, 'phone')}
                        className="text-gray-400 hover:text-[#0284C7]"
                        title="Copy Phone"
                      >
                        {copiedField === 'phone' ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Passenger Email</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className="font-mono font-semibold text-gray-900 truncate pr-2">
                        {customerDetail.customer?.email}
                      </span>
                      <button
                        onClick={() => copyToClipboard(customerDetail.customer?.email, 'email')}
                        className="text-gray-400 hover:text-[#0284C7] shrink-0"
                        title="Copy Email"
                      >
                        {copiedField === 'email' ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Registration Date</span>
                    <p className="font-medium text-gray-800 mt-1">
                      {new Date(customerDetail.customer?.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Satvik Dietary Compliance</span>
                    <span className="inline-flex items-center space-x-1 text-emerald-700 font-bold mt-1">
                      <ShieldCheck size={13} />
                      <span>100% Ahimsa Certified</span>
                    </span>
                  </div>
                </div>

                {/* Lifetime Metrics Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 text-xs">
                  <div className="p-3.5 bg-sky-50/50 rounded-xl border border-sky-100">
                    <span className="text-[10px] font-bold text-sky-800 uppercase">Total Train Bookings</span>
                    <p className="text-xl font-black text-[#0284C7] mt-0.5">
                      {customerDetail.metrics?.totalOrders || 0}
                    </p>
                    <span className="text-[10px] text-gray-500">On-train food orders</span>
                  </div>

                  <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase">Total Food Value Paid</span>
                    <p className="text-xl font-black text-emerald-700 mt-0.5">
                      ₹{((customerDetail.metrics?.totalSpendPaise || 0) / 100).toFixed(2)}
                    </p>
                    <span className="text-[10px] text-gray-500">Gross order expenditure</span>
                  </div>

                  <div className="p-3.5 bg-cream/60 rounded-xl border border-saffron/30">
                    <span className="text-[10px] font-bold text-maroon uppercase">Completed Deliveries</span>
                    <p className="text-xl font-black text-maroon mt-0.5">
                      {customerDetail.metrics?.completedCount || 0}
                    </p>
                    <span className="text-[10px] text-gray-500">Delivered directly to berth</span>
                  </div>

                  <div className="p-3.5 bg-purple-50/50 rounded-xl border border-purple-100">
                    <span className="text-[10px] font-bold text-purple-800 uppercase">Railway Journeys</span>
                    <p className="text-xl font-black text-purple-700 mt-0.5">
                      {customerDetail.journeys?.length || 0}
                    </p>
                    <span className="text-[10px] text-gray-500">Linked PNR journeys</span>
                  </div>
                </div>
              </div>

              {/* Sub-Tabs for Bookings, Journeys, Complaints */}
              <div className="flex border-b border-gray-200 text-xs font-semibold space-x-6">
                <button
                  onClick={() => setDetailTab('bookings')}
                  className={`pb-3 border-b-2 transition flex items-center space-x-2 ${
                    detailTab === 'bookings'
                      ? 'border-[#0284C7] text-[#0284C7] font-bold'
                      : 'border-transparent text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <ShoppingBag size={14} />
                  <span>Train Food Bookings ({customerDetail.orders?.length || 0})</span>
                </button>

                <button
                  onClick={() => setDetailTab('journeys')}
                  className={`pb-3 border-b-2 transition flex items-center space-x-2 ${
                    detailTab === 'journeys'
                      ? 'border-[#0284C7] text-[#0284C7] font-bold'
                      : 'border-transparent text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Train size={14} />
                  <span>Train Journey History ({customerDetail.journeys?.length || 0})</span>
                </button>

                <button
                  onClick={() => setDetailTab('complaints')}
                  className={`pb-3 border-b-2 transition flex items-center space-x-2 ${
                    detailTab === 'complaints'
                      ? 'border-[#0284C7] text-[#0284C7] font-bold'
                      : 'border-transparent text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <AlertOctagon size={14} />
                  <span>Grievances & Tickets ({customerDetail.tickets?.length || 0})</span>
                </button>
              </div>

              {/* DETAIL TAB 1: BOOKINGS & ORDERS */}
              {detailTab === 'bookings' && (
                <div className="space-y-4">
                  {(!customerDetail.orders || customerDetail.orders.length === 0) ? (
                    <div className="bg-white p-12 text-center rounded-2xl border border-dashed text-xs text-gray-400">
                      <ShoppingBag size={32} className="mx-auto text-gray-300 mb-2" />
                      <p className="font-semibold text-gray-700">No Food Bookings Placed Yet</p>
                      <p className="text-gray-400 mt-1">This passenger has not submitted train food orders yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {customerDetail.orders.map((ord) => (
                        <div key={ord._id} className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                          {/* Booking Card Header */}
                          <div className="p-4 bg-gray-50/70 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center space-x-3">
                              <span className="font-mono font-bold text-gray-900 text-sm">
                                #{ord.orderNumber}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                ord.orderStatus === 'DELIVERED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ord.orderStatus === 'CANCELLED'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                                {ord.orderStatus}
                              </span>
                              <span className="text-gray-400 font-mono text-[11px]">
                                {new Date(ord.createdAt).toLocaleString('en-IN')}
                              </span>
                            </div>

                            <div className="flex items-center space-x-2">
                              {(ord.deliveryOTP || ord.deliveryOtpCode) && (
                                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg font-mono font-bold text-xs">
                                  Berth Delivery OTP: {typeof ord.deliveryOTP === 'object' ? (ord.deliveryOTP.devDisplayOtp || ord.deliveryOTP.code || 'Verified') : (ord.deliveryOTP || ord.deliveryOtpCode)}
                                </span>
                              )}
                              <span className="font-bold text-gray-900 text-sm">
                                ₹{((ord.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}
                              </span>
                            </div>
                          </div>

                          {/* Booking Details Content */}
                          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            {/* Train & Seat Info */}
                            <div className="p-3 bg-gray-50 rounded-xl space-y-1.5 border border-gray-100">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">Train & Seat Delivery</span>
                              <p className="font-bold text-gray-900 text-sm">
                                {ord.trainNumber} • {ord.trainName}
                              </p>
                              <div className="flex items-center space-x-2 text-gray-600 font-medium">
                                <MapPin size={13} className="text-[#0284C7]" />
                                <span>Station: {ord.deliveryStationName} ({ord.deliveryStationCode})</span>
                              </div>
                              <div className="flex items-center space-x-2 text-gray-800 font-bold">
                                <span>Coach {ord.coach || 'N/A'}, Berth {ord.seat || ord.berth || 'N/A'}</span>
                              </div>
                            </div>

                            {/* Kitchen & Pure Jain Assurance */}
                            <div className="p-3 bg-gray-50 rounded-xl space-y-1.5 border border-gray-100">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">Kitchen Partner</span>
                              <p className="font-bold text-gray-900">
                                {ord.vendor?.kitchenName || 'Verified Satvik Kitchen'}
                              </p>
                              <p className="text-[11px] text-gray-500">
                                {ord.vendor?.address?.city || 'Station Hub'} • {ord.vendor?.phone || 'Partner Kitchen'}
                              </p>
                              <span className="inline-flex items-center space-x-1 text-green-700 text-[10px] font-bold">
                                <ShieldCheck size={12} />
                                <span>Zero Root Vegetables • Tamper Sealed</span>
                              </span>
                            </div>

                            {/* Ordered Dishes Summary */}
                            <div className="p-3 bg-gray-50 rounded-xl space-y-1.5 border border-gray-100">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">Dishes Ordered</span>
                              <div className="space-y-1">
                                {ord.items?.map((it, i) => (
                                  <div key={i} className="flex justify-between text-gray-700 font-medium">
                                    <span className="truncate pr-2">{it.quantity}x {it.name}</span>
                                    <span className="font-mono text-gray-900 font-bold shrink-0">
                                      ₹{((it.subtotalPaise || it.pricePaise || 0) / 100).toFixed(2)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* DETAIL TAB 2: JOURNEY HISTORY */}
              {detailTab === 'journeys' && (
                <div className="space-y-4">
                  {(!customerDetail.journeys || customerDetail.journeys.length === 0) ? (
                    <div className="bg-white p-12 text-center rounded-2xl border border-dashed text-xs text-gray-400">
                      <Train size={32} className="mx-auto text-gray-300 mb-2" />
                      <p className="font-semibold text-gray-700">No Railway Journeys Logged</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {customerDetail.journeys.map((j) => (
                        <div key={j._id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3 text-xs">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-base text-gray-900">
                                {j.trainNumber} - {j.trainName}
                              </span>
                              <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                                PNR: {j.pnr || 'Not Provided'}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-[#0284C7]">
                              {j.verificationStatus || 'VERIFIED'}
                            </span>
                          </div>

                          <div className="p-3 bg-cream/40 rounded-xl space-y-1">
                            <div className="flex justify-between font-bold text-gray-800">
                              <span>From: {j.boardingStation}</span>
                              <span>To: {j.destinationStation}</span>
                            </div>
                            <p className="text-gray-500 text-[11px]">
                              Travel Date: {new Date(j.journeyDate).toLocaleDateString('en-IN')}
                            </p>
                            <p className="text-gray-800 font-medium">
                              Seat: Coach {j.coach}, Berth {j.seat} ({j.passengerCount || 1} Passengers)
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* DETAIL TAB 3: GRIEVANCES & TICKETS */}
              {detailTab === 'complaints' && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                  {(!customerDetail.tickets || customerDetail.tickets.length === 0) ? (
                    <div className="p-12 text-center text-xs text-gray-400">
                      <CheckCircle2 size={32} className="mx-auto text-green-500 mb-2" />
                      <p className="font-semibold text-gray-700">Zero Grievances</p>
                      <p className="text-gray-400 mt-1">This passenger has not submitted any support tickets.</p>
                    </div>
                  ) : (
                    <div className="p-4 space-y-3">
                      {customerDetail.tickets.map((t) => (
                        <div key={t._id} className="p-4 border rounded-xl space-y-2 text-xs bg-gray-50/50">
                          <div className="flex justify-between items-center">
                            <span className="font-mono font-bold text-gray-900">#{t.ticketNumber || t._id}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800">
                              {t.status}
                            </span>
                          </div>
                          <p className="font-bold text-gray-800">{t.subject}</p>
                          <p className="text-gray-600">{t.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: 5. CUSTOMERS DIRECTORY (DEFAULT DIRECTORY LIST) */}
      {/* ============================================================== */}
      {activeTab === 'directory' && !selectedCustomerId && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <form onSubmit={(e) => { e.preventDefault(); fetchCustomers(); }} className="relative max-w-sm w-full">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search passenger name, phone or email..."
                className="w-full pl-9 pr-4 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#0284C7]"
              />
            </form>
            <div className="text-xs text-gray-500 font-medium">
              Click on any passenger row to view full journey bookings dossier
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Passenger Name</th>
                    <th className="py-3 px-4">Masked Mobile</th>
                    <th className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <span>Passenger Email</span>
                        <button
                          type="button"
                          onClick={() => setRevealAllEmails(prev => !prev)}
                          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 hover:bg-sky-200 text-[#0284C7] border border-sky-300 transition"
                          title={revealAllEmails ? "Click to mask all emails" : "Click to reveal all emails"}
                        >
                          {revealAllEmails ? <EyeOff size={11} /> : <Eye size={11} />}
                          <span>{revealAllEmails ? 'Mask' : 'Reveal'}</span>
                        </button>
                      </div>
                    </th>
                    <th className="py-3 px-4">Registration Date</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-center">Safety Action</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-gray-500">
                        <Users size={36} className="mx-auto text-gray-300 mb-2" />
                        <p className="font-semibold text-gray-700 text-sm">No Registered Passengers Found</p>
                        <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                          Newly registered railway passengers will appear here with encrypted PII masks.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => (
                      <tr
                        key={c._id}
                        onClick={() => handleSelectCustomer(c._id)}
                        className="hover:bg-sky-50/60 transition cursor-pointer group"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-3">
                            {c.profilePhoto ? (
                              <img
                                src={c.profilePhoto}
                                alt={c.name}
                                className="w-9 h-9 rounded-xl object-cover border border-sky-200 shadow-xs shrink-0"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const fallback = document.getElementById(`row-avatar-${c._id}`);
                                  if (fallback) fallback.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div
                              id={`row-avatar-${c._id}`}
                              style={{ display: c.profilePhoto ? 'none' : 'flex' }}
                              className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0C4A6E] to-[#0284C7] text-white font-bold text-xs items-center justify-center shadow-xs shrink-0 uppercase"
                            >
                              {c.name ? c.name.slice(0, 2) : 'PJ'}
                            </div>
                            <div>
                              <span className="font-bold text-gray-900 group-hover:text-[#0284C7] transition block">
                                {c.name || 'Railway Passenger'}
                              </span>
                              <span className="text-[10px] text-gray-400 font-mono">ID: {c._id.slice(-6)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-gray-700">{c.phone}</td>
                        <td className="py-3 px-4 font-mono" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold text-gray-800 select-all">
                              {(revealAllEmails || revealedEmails[c._id]) ? (c.email || c.maskedEmail) : (c.maskedEmail || c.email)}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleRevealEmail(c._id)}
                              className="text-gray-400 hover:text-[#0284C7] p-1 rounded hover:bg-sky-50 transition"
                              title={(revealAllEmails || revealedEmails[c._id]) ? "Mask email" : "Reveal full email"}
                            >
                              {(revealAllEmails || revealedEmails[c._id]) ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </td>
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
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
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
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCustomer(c._id);
                            }}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold rounded-lg text-xs shadow-xs transition"
                          >
                            <span>Bookings</span>
                            <ExternalLink size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: 6. CUSTOMER JOURNEY HISTORY */}
      {/* ============================================================== */}
      {activeTab === 'journeys' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Passenger Journey Records (IRCTC & RailKit Linked)</h3>
              <p className="text-xs text-gray-500">Train schedules, coach, berth, PNR verification, and meal delivery checkpoints</p>
            </div>
            <span className="text-xs font-mono font-bold bg-sky-50 text-[#0284C7] px-3 py-1 rounded-full border border-sky-200">
              {orders.length} Verified Journeys
            </span>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Order ID & Date</th>
                    <th className="py-3 px-4">Passenger</th>
                    <th className="py-3 px-4">Train & Route</th>
                    <th className="py-3 px-4">Berth / Coach</th>
                    <th className="py-3 px-4">Delivery Station</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-12 text-center text-gray-500">
                        <Train size={36} className="mx-auto text-gray-300 mb-2" />
                        <p className="font-semibold text-gray-700 text-sm">No Journey Records Found</p>
                        <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                          Passenger journey history automatically logs when passengers order pure Jain food for their train journeys.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o._id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-mono font-bold text-gray-900">
                          #{o.orderNumber || o._id.slice(-6)}
                          <span className="block text-[10px] text-gray-400 font-normal">
                            {new Date(o.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-gray-900">{o.customer?.name || 'Passenger'}</p>
                          <p className="text-[10px] text-gray-500 font-mono">{o.customer?.phone || 'Masked'}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-[#0284C7]">{o.trainNumber}</span>
                          <span className="ml-1 text-gray-700">{o.trainName || ''}</span>
                          {o.pnr && (
                            <span className="block text-[10px] text-gray-400 font-mono">PNR: {o.pnr}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {o.coach ? `Coach ${o.coach}, Berth ${o.berth}` : 'Seat Assigned'}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-gray-800">{o.deliveryStation || o.stationCode}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : o.status === 'CANCELLED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: 7. CUSTOMER REVIEWS & RATINGS */}
      {/* ============================================================== */}
      {activeTab === 'reviews' && (
        <div className="space-y-5">
          {/* Dashboard Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Platform Average Rating */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Platform Average Rating
                </span>
                <div className="flex items-baseline space-x-2 mt-1">
                  <span className="text-3xl font-black text-gray-900">
                    {adminReviewsStats?.averageRating ||
                      (adminReviews.length > 0
                        ? (adminReviews.reduce((sum, r) => sum + (r.foodRating || 5), 0) / adminReviews.length).toFixed(1)
                        : '5.0')}
                  </span>
                  <span className="text-xs text-gray-400 font-semibold">/ 5.0</span>
                </div>
                <div className="flex items-center space-x-1 text-amber-400 mt-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={14}
                      className={
                        s <= Math.round(Number(adminReviewsStats?.averageRating || 5))
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-200'
                      }
                    />
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-gray-500 font-semibold pt-3 border-t border-gray-100 mt-3">
                Total {adminReviewsStats?.totalReviews || adminReviews.length} passenger reviews
              </p>
            </div>

            {/* 2. Star Distribution breakdown */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                Star Rating Breakdown
              </span>
              {[5, 4, 3, 2, 1].map((star) => {
                const count =
                  adminReviewsStats?.starDistribution?.[star] ||
                  adminReviews.filter((r) => (r.foodRating || 5) === star).length;
                const total = adminReviewsStats?.totalReviews || adminReviews.length || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={star} className="flex items-center text-[11px] space-x-2">
                    <span className="w-6 font-bold text-gray-600 text-right">{star}★</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden border border-gray-200/50">
                      <div className="h-full bg-amber-400 rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-12 text-[10px] font-mono text-gray-400 text-right">{pct}% ({count})</span>
                  </div>
                );
              })}
            </div>

            {/* 3. Reported & Moderation Queue */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Moderation Queue
                  </span>
                  <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                    <Flag size={14} />
                  </span>
                </div>
                <div className="text-3xl font-black text-rose-600 mt-2">
                  {adminReviewsStats?.reportedCount ??
                    adminReviews.filter((r) => r.isReported || r.status === 'REPORTED').length}
                </div>
                <p className="text-xs font-bold text-gray-800 mt-1">Reported Customer Reviews</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Flagged by kitchens for administrative review
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100 mt-2 text-[11px] flex justify-between">
                <span className="text-gray-500 font-medium">Pending Moderation:</span>
                <span className="font-bold text-rose-700">
                  {adminReviewsStats?.pendingModeration ??
                    adminReviews.filter((r) => r.status === 'REPORTED' || r.isReported).length}
                </span>
              </div>
            </div>

            {/* 4. Kitchen Engagement */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Kitchen Responses
                  </span>
                  <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                    <MessageSquare size={14} />
                  </span>
                </div>
                <div className="text-3xl font-black text-[#0284C7] mt-2">
                  {adminReviewsStats?.withVendorReplies ??
                    adminReviews.filter((r) => r.vendorReply).length}
                </div>
                <p className="text-xs font-bold text-gray-800 mt-1">Official Kitchen Replies</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Direct vendor engagement with train passengers
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100 mt-2 text-[11px] flex justify-between">
                <span className="text-gray-500 font-medium">Admin Support Replies:</span>
                <span className="font-bold text-blue-700">
                  {adminReviews.filter((r) => r.adminReply).length}
                </span>
              </div>
            </div>
          </div>

          {/* Search, Status & Rating Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search reviews by passenger name, phone, dish, kitchen or text..."
                value={reviewSearchTerm}
                onChange={(e) => setReviewSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#0284C7] text-gray-800"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Status Filter */}
              <div className="flex items-center space-x-1.5">
                <span className="text-xs font-semibold text-gray-400">Status:</span>
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'APPROVED', label: 'Approved' },
                  { id: 'REPORTED', label: 'Reported' },
                  { id: 'HIDDEN', label: 'Hidden' }
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setReviewsFilterStatus(st.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      reviewsFilterStatus === st.id
                        ? 'bg-[#0284C7] text-white shadow-xs'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Star Rating Filter */}
              <div className="flex items-center space-x-1.5">
                <span className="text-xs font-semibold text-gray-400">Rating:</span>
                {['ALL', '5', '4', '3', '2', '1'].map((star) => (
                  <button
                    key={star}
                    onClick={() => setReviewsFilterRating(star)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                      reviewsFilterRating === star
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
                    }`}
                  >
                    {star === 'ALL' ? 'All' : `${star}★`}
                  </button>
                ))}
              </div>

              <button
                onClick={fetchAdminReviews}
                className="p-1.5 border border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-600 transition"
                title="Refresh reviews"
              >
                <RefreshCw size={14} className={reviewsLoading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Reviews Grid */}
          {reviewsLoading ? (
            <div className="bg-white p-12 rounded-xl border border-gray-200 text-center">
              <RefreshCw size={24} className="animate-spin text-[#0284C7] mx-auto mb-2" />
              <p className="text-xs font-semibold text-gray-500">Loading customer reviews and ratings...</p>
            </div>
          ) : adminReviews.length === 0 ? (
            <div className="bg-white p-12 rounded-xl border border-dashed border-gray-300 text-center space-y-2">
              <MessageSquare size={36} className="text-gray-300 mx-auto" />
              <h4 className="font-bold text-gray-800 text-sm">No Customer Reviews Found</h4>
              <p className="text-xs text-gray-500">
                Customer reviews and ratings submitted from the mobile or web portal will appear here with full moderation and response controls.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {adminReviews.map((rev) => (
                <div
                  key={rev._id}
                  className={`bg-white p-5 rounded-2xl border shadow-xs space-y-3.5 transition flex flex-col justify-between ${
                    rev.status === 'HIDDEN'
                      ? 'border-red-200 bg-red-50/15'
                      : rev.isReported || rev.status === 'REPORTED'
                      ? 'border-rose-300 bg-rose-50/20'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Passenger & Rating Header */}
                    <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                      <div>
                        <div className="flex items-center space-x-2 flex-wrap gap-1">
                          <h4 className="font-bold text-xs text-gray-900">
                            {rev.customer?.name || 'Train Passenger'}
                          </h4>
                          {rev.isVerified ? (
                            <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                              <ShieldCheck size={11} className="text-emerald-700" />
                              <span>Verified Purchase</span>
                            </span>
                          ) : (
                            <span className="text-[9px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                              Customer Review
                            </span>
                          )}

                          {rev.isReported && (
                            <span className="flex items-center gap-1 text-[9px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                              <Flag size={10} />
                              <span>Reported</span>
                            </span>
                          )}
                        </div>

                        <p className="text-[10px] text-gray-500 mt-1 flex items-center space-x-1.5 flex-wrap">
                          <span>{rev.customer?.phone || ''}</span>
                          {rev.order && (
                            <>
                              <span>•</span>
                              <span className="font-mono font-bold text-gray-700">Train {rev.order.trainNumber}</span>
                              <span>•</span>
                              <span>Station {rev.order.deliveryStationCode}</span>
                              {rev.order.coach && (
                                <span>(Coach {rev.order.coach}, Berth {rev.order.seat})</span>
                              )}
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center space-x-1.5 text-amber-500 shrink-0">
                        <div className="flex items-center space-x-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={13}
                              className={i < (rev.foodRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-black text-gray-900">{rev.foodRating || 5}.0</span>
                      </div>
                    </div>

                    {/* Dish & Vendor Tag */}
                    <div className="flex items-center justify-between text-[11px] bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
                      <div className="flex items-center space-x-2">
                        {rev.foodItem?.imageUrl && (
                          <img
                            src={rev.foodItem.imageUrl}
                            alt=""
                            className="w-7 h-7 rounded-lg object-cover border border-gray-200 shrink-0"
                          />
                        )}
                        <span className="font-bold text-gray-800 line-clamp-1">
                          {rev.foodItem?.name || 'Jain Meal'}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-600 font-semibold shrink-0 ml-2 bg-white px-2 py-0.5 rounded-lg border border-gray-200">
                        Kitchen: <strong>{rev.vendor?.kitchenName || 'Certified Rasoi'}</strong>
                      </span>
                    </div>

                    {/* Review Title & Content */}
                    {rev.title && (
                      <h5 className="font-bold text-xs text-gray-900 leading-snug">
                        {rev.title}
                      </h5>
                    )}
                    <p className="text-xs text-gray-700 leading-relaxed italic">
                      "{rev.comment}"
                    </p>

                    {/* Uploaded Meal Photos */}
                    {rev.images && rev.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.images.map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt="review photo"
                            className="w-14 h-14 object-cover rounded-xl border border-gray-200 cursor-pointer hover:opacity-85 transition shadow-2xs"
                            onClick={() => window.open(img, '_blank')}
                          />
                        ))}
                      </div>
                    )}

                    {/* Vendor's Report Investigation Alert (if reported) */}
                    {(rev.isReported || rev.status === 'REPORTED') && (
                      <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl space-y-1.5 text-xs text-rose-900 animate-in fade-in">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[11px] flex items-center space-x-1.5 text-rose-800">
                            <Flag size={12} className="text-rose-600" />
                            <span>Kitchen Report Investigation:</span>
                          </span>
                          {rev.reportedAt && (
                            <span className="text-[10px] text-rose-500 font-mono">
                              {new Date(rev.reportedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-rose-800 italic">
                          "{rev.reportReason || 'Vendor flagged this review as inaccurate or policy-violating'}"
                        </p>
                        <div className="flex items-center space-x-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleModerateReview(rev._id, 'APPROVED')}
                            className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg text-[10px] font-bold transition"
                          >
                            ✓ Dismiss Report (Keep Approved)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModerateReview(rev._id, 'HIDDEN')}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold transition"
                          >
                            Hide Review as Violation
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Live Reactions Bar */}
                    <div className="flex items-center space-x-2 pt-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Reactions:</span>
                      <button
                        type="button"
                        onClick={() => handleAdminReaction(rev._id, 'HELPFUL')}
                        disabled={adminReactingId === rev._id}
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                          rev.userReaction === 'HELPFUL'
                            ? 'bg-blue-100 text-blue-800 border-blue-300'
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border-gray-200'
                        }`}
                      >
                        <ThumbsUp size={11} className={rev.userReaction === 'HELPFUL' ? 'fill-blue-700' : ''} />
                        <span>Helpful ({rev.reactionSummary?.HELPFUL || 0})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAdminReaction(rev._id, 'APPRECIATE')}
                        disabled={adminReactingId === rev._id}
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                          rev.userReaction === 'APPRECIATE'
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border-gray-200'
                        }`}
                      >
                        <Heart size={11} className={rev.userReaction === 'APPRECIATE' ? 'fill-rose-700' : ''} />
                        <span>Appreciate ({rev.reactionSummary?.APPRECIATE || 0})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAdminReaction(rev._id, 'THANK_YOU')}
                        disabled={adminReactingId === rev._id}
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                          rev.userReaction === 'THANK_YOU'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border-gray-200'
                        }`}
                      >
                        <Flower2 size={11} className={rev.userReaction === 'THANK_YOU' ? 'fill-amber-700' : ''} />
                        <span>Thank You ({rev.reactionSummary?.THANK_YOU || 0})</span>
                      </button>
                    </div>

                    {/* Kitchen Response if present */}
                    {rev.vendorReply && (
                      <div className="p-3 bg-amber-50/70 border-l-3 border-amber-500 rounded-r-xl text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-900 text-[11px]">
                            Kitchen Official Response:
                          </span>
                          {rev.vendorRepliedAt && (
                            <span className="text-[10px] text-gray-400">
                              {new Date(rev.vendorRepliedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-gray-700 italic">
                          "{rev.vendorReply}"
                        </p>
                      </div>
                    )}

                    {/* Official Admin Response Display */}
                    {rev.adminReply && activeAdminReplyId !== rev._id && (
                      <div className="p-3.5 bg-blue-50/80 border-l-3 border-[#0284C7] rounded-r-xl text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-blue-900 text-[11px] flex items-center space-x-1.5">
                            <ShieldCheck size={13} className="text-[#0284C7]" />
                            <span>Official Admin Response — Pavitra Jain Meals Support:</span>
                          </span>
                          <div className="flex items-center space-x-2">
                            {rev.adminRepliedAt && (
                              <span className="text-[10px] text-blue-500">
                                {new Date(rev.adminRepliedAt).toLocaleDateString()}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveAdminReplyId(rev._id);
                                setAdminReplyTextMap((prev) => ({ ...prev, [rev._id]: rev.adminReply }));
                              }}
                              className="text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center space-x-0.5"
                            >
                              <Edit3 size={11} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdminReply(rev._id)}
                              disabled={adminDeletingReplyId === rev._id}
                              className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center space-x-0.5 disabled:opacity-50"
                            >
                              <Trash2 size={11} />
                              <span>{adminDeletingReplyId === rev._id ? 'Deleting...' : 'Delete'}</span>
                            </button>
                          </div>
                        </div>
                        <p className="text-blue-950 leading-relaxed font-medium">
                          "{rev.adminReply}"
                        </p>
                      </div>
                    )}

                    {/* Button to Add Admin Response if None */}
                    {!rev.adminReply && activeAdminReplyId !== rev._id && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAdminReplyId(rev._id);
                            setAdminReplyTextMap((prev) => ({ ...prev, [rev._id]: '' }));
                          }}
                          className="text-xs font-bold text-[#0284C7] hover:text-[#0369A1] flex items-center space-x-1 transition"
                        >
                          <Send size={12} />
                          <span>Post Official Admin Response</span>
                        </button>
                      </div>
                    )}

                    {/* Admin Reply Form */}
                    {activeAdminReplyId === rev._id && (
                      <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2 animate-fadeIn">
                        <label className="block text-[11px] font-bold text-gray-700">
                          {rev.adminReply ? 'Edit Official Admin Response:' : 'Write Official Admin Response (Pavitra Jain Meals Support):'}
                        </label>
                        <textarea
                          rows={2}
                          value={adminReplyTextMap[rev._id] || ''}
                          onChange={(e) => setAdminReplyTextMap((prev) => ({ ...prev, [rev._id]: e.target.value }))}
                          placeholder="Reaffirm passenger care, apologize or acknowledge feedback on behalf of Pavitra Jain Meals..."
                          className="w-full px-3 py-1.5 bg-white rounded-lg border border-gray-300 text-xs focus:ring-1 focus:ring-[#0284C7] focus:outline-hidden text-gray-800 resize-none"
                        />
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => setActiveAdminReplyId(null)}
                            className="px-2.5 py-1 text-xs text-gray-500 hover:text-gray-700 font-semibold"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdminReply(rev._id)}
                            disabled={adminReplyingId === rev._id || !adminReplyTextMap[rev._id]?.trim()}
                            className="px-3 py-1 bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs rounded-lg shadow-xs transition flex items-center space-x-1 disabled:opacity-50"
                          >
                            {adminReplyingId === rev._id ? (
                              <span>Publishing...</span>
                            ) : (
                              <>
                                <Send size={11} />
                                <span>Publish Admin Response</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Hidden Reason notice */}
                    {rev.status === 'HIDDEN' && rev.moderationReason && (
                      <div className="p-2 bg-red-100/70 border border-red-200 rounded-lg text-[10px] text-red-800">
                        <span className="font-bold">Moderation Reason:</span> {rev.moderationReason}
                      </div>
                    )}
                  </div>

                  {/* Footer & Moderation Action */}
                  <div className="flex items-center justify-between text-[10px] text-gray-400 pt-3 border-t border-gray-100">
                    <span className="font-mono">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>

                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                          rev.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : rev.status === 'REPORTED'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-red-100 text-red-800 border border-red-200'
                        }`}
                      >
                        {rev.status}
                      </span>

                      {rev.status === 'APPROVED' ? (
                        <button
                          type="button"
                          onClick={() => handleModerateReview(rev._id, 'HIDDEN')}
                          disabled={moderatingId === rev._id}
                          className="px-2.5 py-1 text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition disabled:opacity-50"
                        >
                          {moderatingId === rev._id ? 'Updating...' : 'Hide'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleModerateReview(rev._id, 'APPROVED')}
                          disabled={moderatingId === rev._id}
                          className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition disabled:opacity-50"
                        >
                          {moderatingId === rev._id ? 'Updating...' : 'Restore'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: 8. CUSTOMER COMPLAINTS */}
      {/* ============================================================== */}
      {activeTab === 'complaints' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Passenger Grievance & Escalation Desk</h3>
              <p className="text-xs text-gray-500">Live order complaints, missing item claims, train delay re-routes, and refund disputes</p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={fetchCustomers}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 transition"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                <span>Refresh Live Feed</span>
              </button>
              <span className="text-xs font-mono font-bold bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl border border-amber-200">
                {supportTickets.length} Customer Complaints
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4">Ticket ID & Date</th>
                    <th className="py-3 px-4">Passenger</th>
                    <th className="py-3 px-4">Train & Journey</th>
                    <th className="py-3 px-4">Category & Subject</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {supportTickets.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-gray-500">
                        <CheckCircle2 size={36} className="mx-auto text-emerald-400 mb-2" />
                        <p className="font-semibold text-gray-700 text-sm">No Pending Complaints</p>
                        <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                          Zero active passenger complaints. All customer journeys and food orders are running smoothly.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    supportTickets.map((tItem) => {
                      const passengerName = tItem.raisedBy?.name || tItem.customer?.name || tItem.customerName || 'Passenger';
                      const passengerPhone = tItem.raisedBy?.phone || tItem.customer?.phone || '';
                      const passengerEmail = tItem.raisedBy?.email || '';
                      const ticketCode = tItem.ticketNumber || `#${tItem._id?.slice(-6).toUpperCase()}`;

                      return (
                        <tr key={tItem._id} className="hover:bg-gray-50 transition">
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-gray-900 block">{ticketCode}</span>
                            <span className="text-[10px] text-gray-400">
                              {tItem.createdAt ? new Date(tItem.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Recent'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-bold text-gray-900">{passengerName}</p>
                            <p className="text-[10px] text-gray-500 font-mono">{passengerPhone}</p>
                            {passengerEmail && <p className="text-[10px] text-gray-400 truncate max-w-[140px]">{passengerEmail}</p>}
                          </td>
                          <td className="py-3 px-4">
                            {tItem.order ? (
                              <div className="space-y-0.5">
                                <span className="font-semibold text-gray-800 flex items-center gap-1">
                                  <Train size={12} className="text-[#0284C7]" />
                                  {tItem.order.trainNumber} {tItem.order.trainName ? `• ${tItem.order.trainName}` : ''}
                                </span>
                                <span className="text-[10px] text-gray-500 block">
                                  Coach {tItem.order.coach || 'B2'} • Berth/Seat {tItem.order.seat || '34'}
                                </span>
                                <span className="text-[10px] font-mono text-gray-400 block">
                                  Order #{tItem.order.orderNumber || tItem.order._id?.slice(-6)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-400 italic">General Passenger Inquiry</span>
                            )}
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <span className="font-bold text-gray-900 block truncate">{tItem.subject || 'Complaint Subject'}</span>
                            <span className="inline-block px-1.5 py-0.5 mt-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                              {tItem.category || 'General'}
                            </span>
                            {tItem.description && (
                              <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">{tItem.description}</p>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tItem.priority === 'URGENT' || tItem.priority === 'HIGH'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {tItem.priority || 'NORMAL'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tItem.status === 'RESOLVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {tItem.status || 'OPEN'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              <button
                                onClick={() => {
                                  setSelectedComplaint(tItem);
                                  setResolutionText(tItem.resolution?.resolutionText || '');
                                }}
                                className="px-2.5 py-1 bg-sky-50 text-[#0284C7] hover:bg-sky-100 rounded text-xs font-semibold transition"
                              >
                                Review
                              </button>
                              <button
                                onClick={() => navigate('/admin/support')}
                                title="Open in Main Support Helpdesk"
                                className="p-1 text-gray-400 hover:text-gray-600 rounded transition"
                              >
                                <ExternalLink size={13} />
                              </button>
                            </div>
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
      )}

      {/* ============================================================== */}
      {/* COMPLAINT INSPECTOR & RESOLUTION MODAL */}
      {/* ============================================================== */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <span className="font-mono text-[10px] font-bold text-gray-400">
                  {selectedComplaint.ticketNumber || `#${selectedComplaint._id?.slice(-6)}`}
                </span>
                <h3 className="font-bold text-base text-gray-900 mt-0.5">
                  {selectedComplaint.subject}
                </h3>
              </div>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-xl border text-[11px]">
              <div>
                <span className="text-gray-400 block font-medium">Passenger</span>
                <span className="font-bold text-gray-800 block">
                  {selectedComplaint.raisedBy?.name || selectedComplaint.customer?.name || 'Passenger'}
                </span>
                <span className="text-gray-500 font-mono block">
                  {selectedComplaint.raisedBy?.phone || selectedComplaint.customer?.phone || 'No phone'}
                </span>
                {selectedComplaint.raisedBy?.email && (
                  <span className="text-gray-400 block truncate">{selectedComplaint.raisedBy.email}</span>
                )}
              </div>
              <div>
                <span className="text-gray-400 block font-medium">Category & Priority</span>
                <span className="font-bold text-gray-800 block">{selectedComplaint.category}</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedComplaint.priority === 'HIGH' || selectedComplaint.priority === 'URGENT'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {selectedComplaint.priority}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedComplaint.status === 'RESOLVED'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedComplaint.status}
                  </span>
                </div>
              </div>
            </div>

            {selectedComplaint.order && (
              <div className="bg-sky-50/60 p-3 rounded-xl border border-sky-100 text-[11px] space-y-1">
                <span className="text-[#0284C7] font-bold block flex items-center gap-1">
                  <Train size={12} />
                  Journey & Order Details
                </span>
                <p className="text-gray-700">
                  Train <strong>{selectedComplaint.order.trainNumber}</strong> - {selectedComplaint.order.trainName}
                </p>
                <p className="text-gray-600">
                  Coach: <strong>{selectedComplaint.order.coach || 'B2'}</strong> • Berth/Seat: <strong>{selectedComplaint.order.seat || '34'}</strong>
                </p>
                <p className="text-gray-500 font-mono text-[10px]">
                  Order Number: #{selectedComplaint.order.orderNumber}
                </p>
              </div>
            )}

            <div>
              <span className="text-gray-500 font-semibold block mb-1">Customer Grievance Statement</span>
              <div className="bg-gray-50 border rounded-xl p-3 text-gray-700 leading-relaxed text-xs max-h-36 overflow-y-auto">
                {selectedComplaint.description}
              </div>
            </div>

            {selectedComplaint.status === 'RESOLVED' ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1">
                <span className="font-bold text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 size={13} />
                  Resolution Recorded
                </span>
                <p className="text-emerald-700">{selectedComplaint.resolution?.resolutionText || 'Resolved by Administrator.'}</p>
                {selectedComplaint.resolution?.resolvedAt && (
                  <span className="text-[10px] text-emerald-600 block">
                    Resolved on {new Date(selectedComplaint.resolution.resolvedAt).toLocaleString()}
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-2 pt-2 border-t">
                <label className="block text-gray-700 font-semibold text-xs">
                  Admin Resolution Action & Response
                </label>
                <textarea
                  rows={3}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="Record corrective action taken (e.g. Refund approved, re-dispatched at next station, customer compensated)..."
                  className="w-full border rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#0284C7]"
                />
                <div className="flex justify-end space-x-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedComplaint(null)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={resolvingLoading || !resolutionText.trim()}
                    onClick={handleResolveComplaint}
                    className="px-4 py-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl font-semibold disabled:opacity-50 transition shadow-xs"
                  >
                    {resolvingLoading ? 'Saving...' : 'Mark as Resolved'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
