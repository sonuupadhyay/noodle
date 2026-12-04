import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapPin, Plus, CheckCircle2, ShieldCheck, Banknote, CreditCard, AlertCircle, Navigation, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import OrderPriceSummary from '../components/OrderPriceSummary';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, setDeliveryDetails, clearCart, showToast } = useCart();
  const { savedAddresses, refreshSavedAddresses, location } = useLocationContext();

  const [selectedAddressId, setSelectedAddressId] = useState(cart.deliveryAddressId || '');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    street: '',
    apartment: '',
    landmark: '',
    locality: location?.locality || '',
    city: location?.city || '',
    state: '',
    pincode: location?.pincode || '',
    deliveryInstructions: '',
    coordinates: location?.lat && location?.lng ? [location.lng, location.lat] : undefined
  });

  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [paymentCaps, setPaymentCaps] = useState({ codAvailable: true, onlineGatewayConfigured: false });
  const [feasibility, setFeasibility] = useState(null);
  const [checkingFeasibility, setCheckingFeasibility] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    refreshSavedAddresses();
    api.get('/orders/payment-methods').then((res) => {
      if (res?.success && res.data) setPaymentCaps(res.data);
    }).catch(() => {});
  }, [refreshSavedAddresses]);

  useEffect(() => {
    if (!selectedAddressId && savedAddresses?.length > 0) {
      const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      setSelectedAddressId(def._id);
      setDeliveryDetails({ deliveryAddressId: def._id, deliveryAddress: def });
    }
  }, [savedAddresses, selectedAddressId, setDeliveryDetails]);

  useEffect(() => {
    const check = async () => {
      const vendorId = typeof cart.vendor === 'object' ? (cart.vendor?._id || cart.vendor?.id) : cart.vendor;
      if (!vendorId || !cart.items?.length) return;
      const addrObj = savedAddresses.find((a) => a._id === selectedAddressId) || (newAddress.city ? newAddress : null);
      if (!addrObj) return;
      setCheckingFeasibility(true);
      try {
        const res = await api.post('/orders/validate-feasibility', {
          vendorId,
          deliveryAddressId: selectedAddressId || undefined,
          deliveryAddress: selectedAddressId ? undefined : addrObj,
          itemsCount: cart.items.reduce((s, i) => s + i.quantity, 0),
          foodSubtotalPaise: cart.items.reduce((s, i) => s + (i.pricePaise || 0) * i.quantity, 0)
        });
        if (res?.success && res.data) {
          setFeasibility(res.data);
        }
      } catch (err) {}
      setCheckingFeasibility(false);
    };
    check();
  }, [selectedAddressId, savedAddresses, newAddress.city, newAddress.pincode, cart.vendor, cart.items]);

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/customer/addresses', { ...newAddress, isDefault: true });
      if (res?.success && res.data) {
        await refreshSavedAddresses();
        setSelectedAddressId(res.data._id);
        setDeliveryDetails({ deliveryAddressId: res.data._id, deliveryAddress: res.data });
        setShowNewAddressForm(false);
        showToast('Delivery address saved');
      }
    } catch (err) {
      setError(err?.message || 'Failed to save delivery address.');
    }
  };

  const handlePlaceOrder = async () => {
    setError('');
    const vendorId = typeof cart.vendor === 'object' ? (cart.vendor?._id || cart.vendor?.id) : cart.vendor;
    if (!vendorId || !cart.items?.length) {
      setError('Your cart is empty.');
      return;
    }
    if (!selectedAddressId && (!newAddress.street || !newAddress.city || !newAddress.pincode)) {
      setError('Please select or add a delivery address.');
      return;
    }

    setPlacingOrder(true);
    try {
      const payload = {
        vendorId,
        deliveryAddressId: selectedAddressId || undefined,
        deliveryAddress: selectedAddressId ? undefined : newAddress,
        items: cart.items.map((i) => ({
          foodItemId: i.foodItemId || i.foodItem?._id,
          name: i.name || i.foodItem?.name,
          quantity: i.quantity,
          customizations: i.customizations || [],
          specialInstructions: i.specialInstructions || ''
        })),
        couponCode: cart.appliedCoupon?.code || undefined,
        paymentMethod,
        specialInstructions
      };

      const res = await api.post('/orders', payload);
      if (!res?.success) {
        setError(res?.message || 'Unable to place order.');
        setPlacingOrder(false);
        return;
      }

      if (res.data?.requiresOnlinePayment) {
        setError('Complete Razorpay checkout to confirm this order.');
        setPlacingOrder(false);
        return;
      }

      await clearCart();
      navigate(`/order-confirmation/${res.data.order._id}`);
    } catch (err) {
      setError(err?.message || 'Failed to place order. Please review your address and try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="min-h-[65vh] bg-[#FFFAFA] flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-3xl border border-[#F1D9DC] text-center space-y-4 max-w-md">
          <h2 className="text-xl font-bold text-[#24151A]">Your cart is empty</h2>
          <Link to="/restaurants" className="inline-block px-6 py-3 rounded-xl bg-[#C94C5A] text-white font-bold text-sm">
            Explore Restaurants
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFFAFA] min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-[#24151A]">Doorstep Delivery Checkout</h1>
          <p className="text-xs text-[#66565A]">Confirm your delivery address, dietary notes, and payment option</p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-[#FCE8E8] border border-[#C94C5A] text-[#8F2638] text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Delivery Address Selection */}
            <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-[#24151A] flex items-center gap-2">
                  <MapPin size={18} className="text-[#C94C5A]" />
                  <span>1. Choose Delivery Address</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewAddressForm((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#8F2638] bg-[#FCE8E8] px-3 py-1.5 rounded-xl"
                >
                  <Plus size={14} />
                  <span>{showNewAddressForm ? 'Cancel' : 'Add New Address'}</span>
                </button>
              </div>

              {savedAddresses.length > 0 && !showNewAddressForm && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => {
                    const active = selectedAddressId === addr._id;
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(addr._id);
                          setDeliveryDetails({ deliveryAddressId: addr._id, deliveryAddress: addr });
                        }}
                        className={`text-left p-4 rounded-2xl border-2 transition space-y-1 ${
                          active ? 'border-[#C94C5A] bg-[#FFF3F3]' : 'border-[#F1D9DC] hover:border-[#E8A0A8]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#FCE8E8] text-[#8F2638]">
                            {addr.label}
                          </span>
                          {active && <CheckCircle2 size={16} className="text-[#C94C5A]" />}
                        </div>
                        <p className="font-bold text-sm text-[#24151A]">{addr.recipientName}</p>
                        <p className="text-xs text-[#66565A]">
                          {addr.street}, {addr.apartment ? `${addr.apartment}, ` : ''}
                          {addr.locality}, {addr.city} - {addr.pincode}
                        </p>
                        <p className="text-[11px] text-[#94858A]">Phone: {addr.phone}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              {(showNewAddressForm || savedAddresses.length === 0) && (
                <form onSubmit={handleSaveNewAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <select
                    value={newAddress.label}
                    onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs font-semibold"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Family">Family</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    required
                    placeholder="Recipient Full Name *"
                    value={newAddress.recipientName}
                    onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <input
                    required
                    placeholder="10-Digit Mobile Number *"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <input
                    required
                    placeholder="House / Flat / Street Address *"
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <input
                    required
                    placeholder="Locality / Area *"
                    value={newAddress.locality}
                    onChange={(e) => setNewAddress({ ...newAddress, locality: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <input
                    required
                    placeholder="City *"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <input
                    required
                    maxLength={6}
                    placeholder="6-Digit PIN Code *"
                    value={newAddress.pincode}
                    onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '') })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <input
                    placeholder="Landmark / Gate Instructions"
                    value={newAddress.landmark}
                    onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-[#EBD0D4] text-xs"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2.5 rounded-xl bg-[#8F2638] text-white font-bold text-xs"
                  >
                    Save & Use This Address
                  </button>
                </form>
              )}

              {checkingFeasibility ? (
                <p className="text-xs text-[#66565A] flex items-center gap-1.5">
                  <Loader2 size={14} className="animate-spin" /> Checking restaurant delivery availability...
                </p>
              ) : feasibility && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    feasibility.isFeasible
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-[#FCE8E8] text-[#8F2638] border border-[#C94C5A]'
                  }`}
                >
                  <Navigation size={14} />
                  <span>
                    {feasibility.reason}
                    {feasibility.isFeasible && feasibility.details?.estimatedDeliveryMinutes
                      ? ` Estimated delivery: ~${feasibility.details.estimatedDeliveryMinutes} mins.`
                      : ''}
                  </span>
                </div>
              )}
            </div>

            {/* Step 2: Special Dietary / Delivery Notes */}
            <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-3">
              <h2 className="font-bold text-base text-[#24151A]">2. Cooking & Delivery Instructions</h2>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="e.g., Less spicy, leave parcel with security guard, ring doorbell gently..."
                className="w-full px-4 py-3 rounded-2xl border border-[#EBD0D4] text-xs focus:outline-none focus:border-[#C94C5A]"
              />
            </div>

            {/* Step 3: Payment Method (Real Gateway Check Only) */}
            <div className="bg-white p-6 rounded-3xl border border-[#F1D9DC] space-y-4">
              <h2 className="font-bold text-base text-[#24151A]">3. Payment Method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition ${
                    paymentMethod === 'COD' ? 'border-[#C94C5A] bg-[#FFF3F3]' : 'border-[#F1D9DC]'
                  }`}
                >
                  <Banknote size={20} className="text-[#8F2638] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-[#24151A]">Cash on Delivery (COD)</p>
                    <p className="text-[11px] text-[#66565A]">Pay cash or UPI at your doorstep on delivery</p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!paymentCaps.onlineGatewayConfigured}
                  onClick={() => setPaymentMethod('RAZORPAY')}
                  className={`p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition disabled:opacity-50 ${
                    paymentMethod === 'RAZORPAY' ? 'border-[#C94C5A] bg-[#FFF3F3]' : 'border-[#F1D9DC]'
                  }`}
                >
                  <CreditCard size={20} className="text-[#8F2638] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-[#24151A]">Online Payment (UPI / Cards)</p>
                    <p className="text-[11px] text-[#66565A]">
                      {paymentCaps.onlineGatewayConfigured
                        ? 'Instant checkout via configured Razorpay gateway'
                        : 'Online gateway keys not configured on this server (use COD)'}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="space-y-4">
            <OrderPriceSummary items={cart.items} appliedCoupon={cart.appliedCoupon} title="CHECKOUT SUMMARY">
              <button
                type="button"
                disabled={placingOrder || (feasibility && !feasibility.isFeasible)}
                onClick={handlePlaceOrder}
                className="w-full py-3.5 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-sm transition disabled:opacity-50"
              >
                {placingOrder ? 'Placing Order...' : 'Place Order Now'}
              </button>
            </OrderPriceSummary>

            <div className="p-4 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC] text-xs text-[#66565A] flex items-start gap-2">
              <ShieldCheck size={16} className="text-[#8F2638] shrink-0 mt-0.5" />
              <span>Every meal is freshly prepared &amp; sealed under verified kitchen hygiene guidelines.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
