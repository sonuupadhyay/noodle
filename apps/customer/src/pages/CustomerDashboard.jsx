import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  MapPin,
  Heart,
  User,
  LogOut,
  Plus,
  Trash2,
  RotateCcw,
  Truck,
  MessageSquare,
  Tag
} from 'lucide-react';
import api from '../services/api';
import { subscribeToMarketplaceUpdates } from '../services/socket';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { syncCartWithBackend, openDrawer } = useCart();
  const { refreshSavedAddresses } = useLocationContext();

  const [activeTab, setActiveTab] = useState('orders');
  const [profileData, setProfileData] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('pjm_customer_user') || 'null');
      return { user: cached && typeof cached === 'object' ? cached : {}, profile: {} };
    } catch {
      return { user: {}, profile: {} };
    }
  });
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [favoriteRestaurants, setFavoriteRestaurants] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [addressForm, setAddressForm] = useState({ label: 'Home', recipientName: '', phone: '', street: '', locality: '', city: '', pincode: '' });
  const [ticketForm, setTicketForm] = useState({ category: 'Order Support', subject: '', description: '' });
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [statusMessage, setStatusMessage] = useState('');
  const [connectionError, setConnectionError] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [pRes, oRes, aRes, fRes, cRes, tRes] = await Promise.all([
        api.get('/customer/profile'),
        api.get('/orders'),
        api.get('/customer/addresses'),
        api.get('/customer/favorites/restaurants'),
        api.get('/customer/coupons'),
        api.get('/customer/tickets')
      ]);
      setConnectionError('');
      if (pRes?.success && pRes.data) {
        setProfileData(pRes.data);
        setProfileForm({ name: pRes.data.user?.name || '', email: pRes.data.user?.email || '' });
      }
      if (oRes?.success) setOrders(oRes.data || []);
      if (aRes?.success) setAddresses(aRes.data || []);
      if (fRes?.success) setFavoriteRestaurants(fRes.data || []);
      if (cRes?.success) setCoupons(cRes.data || []);
      if (tRes?.success) setTickets(tRes.data || []);
    } catch (err) {
      if (err?.statusCode === 401 || err?.message?.toLowerCase?.().includes('session') || err?.message?.toLowerCase?.().includes('authorized')) {
        localStorage.removeItem('pjm_customer_token');
        localStorage.removeItem('pjm_customer_refresh_token');
        localStorage.removeItem('pjm_customer_user');
        window.dispatchEvent(new Event('pjm_auth_changed'));
        navigate('/login?redirect=/dashboard');
        return;
      }
      setConnectionError('Unable to reach the Noodle backend server right now. Please make sure the backend is running on port 5000 and retry.');
    }
  }, [navigate]);

  useEffect(() => {
    loadAll();
    const unsubscribe = subscribeToMarketplaceUpdates((evt) => {
      if (['order_created', 'order_updated', 'order_status_updated', 'offer_updated'].includes(evt)) {
        loadAll();
      }
    }, loadAll);
    return unsubscribe;
  }, [loadAll]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('pjm_customer_token');
    localStorage.removeItem('pjm_customer_refresh_token');
    localStorage.removeItem('pjm_customer_user');
    window.dispatchEvent(new Event('pjm_auth_changed'));
    navigate('/');
  };

  const handleReorder = async (orderId) => {
    try {
      const res = await api.post(`/orders/${orderId}/reorder`);
      if (res?.success) {
        await syncCartWithBackend();
        openDrawer();
      }
    } catch (err) {
      setStatusMessage(err?.message || 'Unable to reorder');
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/customer/addresses', addressForm);
      if (res?.success) {
        setAddressForm({ label: 'Home', recipientName: '', phone: '', street: '', locality: '', city: '', pincode: '' });
        await loadAll();
        await refreshSavedAddresses();
        setStatusMessage('Address added.');
      }
    } catch (err) {}
  };

  const handleDeleteAddress = async (id) => {
    await api.delete(`/customer/addresses/${id}`);
    await loadAll();
    await refreshSavedAddresses();
  };

  const handleSetDefaultAddress = async (id) => {
    await api.patch(`/customer/addresses/${id}/default`);
    await loadAll();
    await refreshSavedAddresses();
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const res = await api.put('/customer/profile', profileForm);
    if (res?.success) {
      setStatusMessage('Profile updated.');
      loadAll();
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    const res = await api.post('/customer/tickets', ticketForm);
    if (res?.success) {
      setTicketForm({ category: 'Order Support', subject: '', description: '' });
      setStatusMessage('Support ticket created.');
      loadAll();
    }
  };

  const tabs = [
    { id: 'orders', label: 'My Orders', icon: ShoppingBag },
    { id: 'addresses', label: 'Delivery Addresses', icon: MapPin },
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'coupons', label: 'Offers & Coupons', icon: Tag },
    { id: 'support', label: 'Support', icon: MessageSquare },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  return (
    <div className="bg-[#FFFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-black text-2xl text-[#24151A]">
              Welcome, {profileData.user?.name || 'Customer'}
            </h1>
            <p className="text-xs text-[#66565A]">{profileData.user?.phone} • {profileData.user?.email || 'Verified Noodle Member'}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-[#FCE8E8] text-[#8F2638] text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>

        {connectionError && (
          <div className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#C94C5A] text-xs font-bold text-[#8F2638] flex flex-wrap items-center justify-between gap-3">
            <span>{connectionError}</span>
            <button
              type="button"
              onClick={loadAll}
              className="px-3 py-1.5 rounded-lg bg-[#C94C5A] text-white text-xs font-bold hover:bg-[#8F2638] transition"
            >
              Retry Connection
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="p-3 rounded-2xl bg-[#FCE8E8] border border-[#C94C5A] text-xs font-bold text-[#8F2638]">
            {statusMessage}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                  activeTab === t.id
                    ? 'bg-[#C94C5A] text-white shadow-sm'
                    : 'bg-white border border-[#F1D9DC] text-[#66565A] hover:bg-[#FFF3F3]'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white p-10 rounded-3xl border border-[#F1D9DC] text-center space-y-3">
                <p className="text-sm font-bold text-[#24151A]">You have not placed any orders yet.</p>
                <Link to="/restaurants" className="inline-block px-5 py-2.5 rounded-xl bg-[#C94C5A] text-white text-xs font-bold">
                  Explore Restaurants
                </Link>
              </div>
            ) : (
              orders.map((ord) => (
                <div key={ord._id} className="bg-white p-5 rounded-3xl border border-[#F1D9DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[#8F2638]">#{ord.orderNumber}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold">
                        {ord.orderStatus}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-[#24151A]">{ord.vendor?.kitchenName || 'Partner Kitchen'}</h3>
                    <p className="text-xs text-[#66565A]">
                      {(ord.items || []).map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </p>
                    <p className="text-[11px] text-[#94858A]">
                      Deliver to: {ord.deliveryAddress?.locality}, {ord.deliveryAddress?.city} • ₹{((ord.pricing?.totalPayablePaise || 0) / 100).toFixed(0)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                      to={`/orders/${ord._id}/track`}
                      className="px-4 py-2 rounded-xl bg-[#C94C5A] text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Truck size={14} /> Track Order
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleReorder(ord._id)}
                      className="px-4 py-2 rounded-xl bg-[#FCE8E8] text-[#8F2638] text-xs font-bold flex items-center gap-1.5"
                    >
                      <RotateCcw size={14} /> Reorder
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SAVED ADDRESSES TAB */}
        {activeTab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div key={addr._id} className="bg-white p-5 rounded-3xl border border-[#F1D9DC] flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FCE8E8] text-[#8F2638] text-[10px] font-bold uppercase">{addr.label}</span>
                      {addr.isDefault && <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Default</span>}
                    </div>
                    <p className="font-bold text-sm text-[#24151A] mt-1">{addr.recipientName}</p>
                    <p className="text-xs text-[#66565A]">{addr.street}, {addr.locality}, {addr.city} - {addr.pincode}</p>
                    <p className="text-[11px] text-[#94858A] mt-1">Phone: {addr.phone}</p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {!addr.isDefault && (
                      <button type="button" onClick={() => handleSetDefaultAddress(addr._id)} className="text-[11px] font-bold text-[#8F2638] hover:underline">
                        Set Default
                      </button>
                    )}
                    <button type="button" onClick={() => handleDeleteAddress(addr._id)} className="text-[#94858A] hover:text-[#C94C5A] self-end">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateAddress} className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-3 h-fit">
              <h2 className="font-bold text-base text-[#24151A] flex items-center gap-2">
                <Plus size={16} className="text-[#C94C5A]" /> Add Delivery Address
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <select value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs">
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Family">Family</option>
                  <option value="Other">Other</option>
                </select>
                <input required placeholder="Recipient Name" value={addressForm.recipientName} onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
                <input required placeholder="Phone" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
                <input required placeholder="Street / House No." value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
                <input required placeholder="Locality" value={addressForm.locality} onChange={(e) => setAddressForm({ ...addressForm, locality: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
                <input required placeholder="City" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
                <input required placeholder="PIN Code" value={addressForm.pincode} onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })} className="col-span-2 px-3 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#C94C5A] text-white font-bold text-xs">
                Save Delivery Address
              </button>
            </form>
          </div>
        )}

        {/* FAVORITES TAB */}
        {activeTab === 'favorites' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteRestaurants.length === 0 ? (
              <div className="col-span-full bg-white p-10 rounded-3xl border border-[#F1D9DC] text-center text-xs text-[#66565A]">
                Tap the heart icon on any restaurant to bookmark it here.
              </div>
            ) : (
              favoriteRestaurants.map((r) => (
                <Link key={r._id} to={`/restaurants/${r._id}`} className="bg-white p-5 rounded-3xl border border-[#F1D9DC] hover:border-[#C94C5A] transition">
                  <h3 className="font-bold text-base text-[#24151A]">{r.kitchenName}</h3>
                  <p className="text-xs text-[#66565A] mt-1">{r.address?.locality}, {r.address?.city}</p>
                </Link>
              ))
            )}
          </div>
        )}

        {/* COUPONS TAB */}
        {activeTab === 'coupons' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <div key={c._id} className="bg-white p-5 rounded-3xl border border-[#F1D9DC] space-y-1">
                <span className="font-mono font-black text-sm text-[#8F2638] bg-[#FCE8E8] px-3 py-1 rounded-lg">{c.code}</span>
                <p className="text-xs font-bold text-[#24151A] pt-2">
                  {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `Flat ₹${c.discountValue} OFF`}
                </p>
                <p className="text-[11px] text-[#66565A]">Min order ₹{((c.minOrderPaise || 0) / 100).toFixed(0)}</p>
              </div>
            ))}
          </div>
        )}

        {/* SUPPORT TAB */}
        {activeTab === 'support' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleCreateTicket} className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-3">
              <h2 className="font-bold text-base text-[#24151A]">Raise a Support Ticket</h2>
              <input required placeholder="Subject" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
              <textarea required rows={3} placeholder="Describe your issue..." value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#C94C5A] text-white font-bold text-xs">Submit Ticket</button>
            </form>
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t._id} className="bg-white p-4 rounded-2xl border border-[#F1D9DC] text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-[#8F2638]">{t.ticketNumber}</span>
                    <span>{t.status}</span>
                  </div>
                  <p className="font-bold text-[#24151A]">{t.subject}</p>
                  <p className="text-[#66565A]">{t.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-3xl border border-[#F1D9DC] max-w-lg space-y-4">
            <h2 className="font-bold text-base text-[#24151A]">Account & Dietary Preferences</h2>
            <input placeholder="Full Name" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
            <input placeholder="Email Address" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs" />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#C94C5A] text-white font-bold text-xs">Save Profile</button>
          </form>
        )}
      </div>
    </div>
  );
}
