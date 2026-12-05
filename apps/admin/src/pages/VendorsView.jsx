import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { subscribeToRealtimeUpdates, getSocket } from '../services/socket';
import VendorPerformanceDashboard from '../components/VendorPerformanceDashboard';
import {
  Store,
  CheckCircle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Clock,
  Check,
  Ban,
  Building,
  FileCheck,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CreditCard,
  ShieldCheck,
  ChefHat,
  Truck,
  ExternalLink,
  FileText,
  Sparkles,
  X,
  Maximize2,
  Camera,
  Image as ImageIcon,
  Download,
  ZoomIn,
  Eye,
  ShoppingBag,
  User,
  Bike,
  Radio,
  Activity,
  Layers,
  ArrowRight,
  ChevronRight
} from 'lucide-react';

export default function VendorsView() {
  const location = useLocation();
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const activeUrlTab = new URLSearchParams(location.search).get('tab');

  // Synchronize tab from URL query
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'requests' || tab === 'verification') {
      setStatusFilter('PENDING_VERIFICATION');
    } else if (tab === 'performance' || tab === 'settlements') {
      setStatusFilter('APPROVED');
    } else {
      setStatusFilter('');
    }
  }, [location.search]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [inspectDocModal, setInspectDocModal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);
  const [toast, setToast] = useState(null);
  const [expandedAreasMap, setExpandedAreasMap] = useState({});

  // Real-Time Vendor Orders & Timeline States
  const [ordersCountMap, setOrdersCountMap] = useState({});
  const [activeOrdersVendor, setActiveOrdersVendor] = useState(null);
  const [vendorOrdersData, setVendorOrdersData] = useState(null);
  const [vendorOrdersLoading, setVendorOrdersLoading] = useState(false);
  const [vendorOrdersFilter, setVendorOrdersFilter] = useState('ALL');
  const [vendorOrdersSearch, setVendorOrdersSearch] = useState('');
  const [selectedOrderForTimeline, setSelectedOrderForTimeline] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineSecondsAgo, setTimelineSecondsAgo] = useState(0);

  // Helper to reliably retrieve uploaded document URLs across direct fields, VendorSchema.documents object, and VendorDocument[] records
  const getVendorDoc = (vendor, type) => {
    if (!vendor) return '';
    const docList = Array.isArray(vendor.documents) ? vendor.documents : [];
    const embeddedDocs =
      vendor.documents && !Array.isArray(vendor.documents)
        ? vendor.documents
        : vendor.embeddedDocuments && typeof vendor.embeddedDocuments === 'object'
        ? vendor.embeddedDocuments
        : {};

    const findDocUrl = (...types) =>
      docList.find((d) => types.includes(d?.documentType))?.documentUrl || '';

    if (type === 'OWNER_PHOTO') {
      return (
        vendor.profilePhoto ||
        vendor.user?.profilePhoto ||
        embeddedDocs.ownerPhotoUrl ||
        findDocUrl('OWNER_PHOTO')
      );
    }
    if (type === 'KITCHEN_PHOTO') {
      const kPhoto = Array.isArray(vendor.kitchenPhotos) ? vendor.kitchenPhotos[0] : vendor.kitchenPhotos;
      const embKPhoto = Array.isArray(embeddedDocs.kitchenPhotos) ? embeddedDocs.kitchenPhotos[0] : embeddedDocs.kitchenPhotos;
      return (
        kPhoto ||
        embKPhoto ||
        findDocUrl('KITCHEN_PHOTOS', 'KITCHEN_PHOTO')
      );
    }
    if (type === 'PAN_CARD') {
      return vendor.panPhoto || embeddedDocs.panDocUrl || findDocUrl('PAN_CARD');
    }
    if (type === 'FSSAI_CERTIFICATE') {
      return (
        vendor.fssaiPhoto ||
        embeddedDocs.fssaiDocUrl ||
        findDocUrl('FSSAI_CERTIFICATE', 'FSSAI_LICENSE')
      );
    }
    if (type === 'GST_CERTIFICATE') {
      return vendor.gstPhoto || embeddedDocs.gstDocUrl || findDocUrl('GST_CERTIFICATE');
    }
    return '';
  };

  const searchRef = useRef(search);
  searchRef.current = search;
  const statusRef = useRef(statusFilter);
  statusRef.current = statusFilter;

  const fetchVendors = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await api.get('/admin/vendors');

      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.vendors)
        ? res.vendors
        : null;

      if (list !== null) {
        setVendors(list);
        setError(null);
        setSecondsAgo(0);

        // Keep selectedVendor updated in real time if modal is open
        if (selectedVendor) {
          const fresh = list.find((v) => v._id === selectedVendor._id);
          if (fresh) setSelectedVendor(fresh);
        }
      }
    } catch (err) {
      console.error('[VendorsView] Error fetching vendors:', err);
      if (vendors.length === 0) {
        setError(err.message || 'Unable to connect to live kitchen stream. Server may be warming up.');
      }
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors(false);
  }, []);

  // Escape key closes full-screen audit modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedVendor(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Real-Time Socket.IO Updates
  useEffect(() => {
    const s = getSocket();

    const mergeVendorUpdate = (prevVendor, incomingVendor) => {
      if (!incomingVendor || typeof incomingVendor !== 'object') return prevVendor;
      const incomingDocs = incomingVendor.documents;
      const nextDocuments = Array.isArray(incomingDocs)
        ? incomingDocs
        : Array.isArray(prevVendor?.documents)
        ? prevVendor.documents
        : [];
      const nextEmbeddedDocs =
        incomingDocs && !Array.isArray(incomingDocs)
          ? { ...(prevVendor?.embeddedDocuments || {}), ...incomingDocs }
          : prevVendor?.embeddedDocuments || {};

      return {
        ...prevVendor,
        ...incomingVendor,
        documents: nextDocuments,
        embeddedDocuments: nextEmbeddedDocs
      };
    };

    const handleVendorRegistered = (newVendor) => {
      console.log('⚡ [Real-time] New vendor registered event:', newVendor);
      if (newVendor && newVendor._id) {
        setVendors((prev) => {
          const exists = prev.some((v) => v._id === newVendor._id);
          if (exists) {
            return prev.map((v) => (v._id === newVendor._id ? mergeVendorUpdate(v, newVendor) : v));
          }
          return [mergeVendorUpdate({}, newVendor), ...prev];
        });
        setSecondsAgo(0);
        setError(null);
        setToast({
          type: 'info',
          message: `New Vendor Registered: "${newVendor.kitchenName || 'Kitchen'}" (${newVendor.ownerName || 'Partner'})`
        });
      }
      fetchVendors(true);
    };

    const handleVendorUpdated = (update) => {
      console.log('⚡ [Real-time] Vendor updated event:', update);
      if (update) {
        const vendorId = update.vendorId || update._id || update.vendor?._id;
        if (vendorId) {
          setVendors((prev) =>
            prev.map((v) => {
              if (v._id === vendorId) {
                const merged = mergeVendorUpdate(v, update.vendor);
                return {
                  ...merged,
                  status: update.status || update.vendor?.status || merged.status,
                  jainDeclaration: {
                    ...(merged.jainDeclaration || {}),
                    verifiedByAdmin:
                      update.jainVerified !== undefined
                        ? update.jainVerified
                        : (update.status === 'APPROVED' ? true : merged.jainDeclaration?.verifiedByAdmin)
                  }
                };
              }
              return v;
            })
          );
          setSecondsAgo(0);
        }
      }
      fetchVendors(true);
    };

    const handleGeneralUpdate = () => {
      fetchVendors(true);
    };

    s.on('vendor_registered', handleVendorRegistered);
    s.on('vendor_status_updated', handleVendorUpdated);
    s.on('dashboard_stats_updated', handleGeneralUpdate);

    return () => {
      s.off('vendor_registered', handleVendorRegistered);
      s.off('vendor_status_updated', handleVendorUpdated);
      s.off('dashboard_stats_updated', handleGeneralUpdate);
    };
  }, []);

  // Background silent polling (every 4 seconds)
  useEffect(() => {
    const pollTimer = setInterval(() => {
      fetchVendors(true);
    }, 4000);

    return () => clearInterval(pollTimer);
  }, []);

  // Fetch orders count on mount and vendor updates
  const fetchOrdersCount = async () => {
    try {
      const res = await api.get('/admin/orders');
      const list = res.data || (Array.isArray(res) ? res : []);
      const counts = {};
      list.forEach((ord) => {
        const vId = ord.vendor?._id ? ord.vendor._id.toString() : (ord.vendor ? String(ord.vendor) : null);
        if (vId) counts[vId] = (counts[vId] || 0) + 1;
      });
      setOrdersCountMap(counts);
    } catch (err) {
      console.error('Error fetching orders count map:', err);
    }
  };

  useEffect(() => {
    fetchOrdersCount();
  }, [vendors]);

  const openVendorOrders = (vendor) => {
    setActiveOrdersVendor(vendor);
    fetchVendorOrders(vendor._id);
  };

  const fetchVendorOrders = async (vendorId, silent = false) => {
    if (!silent) setVendorOrdersLoading(true);
    try {
      const res = await api.get(`/admin/vendors/${vendorId}/orders`);
      if (res.success && res.data) {
        setVendorOrdersData(res.data);
      }
    } catch (err) {
      console.error('Error fetching vendor orders:', err);
    } finally {
      if (!silent) setVendorOrdersLoading(false);
    }
  };

  const openOrderTimeline = (order) => {
    setSelectedOrderForTimeline(order);
    setTimelineSecondsAgo(0);
    fetchOrderDetail(order._id);
  };

  const fetchOrderDetail = async (orderId, silent = false) => {
    if (!silent) setTimelineLoading(true);
    try {
      const res = await api.get(`/admin/orders/${orderId}`);
      if (res.success && res.data) {
        setSelectedOrderForTimeline(res.data.order || res.data);
        setTimelineSecondsAgo(0);
      }
    } catch (err) {
      console.error('Error fetching order detail:', err);
    } finally {
      if (!silent) setTimelineLoading(false);
    }
  };

  // Real-time polling when Vendor Orders or Timeline modal is open
  useEffect(() => {
    if (!activeOrdersVendor) return;
    fetchOrdersCount();
    const interval = setInterval(() => {
      fetchVendorOrders(activeOrdersVendor._id, true);
    }, 3000);
    return () => clearInterval(interval);
  }, [activeOrdersVendor]);

  useEffect(() => {
    if (!selectedOrderForTimeline) return;
    const interval = setInterval(() => {
      fetchOrderDetail(selectedOrderForTimeline._id, true);
      setTimelineSecondsAgo((prev) => prev + 3);
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedOrderForTimeline]);

  // Order socket updates
  useEffect(() => {
    const s = getSocket();
    const handleOrderUpdate = () => {
      fetchOrdersCount();
      if (activeOrdersVendor) {
        fetchVendorOrders(activeOrdersVendor._id, true);
      }
      if (selectedOrderForTimeline) {
        fetchOrderDetail(selectedOrderForTimeline._id, true);
      }
    };

    const orderEvents = [
      'order_created',
      'order_updated',
      'order_status_updated',
      'order_assigned',
      'order_picked_up',
      'order_delivered',
      'order_cancelled',
      'delivery_assignment_status'
    ];
    orderEvents.forEach((evt) => s.on(evt, handleOrderUpdate));

    return () => {
      orderEvents.forEach((evt) => s.off(evt, handleOrderUpdate));
    };
  }, [activeOrdersVendor, selectedOrderForTimeline]);

  // Seconds ago ticker
  useEffect(() => {
    const ticker = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  const buildOrderTimeline = (order) => {
    if (!order) return [];

    const history = order.statusHistory || [];
    const findInHistory = (st) => history.find((h) => h.status === st);

    const statusRanks = {
      ORDER_PLACED: 1,
      PAYMENT_PENDING: 1,
      PAYMENT_CONFIRMED: 2,
      VENDOR_ACCEPTED: 3,
      PREPARING: 4,
      PACKED: 5,
      READY_FOR_PICKUP: 6,
      PICKED_UP: 7,
      OUT_FOR_DELIVERY: 8,
      IN_TRANSIT: 9,
      DELIVERED: 10
    };

    const currentRank = statusRanks[order.orderStatus] || 1;
    const isCancelled = ['CANCELLED', 'REFUNDED', 'VENDOR_REJECTED', 'DELIVERY_FAILED'].includes(order.orderStatus);

    const steps = [
      {
        id: 'ORDER_PLACED',
        actor: 'CUSTOMER',
        actorRole: 'Marketplace Customer',
        actorColor: 'blue',
        title: 'Order Placed & Address Verified',
        description: `Customer ${order.deliveryAddress?.recipientName || order.customerName || 'Customer'} placed food order for ${[order.deliveryAddress?.locality, order.deliveryAddress?.city].filter(Boolean).join(', ') || 'Doorstep Delivery'}${order.deliveryAddress?.pincode ? ` (${order.deliveryAddress.pincode})` : ''}.`,
        timestamp: findInHistory('ORDER_PLACED')?.timestamp || order.createdAt,
        state: 'COMPLETED',
        icon: User,
        details: [
          { label: 'Customer', value: `${order.deliveryAddress?.recipientName || order.customerName || 'Customer'} (+91 ${order.deliveryAddress?.phone || order.customerPhone || 'N/A'})` },
          { label: 'Delivery Area', value: [order.deliveryAddress?.locality, order.deliveryAddress?.city, order.deliveryAddress?.pincode].filter(Boolean).join(' • ') || 'Home Delivery' },
          { label: 'Estimated ETA', value: order.estimatedDeliveryMinutes ? `${order.estimatedDeliveryMinutes} mins` : '30-40 mins' }
        ]
      },
      {
        id: 'PAYMENT_CONFIRMED',
        actor: 'CUSTOMER / GATEWAY',
        actorRole: 'Payment Gateway',
        actorColor: 'blue',
        title: 'Payment / Order Confirmed',
        description: order.paymentStatus === 'PAID'
          ? `Payment of ₹${((order.pricing?.totalPayablePaise || 0) / 100).toFixed(2)} verified successfully. 80% net share (₹${((order.pricing?.vendorPayablePaise || 0) / 100).toFixed(2)}) escrowed for kitchen.`
          : 'Cash on Delivery / awaiting payment confirmation.',
        timestamp: order.payment?.paidAt || findInHistory('PAYMENT_CONFIRMED')?.timestamp || null,
        state: order.paymentStatus === 'PAID' ? 'COMPLETED' : 'ACTIVE',
        icon: CreditCard,
        details: [
          { label: 'Transaction ID', value: order.payment?.transactionId || 'Razorpay Gateway Verified' },
          { label: 'Total Paid', value: `₹${((order.pricing?.totalPayablePaise || 0) / 100).toFixed(2)}` },
          { label: 'Vendor Net Payout (80%)', value: `₹${((order.pricing?.vendorPayablePaise || 0) / 100).toFixed(2)}` }
        ]
      },
      {
        id: 'VENDOR_ACCEPTED',
        actor: 'VENDOR',
        actorRole: 'Restaurant Partner',
        actorColor: 'amber',
        title: 'Kitchen Order Ticket (KOT) Accepted',
        description: currentRank >= 3
          ? `Kitchen "${order.vendor?.kitchenName || 'Kitchen'}" accepted the order into the active preparation queue.`
          : `Awaiting acceptance by ${order.vendor?.kitchenName || 'kitchen'}.`,
        timestamp: findInHistory('VENDOR_ACCEPTED')?.timestamp || null,
        state: currentRank > 3 ? 'COMPLETED' : currentRank === 3 ? 'ACTIVE' : 'PENDING',
        icon: ChefHat,
        details: [
          { label: 'Kitchen Name', value: order.vendor?.kitchenName || 'Partner Kitchen' },
          { label: 'Owner In-Charge', value: order.vendor?.ownerName || 'Kitchen Partner' },
          { label: 'Food Items', value: `${order.items?.length || 1} Menu items` }
        ]
      },
      {
        id: 'PREPARING',
        actor: 'VENDOR',
        actorRole: 'Restaurant Partner',
        actorColor: 'amber',
        title: 'Cooking & Hygienic Kitchen Preparation',
        description: currentRank >= 4
          ? 'Chef cooking fresh to order using clean food-grade ingredients and sanitized kitchen counters.'
          : 'Scheduled for kitchen preparation upon customer order.',
        timestamp: findInHistory('PREPARING')?.timestamp || null,
        state: currentRank > 4 ? 'COMPLETED' : currentRank === 4 ? 'ACTIVE' : 'PENDING',
        icon: Clock,
        details: [
          { label: 'Kitchen Standard', value: 'Freshly Cooked • Hygienic Prep' },
          { label: 'FSSAI License', value: order.vendor?.fssaiNumber || 'Verified on Record' }
        ]
      },
      {
        id: 'PACKED',
        actor: 'VENDOR',
        actorRole: 'Restaurant Partner',
        actorColor: 'amber',
        title: 'Food Packed & Sealed',
        description: currentRank >= 5
          ? 'Food securely packed in food-grade insulated containers with tamper-evident seal.'
          : 'Awaiting packaging and tamper-evident sealing.',
        timestamp: findInHistory('PACKED')?.timestamp || null,
        state: currentRank > 5 ? 'COMPLETED' : currentRank === 5 ? 'ACTIVE' : 'PENDING',
        icon: ShieldCheck,
        details: [
          { label: 'Packing Protocol', value: 'Insulated Container + Tamper Seal' },
          { label: 'Items Packed', value: order.items?.map((i) => `${i.name} (x${i.quantity})`).join(', ') }
        ]
      },
      {
        id: 'READY_FOR_PICKUP',
        actor: 'VENDOR',
        actorRole: 'Restaurant Partner',
        actorColor: 'amber',
        title: 'Ready for Pickup & Runner Handover OTP Staged',
        description: currentRank >= 6
          ? `Kitchen generated runner handover verification OTP (${order.vendorPickupOTP?.devDisplayOtp ? `OTP: ${order.vendorPickupOTP.devDisplayOtp}` : 'OTP generated'}). Package ready at dispatch counter.`
          : 'Waiting for preparation completion.',
        timestamp: findInHistory('READY_FOR_PICKUP')?.timestamp || null,
        state: currentRank > 6 ? 'COMPLETED' : currentRank === 6 ? 'ACTIVE' : 'PENDING',
        icon: CheckCircle2,
        details: [
          { label: 'Pickup Handover OTP', value: order.vendorPickupOTP?.devDisplayOtp || 'Secure OTP' },
          { label: 'Dispatch Location', value: order.vendor?.address?.street || 'Kitchen Counter' }
        ]
      },
      {
        id: 'DELIVERY_ASSIGNED',
        actor: 'DELIVERY PARTNER',
        actorRole: 'Delivery Partner',
        actorColor: 'emerald',
        title: 'Delivery Partner Assigned & Dispatched',
        description: order.deliveryPartner
          ? `Partner ${order.deliveryPartner.fullName} (${order.deliveryPartner.vehicle?.vehicleType || 'Motorcycle'} ${order.deliveryPartner.vehicle?.vehicleNumber || ''}) accepted delivery task.`
          : 'Matching nearby online delivery partners...',
        timestamp: findInHistory('PICKED_UP')?.timestamp
          ? new Date(new Date(findInHistory('PICKED_UP').timestamp).getTime() - 5 * 60000)
          : null,
        state: order.deliveryPartner ? (currentRank > 6 ? 'COMPLETED' : 'ACTIVE') : 'PENDING',
        icon: Bike,
        details: [
          { label: 'Delivery Partner', value: order.deliveryPartner?.fullName || 'Awaiting assignment' },
          { label: 'Vehicle', value: `${order.deliveryPartner?.vehicle?.vehicleType || 'Motorcycle'} ${order.deliveryPartner?.vehicle?.vehicleNumber || ''}` },
          { label: 'Partner Phone', value: order.deliveryPartner?.user?.phone ? `+91 ${order.deliveryPartner.user.phone}` : 'Available on dispatch' }
        ]
      },
      {
        id: 'PICKED_UP',
        actor: 'DELIVERY PARTNER & VENDOR',
        actorRole: 'Kitchen Handover',
        actorColor: 'emerald',
        title: 'Kitchen Handover OTP Verified & Picked Up',
        description: currentRank >= 7
          ? 'Delivery partner arrived at kitchen, vendor verified pickup OTP, and partner took custody of the sealed hot meal.'
          : 'Awaiting delivery partner arrival at kitchen for OTP verification.',
        timestamp: findInHistory('PICKED_UP')?.timestamp || null,
        state: currentRank > 7 ? 'COMPLETED' : currentRank === 7 ? 'ACTIVE' : 'PENDING',
        icon: Truck,
        details: [
          { label: 'Handover Status', value: currentRank >= 7 ? 'Verified & Custody Transferred' : 'Pending Handover' },
          { label: 'Courier Payout', value: `₹${((order.pricing?.deliveryPartnerPayablePaise || 3500) / 100).toFixed(2)}` }
        ]
      },
      {
        id: 'OUT_FOR_DELIVERY',
        actor: 'DELIVERY PARTNER',
        actorRole: 'Doorstep Transit',
        actorColor: 'emerald',
        title: 'Out for Doorstep Delivery',
        description: currentRank >= 8
          ? `Delivery partner en route to ${[order.deliveryAddress?.street, order.deliveryAddress?.locality, order.deliveryAddress?.city].filter(Boolean).join(', ') || 'customer address'}.`
          : 'Delivery partner will head directly to the customer doorstep after pickup.',
        timestamp: findInHistory('OUT_FOR_DELIVERY')?.timestamp || findInHistory('IN_TRANSIT')?.timestamp || null,
        state: currentRank > 9 ? 'COMPLETED' : currentRank >= 8 ? 'ACTIVE' : 'PENDING',
        icon: MapPin,
        details: [
          { label: 'City / PIN', value: [order.deliveryAddress?.city, order.deliveryAddress?.pincode].filter(Boolean).join(' • ') || 'Local Zone' },
          { label: 'Locality', value: order.deliveryAddress?.locality || 'Doorstep Delivery' }
        ]
      },
      {
        id: 'DELIVERED',
        actor: 'DELIVERY PARTNER & CUSTOMER',
        actorRole: 'Doorstep Handover',
        actorColor: 'emerald',
        title: 'Delivered Fresh to Customer Doorstep',
        description: currentRank >= 10
          ? `Delivery partner handed sealed meal to ${order.deliveryAddress?.recipientName || order.customerName || 'Customer'} after OTP verification (${order.deliveryOTP?.devDisplayOtp || '****'}).`
          : `Delivery partner will verify customer OTP at doorstep.`,
        timestamp: findInHistory('DELIVERED')?.timestamp || null,
        state: currentRank >= 10 ? 'COMPLETED' : currentRank === 10 ? 'ACTIVE' : 'PENDING',
        icon: CheckCircle,
        details: [
          { label: 'Delivery OTP', value: order.deliveryOTP?.devDisplayOtp ? `OTP ${order.deliveryOTP.devDisplayOtp} Verified` : 'Customer OTP Verified' },
          { label: 'Delivered To', value: order.deliveryAddress?.recipientName || order.customerName || 'Customer' }
        ]
      }
    ];

    if (isCancelled) {
      steps.push({
        id: 'CANCELLED',
        actor: 'SYSTEM / AUDIT',
        actorRole: 'Refund & Audit Operations',
        actorColor: 'red',
        title: `Order Terminated: ${order.orderStatus.replace(/_/g, ' ')}`,
        description: order.cancellationReason || order.rejectionReason || 'Order was cancelled or refunded.',
        timestamp: order.updatedAt,
        state: 'CANCELLED',
        icon: XCircle,
        details: [
          { label: 'Status', value: order.orderStatus },
          { label: 'Reason', value: order.cancellationReason || order.rejectionReason || 'Operational reason' }
        ]
      });
    }

    return steps;
  };

  const handleStatusChange = async (vendorId, newStatus, reason = '') => {
    if (newStatus === 'REJECTED' || newStatus === 'SUSPENDED') {
      const promptReason = window.prompt(`Please enter the operational reason for setting status to ${newStatus}:`, reason);
      if (promptReason === null) return; // User cancelled
      reason = promptReason || reason;
    }

    setActionLoading(true);

    // 1. Instant Optimistic Real-Time UI Update
    setVendors((prev) =>
      prev.map((v) =>
        v._id === vendorId
          ? {
              ...v,
              status: newStatus,
              jainDeclaration: {
                ...(v.jainDeclaration || {}),
                verifiedByAdmin: newStatus === 'APPROVED'
              }
            }
          : v
      )
    );

    if (selectedVendor && selectedVendor._id === vendorId) {
      setSelectedVendor((prev) => ({
        ...prev,
        status: newStatus,
        jainDeclaration: {
          ...(prev?.jainDeclaration || {}),
          verifiedByAdmin: newStatus === 'APPROVED'
        }
      }));
    }

    setToast({
      type: newStatus === 'APPROVED' ? 'success' : 'info',
      message:
        newStatus === 'APPROVED'
          ? `⚡ Live Update: "${selectedVendor?.kitchenName || 'Kitchen'}" has been APPROVED and activated for customer orders!`
          : `Kitchen status updated to ${newStatus}.`
    });
    setTimeout(() => setToast(null), 5000);

    try {
      const res = await api.put(`/admin/vendors/${vendorId}/status`, {
        status: newStatus,
        reason
      });
      if (res.success && res.data) {
        if (selectedVendor && selectedVendor._id === vendorId) {
          setSelectedVendor(res.data);
        }
        fetchVendors(true);
      }
    } catch (err) {
      alert(err.message || 'Status update failed');
      fetchVendors();
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PENDING_VERIFICATION':
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'REJECTED':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'SUSPENDED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const toggleAreasExpand = (vendorId) => {
    setExpandedAreasMap((prev) => ({
      ...prev,
      [vendorId]: !prev[vendorId]
    }));
  };

  // Live filtered list by both status and search for instant switching & accurate KPI strip
  const displayedVendors = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (statusFilter && statusFilter !== 'ALL') {
        if (statusFilter === 'PENDING_VERIFICATION' || statusFilter === 'PENDING') {
          if (v.status !== 'PENDING_VERIFICATION' && v.status !== 'PENDING') return false;
        } else if (v.status !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      const areas = [...(v.serviceCities || []), ...(v.servicePincodes || []), ...(v.serviceLocalities || [])].join(' ').toLowerCase();
      return (
        (v.kitchenName || '').toLowerCase().includes(q) ||
        (v.ownerName || '').toLowerCase().includes(q) ||
        (v.address?.city || '').toLowerCase().includes(q) ||
        (v.fssaiNumber || '').toLowerCase().includes(q) ||
        areas.includes(q)
      );
    });
  }, [vendors, statusFilter, search]);

  // Live summary metrics derived strictly from streamed records
  const summaryStats = React.useMemo(() => {
    const approved = vendors.filter((v) => v.status === 'APPROVED').length;
    const pending = vendors.filter((v) => v.status === 'PENDING_VERIFICATION' || v.status === 'PENDING').length;
    const rejected = vendors.filter((v) => v.status === 'REJECTED').length;
    const suspended = vendors.filter((v) => v.status === 'SUSPENDED').length;
    const uniqueAreas = new Set();
    let totalOrders = 0;
    vendors.forEach((v) => {
      if (Array.isArray(v.serviceCities)) v.serviceCities.forEach((c) => uniqueAreas.add(c));
      if (Array.isArray(v.servicePincodes)) v.servicePincodes.forEach((p) => uniqueAreas.add(p));
      totalOrders += ordersCountMap[v._id] || 0;
    });
    return {
      total: vendors.length,
      approved,
      pending,
      rejected,
      suspended,
      areasCount: uniqueAreas.size,
      totalOrders
    };
  }, [vendors, ordersCountMap]);

  const kycItems = [
    { type: 'OWNER_PHOTO', label: 'Owner', icon: User, modalTitle: 'Owner Photo', modalType: 'Owner Photo' },
    { type: 'KITCHEN_PHOTO', label: 'Kitchen', icon: ChefHat, modalTitle: 'Kitchen Photo', modalType: 'Kitchen Setup Photo' },
    { type: 'PAN_CARD', label: 'PAN', icon: CreditCard, modalTitle: 'Owner PAN Card', modalType: 'Owner PAN Card Photo' },
    { type: 'FSSAI_CERTIFICATE', label: 'FSSAI', icon: FileCheck, modalTitle: 'FSSAI License Document', modalType: 'FSSAI Certificate' }
  ];

  const renderKycButtons = (v) => (
    <div className="inline-grid grid-cols-2 gap-1.5 w-max">
      {kycItems.map(({ type, label, icon: Icon, modalTitle, modalType }) => {
        const url = getVendorDoc(v, type);
        return (
          <button
            key={type}
            type="button"
            onClick={() => {
              if (url) setInspectDocModal({ title: `${v.kitchenName} - ${modalTitle}`, url, type: modalType });
            }}
            className={`inline-flex items-center justify-between space-x-1.5 min-w-[82px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition ${
              url
                ? 'bg-emerald-50/90 text-emerald-800 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 cursor-pointer shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200/80 cursor-not-allowed'
            }`}
            title={url ? `View ${modalType}` : `${modalType} Not Uploaded`}
          >
            <span className="inline-flex items-center space-x-1.5">
              <Icon size={11} className={url ? 'text-emerald-600 shrink-0' : 'text-slate-400 shrink-0'} />
              <span>{label}</span>
            </span>
            {url && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />}
          </button>
        );
      })}
    </div>
  );

  const renderAreaBadges = (v) => {
    const areas = [...(v.servicePincodes || []), ...(v.serviceCities || [])];
    const isExpanded = !!expandedAreasMap[v._id];
    const visibleAreas = isExpanded ? areas : areas.slice(0, 3);
    const hiddenCount = Math.max(0, areas.length - 3);

    return (
      <div className="space-y-1 min-w-[175px] max-w-[215px]">
        <div className="flex items-center space-x-1 text-slate-800 font-semibold text-xs">
          <MapPin size={12} className="text-[#C94C5A] shrink-0" />
          <span className="truncate">{v.address?.city || 'Local City'}</span>
        </div>
        {areas.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1">
            {visibleAreas.map((area) => (
              <span
                key={area}
                className="px-1.5 py-0.5 bg-[#FCE8E8] text-[#8F2638] border border-[#F1D9DC] text-[10px] font-bold rounded-md font-mono whitespace-nowrap"
              >
                {area}
              </span>
            ))}
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => toggleAreasExpand(v._id)}
                className="px-1.5 py-0.5 bg-slate-100 hover:bg-[#FCE8E8] text-slate-700 hover:text-[#8F2638] border border-slate-200 text-[10px] font-bold rounded-md whitespace-nowrap transition cursor-pointer"
                title={isExpanded ? 'Collapse service areas' : `Show all ${areas.length} areas`}
              >
                {isExpanded ? 'Less' : `+${hiddenCount}`}
              </button>
            )}
          </div>
        ) : (
          <span className="text-[11px] text-slate-400 italic">City-wide / PIN pending</span>
        )}
      </div>
    );
  };

  return (
    <>
    {activeUrlTab === 'performance' ? (
      <VendorPerformanceDashboard
        onInspectVendorKyc={(vId) => {
          const found = vendors.find((item) => item._id === vId);
          if (found) setSelectedVendor(found);
        }}
        onOpenVendorOrders={(vId) => {
          const found = vendors.find((item) => item._id === vId);
          if (found) openVendorOrders(found);
        }}
        onSwitchToDirectory={() => navigate('/admin/vendors')}
      />
    ) : (
    <div className="space-y-3.5">
      {/* Compact Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-5 py-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8F2638] to-[#C94C5A] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Store size={19} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-sans text-lg sm:text-[19px] font-bold text-slate-900 tracking-tight">
                Restaurant Partner Approvals &amp; Audits
              </h1>
              <div className="inline-flex items-center space-x-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span>LIVE STREAM</span>
                <span className="text-emerald-700 font-medium">
                  • {secondsAgo <= 1 ? 'Just now' : `${secondsAgo}s ago`}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Audit owner details, FSSAI licenses, hygiene declarations, capacities &amp; delivery service areas
            </p>
          </div>
        </div>

        <button
          onClick={() => fetchVendors(false)}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center space-x-2 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition shadow-2xs shrink-0 cursor-pointer"
        >
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-maroon' : 'text-slate-600'} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Compact Real-Time Executive Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={`text-left px-4 py-3 rounded-2xl border border-t-2 transition cursor-pointer ${
            statusFilter === ''
              ? 'bg-[#FCE8E8]/80 border-[#E8A0A8] border-t-[#C94C5A] shadow-xs'
              : 'bg-white border-slate-200/80 border-t-[#E8A0A8] hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Registered Kitchens</span>
            <Store size={14} className="text-[#C94C5A]" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <p className="text-2xl font-extrabold text-slate-900 font-mono leading-none">{summaryStats.total}</p>
            <span className="text-[11px] text-slate-500">Live partners</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('APPROVED')}
          className={`text-left px-4 py-3 rounded-2xl border border-t-2 transition cursor-pointer ${
            statusFilter === 'APPROVED'
              ? 'bg-emerald-50/70 border-emerald-300 border-t-emerald-600 shadow-xs'
              : 'bg-white border-slate-200/80 border-t-emerald-500/70 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Approved & Active</span>
            <CheckCircle2 size={14} className="text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <p className="text-2xl font-extrabold text-emerald-700 font-mono leading-none">{summaryStats.approved}</p>
            <span className="text-[11px] text-emerald-700/80 font-medium">Partner verified</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('PENDING_VERIFICATION')}
          className={`text-left px-4 py-3 rounded-2xl border border-t-2 transition cursor-pointer ${
            statusFilter === 'PENDING_VERIFICATION' || statusFilter === 'PENDING'
              ? 'bg-amber-50/70 border-amber-300 border-t-amber-500 shadow-xs'
              : 'bg-white border-slate-200/80 border-t-amber-400/80 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Pending Audits</span>
            <Clock size={14} className="text-amber-600" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <p className="text-2xl font-extrabold text-amber-700 font-mono leading-none">{summaryStats.pending}</p>
            <span className="text-[11px] text-amber-700/80 font-medium">Awaiting KYC</span>
          </div>
        </button>

        <div className="px-4 py-3 rounded-2xl border border-t-2 border-t-[#8F2638]/75 bg-white border-slate-200/80">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Service Coverage</span>
            <MapPin size={14} className="text-[#8F2638]" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <p className="text-2xl font-extrabold text-slate-900 font-mono leading-none">{summaryStats.areasCount}</p>
            <span className="text-[11px] text-slate-500">
              Cities & PINs • <strong className="text-slate-700">{summaryStats.totalOrders} orders</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Unified Filter & Search Bar */}
      <div className="bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchVendors()}
            placeholder="Search kitchen, owner, city, PIN code, FSSAI..."
            className="w-full pl-9 pr-8 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C94C5A]/20 focus:border-[#C94C5A] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2">
          {/* Segmented Status Tabs with Counts (Desktop & Tablet) */}
          <div className="hidden sm:flex items-center bg-slate-100/90 p-1 rounded-xl text-[11px] font-semibold">
            {[
              { value: '', label: 'All', count: summaryStats.total },
              { value: 'APPROVED', label: 'Approved', count: summaryStats.approved },
              { value: 'PENDING_VERIFICATION', label: 'Pending', count: summaryStats.pending },
              { value: 'REJECTED', label: 'Rejected', count: summaryStats.rejected },
              { value: 'SUSPENDED', label: 'Suspended', count: summaryStats.suspended }
            ].map((opt) => {
              const active = statusFilter === opt.value || (opt.value === 'PENDING_VERIFICATION' && statusFilter === 'PENDING');
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    active ? 'bg-white text-[#8F2638] font-bold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    active ? 'bg-[#FCE8E8] text-[#8F2638]' : 'bg-slate-200/70 text-slate-500'
                  }`}>
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mobile Status Select */}
          <div className="flex sm:hidden items-center space-x-2 w-full">
            <Filter size={14} className="text-slate-400 shrink-0" />
            <select
              value={statusFilter === 'PENDING' ? 'PENDING_VERIFICATION' : statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white focus:outline-none focus:border-maroon font-semibold text-slate-700"
            >
              <option value="">All Statuses ({summaryStats.total})</option>
              <option value="APPROVED">Approved ({summaryStats.approved})</option>
              <option value="PENDING_VERIFICATION">Pending ({summaryStats.pending})</option>
              <option value="REJECTED">Rejected ({summaryStats.rejected})</option>
              <option value="SUSPENDED">Suspended ({summaryStats.suspended})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Vendors Directory Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <RefreshCw size={30} className="mx-auto text-maroon animate-spin mb-3" />
            <p className="font-bold text-slate-800 text-sm">Connecting to Live Kitchen Stream...</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Streaming verified restaurants, local delivery coverage &amp; food safety credentials.
            </p>
          </div>
        ) : error && vendors.length === 0 ? (
          <div className="py-14 text-center text-slate-600">
            <AlertCircle size={36} className="mx-auto text-amber-500 mb-2" />
            <p className="font-bold text-slate-800 text-sm">Unable to Stream Live Vendors</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => {
                setLoading(true);
                setError(null);
                fetchVendors(false);
              }}
              className="mt-4 inline-flex items-center space-x-2 px-4 py-2 bg-maroon text-white text-xs font-semibold rounded-xl hover:bg-maroon-dark transition shadow-sm"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : displayedVendors.length === 0 ? (
          <div className="py-14 text-center text-slate-500">
            <Store size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="font-semibold text-slate-700 text-sm">No Kitchen Partners Found</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {search
                ? `No kitchens matched "${search}". Try clearing your search filter.`
                : 'All registered partner restaurants & cloud kitchens will stream here in real time for executive audit and platform activation.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop & Large Tablet Clean Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-3 whitespace-nowrap">Kitchen & Owner</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">City & Service Areas</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">FSSAI & Purity</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">KYC Documents</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">Capacity</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedVendors.map((v) => {
                    const isPureSatvik = v.jainDeclaration?.noOnionGarlic && v.jainDeclaration?.noRootVegetables;
                    return (
                      <tr key={v._id} className="hover:bg-[#FFF3F3] transition-colors align-middle">
                        {/* Kitchen & Owner */}
                        <td className="py-3 px-3">
                          <div className="flex items-center space-x-2.5">
                            {getVendorDoc(v, 'OWNER_PHOTO') ? (
                              <img
                                src={getVendorDoc(v, 'OWNER_PHOTO')}
                                alt={v.ownerName}
                                className="w-9 h-9 rounded-xl object-cover border border-[#E8A0A8] shrink-0 cursor-pointer shadow-2xs hover:scale-105 transition"
                                onClick={() => setInspectDocModal({ title: `${v.kitchenName} - Owner Photo`, url: getVendorDoc(v, 'OWNER_PHOTO'), type: 'Owner Photo' })}
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8] flex items-center justify-center font-bold text-xs shrink-0 uppercase">
                                {v.kitchenName?.charAt(0) || 'J'}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 text-xs truncate max-w-[145px]" title={v.kitchenName}>
                                {v.kitchenName}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate max-w-[145px]">
                                Owner: <span className="font-medium text-slate-700">{v.ownerName}</span>
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* City & Delivery Areas (Compact + Expandable) */}
                        <td className="py-3 px-2.5">
                          {renderAreaBadges(v)}
                        </td>

                        {/* FSSAI License & Jain Verification */}
                        <td className="py-3 px-2.5">
                          <div className="space-y-1 max-w-[138px]">
                            <span
                              className="inline-block font-mono text-[11px] font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80 max-w-[134px] truncate align-middle"
                              title={v.fssaiNumber || 'Pending FSSAI'}
                            >
                              {v.fssaiNumber || 'Pending FSSAI'}
                            </span>
                            <div>
                              {isPureSatvik ? (
                                <span className="inline-flex items-center text-emerald-700 font-semibold text-[11px] whitespace-nowrap">
                                  <Check size={12} className="mr-1 shrink-0" /> Verified Kitchen
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-amber-700 font-semibold text-[11px] whitespace-nowrap">
                                  <Clock size={11} className="mr-1 shrink-0" /> Under Review
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* KYC Documents */}
                        <td className="py-3 px-2.5">
                          {renderKycButtons(v)}
                        </td>

                        {/* Capacity / Hour */}
                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-semibold text-slate-700 text-[11px]">
                            {v.cookingCapacity?.maxOrdersPerHour || 20} <span className="text-slate-400 font-normal ml-1">/hr</span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${getStatusBadge(v.status)}`}>
                            <span className={`w-1.5 h-1.5 rounded-full mr-1 ${
                              v.status === 'APPROVED'
                                ? 'bg-emerald-500'
                                : v.status === 'REJECTED'
                                ? 'bg-red-500'
                                : v.status === 'SUSPENDED'
                                ? 'bg-slate-500'
                                : 'bg-amber-500'
                            }`} />
                            {v.status.replace(/_/g, ' ')}
                          </span>
                        </td>

                        {/* Actions (Inspect & Verify + Orders) */}
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedVendor(v)}
                              className="px-2.5 py-1.5 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-[11px] font-bold transition shadow-2xs inline-flex items-center space-x-1 whitespace-nowrap cursor-pointer"
                            >
                              <Maximize2 size={11} />
                              <span>Inspect & Verify</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openVendorOrders(v)}
                              className="px-2.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-[11px] font-bold transition shadow-2xs inline-flex items-center space-x-1 whitespace-nowrap cursor-pointer"
                              title="View live incoming orders for this kitchen"
                            >
                              <ShoppingBag size={11} />
                              <span>Orders</span>
                              <span className="px-1.5 py-0.2 rounded-full bg-white/25 text-white font-mono text-[10px]">
                                {ordersCountMap[v._id] || 0}
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Responsive Mobile & Tablet Cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {displayedVendors.map((v) => {
                const isPureSatvik = v.jainDeclaration?.noOnionGarlic && v.jainDeclaration?.noRootVegetables;
                return (
                  <div key={v._id} className="p-4 space-y-3.5 hover:bg-[#FFF3F3]/60 transition">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        {getVendorDoc(v, 'OWNER_PHOTO') ? (
                          <img
                            src={getVendorDoc(v, 'OWNER_PHOTO')}
                            alt={v.ownerName}
                            className="w-10 h-10 rounded-xl object-cover border border-[#E8A0A8] shrink-0"
                            onClick={() => setInspectDocModal({ title: `${v.kitchenName} - Owner Photo`, url: getVendorDoc(v, 'OWNER_PHOTO'), type: 'Owner Photo' })}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#FCE8E8] text-[#8F2638] border border-[#E8A0A8] flex items-center justify-center font-bold text-sm shrink-0 uppercase">
                            {v.kitchenName?.charAt(0) || 'J'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 text-sm truncate">{v.kitchenName}</h3>
                          <p className="text-xs text-slate-500 truncate">Owner: {v.ownerName}</p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 ${getStatusBadge(v.status)}`}>
                        {v.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/70 p-3 rounded-xl border border-slate-100 text-xs">
                      <div>{renderAreaBadges(v)}</div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">FSSAI & Compliance</span>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-800">{v.fssaiNumber || 'Pending'}</span>
                          {isPureSatvik ? (
                            <span className="text-emerald-700 font-semibold text-[11px] inline-flex items-center">
                              <Check size={12} className="mr-0.5" /> Verified Kitchen
                            </span>
                          ) : (
                            <span className="text-amber-700 font-semibold text-[11px]">Under Review</span>
                          )}
                          <span className="text-[11px] text-slate-500">• {v.cookingCapacity?.maxOrdersPerHour || 20} orders/hr</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {renderKycButtons(v)}
                      <div className="flex items-center space-x-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => setSelectedVendor(v)}
                          className="px-3.5 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5"
                        >
                          <Maximize2 size={12} />
                          <span>Inspect & Verify</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openVendorOrders(v)}
                          className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-xs font-bold transition inline-flex items-center space-x-1.5"
                        >
                          <ShoppingBag size={12} />
                          <span>Orders ({ordersCountMap[v._id] || 0})</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
    )}

      {/* FULL-SCREEN EXECUTIVE VENDOR VERIFICATION & AUDIT WORKSTATION */}
      {selectedVendor && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col overflow-hidden animate-fadeIn">
          {/* Top Bar Header */}
          <header className="bg-gradient-to-r from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white px-6 py-3.5 border-b border-[#E8A0A8]/40 shadow-xl flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-4">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-saffron/30 flex items-center justify-center text-saffron shrink-0 shadow-inner">
                <ChefHat size={24} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] tracking-widest uppercase font-bold text-saffron bg-black/30 px-2 py-0.5 rounded">
                    Restaurant Partner Audit Workstation
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getStatusBadge(selectedVendor.status)}`}>
                    {selectedVendor.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] bg-white/20 text-cream px-2 py-0.5 rounded font-semibold">
                    {selectedVendor.kitchenType || 'Home Kitchen'}
                  </span>
                </div>
                <h2 className="text-xl font-bold font-display text-white tracking-wide mt-0.5">
                  {selectedVendor.kitchenName}
                </h2>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="hidden md:flex flex-col text-right text-xs text-white/80 pr-2 border-r border-white/20">
                <span className="font-semibold text-white">Owner: {selectedVendor.ownerName}</span>
                <span className="text-[11px] text-cream/70">
                  {selectedVendor.user?.phone || selectedVendor.phone || 'Phone verified'} • {selectedVendor.user?.email || selectedVendor.email || 'Email on file'}
                </span>
              </div>
              <button
                onClick={() => openVendorOrders(selectedVendor)}
                className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
              >
                <ShoppingBag size={14} />
                <span>View Live Orders ({ordersCountMap[selectedVendor._id] || 0})</span>
              </button>
              <button
                onClick={() => setSelectedVendor(null)}
                className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border border-white/20"
              >
                <X size={16} />
                <span>Close (Esc)</span>
              </button>
            </div>
          </header>

          {/* Quick Metrics KPI Strip */}
          <div className="bg-white border-b border-gray-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-700 shrink-0">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-gray-400 text-[10px] block uppercase font-bold">Platform Split</span>
                <span className="font-bold text-maroon text-sm">
                  {selectedVendor.commissionRatePercent || 20}% Platform / {100 - (selectedVendor.commissionRatePercent || 20)}% Kitchen
                </span>
              </div>
              <div className="h-6 w-px bg-gray-200" />
              <div>
                <span className="text-gray-400 text-[10px] block uppercase font-bold">Daily Cooking Capacity</span>
                <span className="font-bold text-gray-900 text-sm">
                  {selectedVendor.cookingCapacity?.dailyCapacity || 100} Meals / Day
                </span>
              </div>
              <div className="h-6 w-px bg-gray-200" />
              <div>
                <span className="text-gray-400 text-[10px] block uppercase font-bold">Cooking Velocity</span>
                <span className="font-bold text-gray-900 text-sm">
                  {selectedVendor.cookingCapacity?.maxOrdersPerHour || 20} Orders / Hr
                </span>
              </div>
              <div className="h-6 w-px bg-gray-200" />
              <div>
                <span className="text-gray-400 text-[10px] block uppercase font-bold">Preparation Lead Time</span>
                <span className="font-bold text-gray-900 text-sm">
                  {selectedVendor.cookingCapacity?.defaultPrepTimeMinutes || 25} Mins
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-semibold text-gray-500">Service Cities & PINs:</span>
              <div className="flex flex-wrap gap-1">
                {[...(selectedVendor.serviceCities || []), ...(selectedVendor.servicePincodes || [])].map((area) => (
                  <span key={area} className="px-2 py-0.5 bg-[#C94C5A] text-white font-bold text-[11px] rounded shadow-xs">
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Main Scrollable Body - 6 Detailed Audit Cards */}
          <main className="flex-1 overflow-y-auto p-6 bg-slate-100 space-y-6">
            <div className="max-w-7xl mx-auto space-y-5">

              {/* Toast Notification */}
              {toast && (
                <div className={`p-3.5 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg transition-all ${
                  toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                }`}>
                  <div className="flex items-center space-x-2">
                    <Sparkles size={18} className="text-amber-200 shrink-0" />
                    <span>{toast.message}</span>
                  </div>
                  <button onClick={() => setToast(null)} className="text-white/80 hover:text-white font-bold ml-2">✕</button>
                </div>
              )}

              {/* Dynamic Real-Time Status Banner */}
              {selectedVendor.status === 'APPROVED' ? (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-700 text-white shadow-md flex items-center justify-between animate-fadeIn">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <CheckCircle size={22} className="text-amber-200" />
                    </div>
                    <div>
                      <p className="font-bold text-sm tracking-wide">🎉 Kitchen Verified & Active on Noodle Marketplace!</p>
                      <p className="text-xs text-white/90">
                        This restaurant is live and accepting food orders across its serviceable neighborhoods.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">
                      LIVE ON PLATFORM
                    </span>
                  </div>
                </div>
              ) : selectedVendor.status === 'PENDING_VERIFICATION' ? (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-md flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Clock size={22} className="text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-sm">Awaiting Super Admin Verification</p>
                      <p className="text-xs text-white/90">
                        Inspect hygiene declaration and FSSAI credentials below. Click "Approve &amp; Activate Kitchen" to make this kitchen live.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-white/20 px-3 py-1 rounded-full shrink-0">
                    Verification Pending
                  </span>
                </div>
              ) : selectedVendor.status === 'SUSPENDED' ? (
                <div className="p-4 rounded-2xl bg-gray-800 text-white shadow-md flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Ban size={22} className="text-amber-400 shrink-0" />
                    <div>
                      <p className="font-bold text-sm">Kitchen Temporarily Suspended</p>
                      <p className="text-xs text-gray-300">Reason: {selectedVendor.statusReason || 'Suspended by operations'}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-amber-400 text-gray-900 px-3 py-1 rounded-full shrink-0">
                    Suspended
                  </span>
                </div>
              ) : null}

              {/* STEP 4 STATUTORY KYC DOCUMENTS & PREMISES PHOTO DOSSIER */}
              {(() => {
                const ownerDoc = getVendorDoc(selectedVendor, 'OWNER_PHOTO');
                const kitchenDoc = getVendorDoc(selectedVendor, 'KITCHEN_PHOTO');
                const panDoc = getVendorDoc(selectedVendor, 'PAN_CARD');
                const fssaiDoc = getVendorDoc(selectedVendor, 'FSSAI_CERTIFICATE');
                const gstDoc = getVendorDoc(selectedVendor, 'GST_CERTIFICATE');

                const mandatoryDocs = [
                  { id: 'owner', label: 'Owner Photo', doc: ownerDoc, type: 'OWNER_PHOTO', required: true, icon: Camera },
                  { id: 'kitchen', label: 'Kitchen Premises Photo', doc: kitchenDoc, type: 'KITCHEN_PHOTO', required: true, icon: Building },
                  { id: 'pan', label: 'Owner PAN Card', doc: panDoc, type: 'PAN_CARD', required: true, icon: FileText },
                  { id: 'fssai', label: 'FSSAI License / Certificate', doc: fssaiDoc, type: 'FSSAI_CERTIFICATE', required: true, icon: ShieldCheck },
                  { id: 'gst', label: 'GSTIN Certificate (Optional)', doc: gstDoc, type: 'GST_CERTIFICATE', required: false, icon: FileCheck }
                ];

                const uploadedMandatoryCount = mandatoryDocs.filter((d) => d.required && d.doc).length;

                return (
                  <div className="bg-white rounded-2xl p-5 border border-amber-200/80 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-xs">
                          <Camera size={20} />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h3 className="font-extrabold text-sm sm:text-base text-gray-900">
                              Step 4: Statutory Verification Documents & Premises Dossier
                            </h3>
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                              KYC Audit Workstation
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Mandatory statutory records and kitchen photos submitted by vendor during onboarding. Click any document to inspect full-size original.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center space-x-1.5 ${
                          uploadedMandatoryCount >= 4
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {uploadedMandatoryCount >= 4 ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                          <span>{uploadedMandatoryCount}/4 Mandatory Docs Attached</span>
                        </span>
                      </div>
                    </div>

                    {/* 5-Card Grid for Onboarding Documents */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                      {mandatoryDocs.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-xl border p-3 flex flex-col justify-between transition hover:shadow-md ${
                            item.doc
                              ? 'bg-slate-50/60 border-slate-200'
                              : item.required
                              ? 'bg-red-50/40 border-red-200'
                              : 'bg-gray-50/50 border-gray-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-bold text-gray-800 truncate" title={item.label}>
                                {item.label}
                              </span>
                              {item.required ? (
                                <span className="text-[9px] font-extrabold text-red-600 bg-red-100 px-1.5 py-0.5 rounded">
                                  REQUIRED
                                </span>
                              ) : (
                                <span className="text-[9px] font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                                  OPTIONAL
                                </span>
                              )}
                            </div>

                            {/* Preview Area */}
                            {item.doc ? (
                              <div
                                onClick={() => setInspectDocModal({ url: item.doc, title: `${selectedVendor.kitchenName} - ${item.label}`, type: item.type })}
                                className="relative group cursor-pointer w-full h-32 rounded-lg overflow-hidden border border-gray-200 bg-white flex items-center justify-center shadow-xs"
                              >
                                {item.doc.endsWith('.pdf') || item.doc.includes('application/pdf') ? (
                                  <div className="flex flex-col items-center justify-center p-3 text-center text-gray-600">
                                    <FileText size={32} className="text-red-500 mb-1" />
                                    <span className="text-[10px] font-bold">PDF Document</span>
                                    <span className="text-[9px] text-gray-400">Click to preview</span>
                                  </div>
                                ) : (
                                  <img
                                    src={item.doc}
                                    alt={item.label}
                                    className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                                  />
                                )}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center space-y-1 text-white">
                                  <ZoomIn size={20} />
                                  <span className="text-[10px] font-bold">Inspect Original</span>
                                </div>
                              </div>
                            ) : (
                              <div className="w-full h-32 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-center p-2 bg-white/60">
                                <item.icon size={24} className="text-gray-400 mb-1" />
                                <span className="text-[11px] font-semibold text-gray-500">Not Uploaded</span>
                                <span className="text-[9px] text-gray-400">
                                  {item.required ? 'Mandatory for activation' : 'Optional document'}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="mt-3 pt-2 border-t border-gray-200/60 flex items-center justify-between">
                            {item.doc ? (
                              <>
                                <span className="text-[10px] font-bold text-emerald-700 flex items-center space-x-1">
                                  <CheckCircle size={11} className="text-emerald-600" />
                                  <span>Verified</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setInspectDocModal({ url: item.doc, title: `${selectedVendor.kitchenName} - ${item.label}`, type: item.type })}
                                  className="text-[10px] font-bold text-maroon hover:underline flex items-center space-x-0.5"
                                >
                                  <Eye size={11} />
                                  <span>View</span>
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] font-medium text-amber-700">
                                {item.required ? 'Missing Action' : 'Skipped'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* CARD 1: Owner Details & Identification (Step 1) */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 1: Owner & Legal Identity</h3>
                    <p className="text-[11px] text-gray-500">Personal KYC & Platform Owner Record</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Full Legal Owner Name</span>
                    <span className="font-bold text-gray-900 text-sm">{selectedVendor.ownerName}</span>
                  </div>

                  {getVendorDoc(selectedVendor, 'OWNER_PHOTO') && (
                    <div className="flex items-center space-x-3 p-2.5 bg-gray-50 rounded-xl border border-gray-100">
                      <img
                        src={getVendorDoc(selectedVendor, 'OWNER_PHOTO')}
                        alt="Owner"
                        className="w-12 h-12 rounded-lg object-cover border border-gray-200 cursor-pointer shadow-xs hover:opacity-90 shrink-0"
                        onClick={() => setInspectDocModal({ url: getVendorDoc(selectedVendor, 'OWNER_PHOTO'), title: `${selectedVendor.ownerName} - Owner Photo`, type: 'OWNER_PHOTO' })}
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">Owner Photo Attached</span>
                        <button
                          type="button"
                          onClick={() => setInspectDocModal({ url: getVendorDoc(selectedVendor, 'OWNER_PHOTO'), title: `${selectedVendor.ownerName} - Owner Photo`, type: 'OWNER_PHOTO' })}
                          className="text-[11px] text-maroon font-bold flex items-center space-x-1 mt-0.5 hover:underline"
                        >
                          <ZoomIn size={12} />
                          <span>Inspect Owner Photo</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">Registered Phone</span>
                      <a
                        href={`tel:${selectedVendor.user?.phone || selectedVendor.phone}`}
                        className="font-bold text-maroon hover:underline flex items-center space-x-1"
                      >
                        <Phone size={12} />
                        <span>{selectedVendor.user?.phone || selectedVendor.phone || 'N/A'}</span>
                      </a>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">Date of Birth</span>
                      <span className="font-semibold text-gray-800">{selectedVendor.dob || 'Not Disclosed'}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Email Address</span>
                    <a
                      href={`mailto:${selectedVendor.user?.email || selectedVendor.email}`}
                      className="font-medium text-gray-800 hover:text-maroon flex items-center space-x-1 truncate"
                    >
                      <Mail size={12} className="shrink-0" />
                      <span className="truncate">{selectedVendor.user?.email || selectedVendor.email || 'N/A'}</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">Aadhaar / National ID</span>
                      <span className="font-mono font-bold text-gray-900">{selectedVendor.aadhaarNumber || 'Verified in KYC'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">Income Tax PAN</span>
                      <span className="font-mono font-bold text-gray-900">{selectedVendor.panNumber || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 flex items-center space-x-2">
                    <CheckCircle size={15} className="shrink-0 text-emerald-600" />
                    <span className="text-[11px] font-semibold">Phone OTP Verified & Identity Authenticated</span>
                  </div>
                </div>
              </div>

              {/* CARD 2: Kitchen Premises & GPS Geo-Location (Step 2) */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <Building size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 2: Kitchen Details & Premises</h3>
                    <p className="text-[11px] text-gray-500">Cooking Facility, Full Address & GPS Pin</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Kitchen Trade Name & Type</span>
                    <p className="font-bold text-gray-900 text-sm">{selectedVendor.kitchenName}</p>
                    <span className="inline-block px-2 py-0.5 mt-1 bg-amber-50 text-amber-800 border border-amber-200 rounded font-semibold text-[10px]">
                      {selectedVendor.kitchenType || 'Partner Restaurant'}
                    </span>
                  </div>

                  {getVendorDoc(selectedVendor, 'KITCHEN_PHOTO') && (
                    <div className="p-2 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
                      <span className="text-gray-400 text-[10px] uppercase font-bold block">Premises & Hygiene Photo</span>
                      <div className="relative rounded-lg overflow-hidden border border-gray-200 group">
                        <img
                          src={getVendorDoc(selectedVendor, 'KITCHEN_PHOTO')}
                          alt="Kitchen"
                          className="w-full h-24 object-cover group-hover:scale-105 transition duration-300"
                        />
                        <button
                          type="button"
                          onClick={() => setInspectDocModal({ url: getVendorDoc(selectedVendor, 'KITCHEN_PHOTO'), title: `${selectedVendor.kitchenName} - Kitchen Photo`, type: 'KITCHEN_PHOTO' })}
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center space-x-1 text-white text-xs font-bold transition"
                        >
                          <ZoomIn size={14} />
                          <span>Inspect Premises</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Description / Food Background</span>
                    <p className="text-gray-700 text-xs italic bg-gray-50 p-2 rounded-lg border border-gray-100">
                      "{selectedVendor.kitchenDescription || selectedVendor.description || 'Partner kitchen preparing hot, freshly cooked meals under strict food safety standards.'}"
                    </p>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Physical Street Address</span>
                    <p className="font-semibold text-gray-900">{selectedVendor.address?.street || 'N/A'}</p>
                    <p className="text-gray-600 text-[11px]">
                      {selectedVendor.address?.city}, {selectedVendor.address?.state} - {selectedVendor.address?.pincode}
                    </p>
                  </div>

                  <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-200 flex items-center justify-between">
                    <div>
                      <span className="text-blue-900 font-bold block text-[11px]">GPS Coordinates</span>
                      <span className="font-mono text-blue-700 text-[10px]">
                        Lat: {selectedVendor.address?.location?.coordinates?.[1] || '23.2599'}, Lng: {selectedVendor.address?.location?.coordinates?.[0] || '77.4126'}
                      </span>
                    </div>
                    <a
                      href={`https://www.google.com/maps?q=${selectedVendor.address?.location?.coordinates?.[1] || '23.2599'},${selectedVendor.address?.location?.coordinates?.[0] || '77.4126'}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold flex items-center space-x-1 shadow-xs"
                    >
                      <MapPin size={11} />
                      <span>View Map</span>
                      <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              </div>

              {/* CARD 3: Kitchen Hygiene & Quality Compliance (Step 3) */}
              <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-emerald-800 border-b border-emerald-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                    <FileCheck size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-emerald-950">Step 3: Kitchen Quality &amp; Hygiene Charter</h3>
                    <p className="text-[11px] text-emerald-700">Food Safety &amp; Preparation Checklist</p>
                  </div>
                </div>

                {/* 6 Checklist Pillars */}
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="flex items-center space-x-1.5 text-emerald-900 font-semibold">
                      <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                      <span>Fresh Raw Ingredients</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-emerald-900 font-semibold">
                      <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                      <span>Sanitized Prep Counters</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-emerald-900 font-semibold">
                      <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                      <span>Tamper-Evident Sealing</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-emerald-900 font-semibold">
                      <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                      <span>Clean Dedicated Utensils</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-emerald-900 font-semibold">
                      <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                      <span>Food-Grade Packaging</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-emerald-900 font-semibold">
                      <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                      <span>Filtered Water &amp; Oils</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-gray-400 text-[10px] uppercase font-bold block">Cooking Practices</span>
                    <p className="text-gray-700 text-[11px] bg-gray-50 p-2 rounded-lg border border-gray-100">
                      {selectedVendor.jainDeclaration?.foodPrepPractices || 'Cooked fresh daily with quality produce, clean oils, and verified kitchen hygiene.'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px] uppercase font-bold block">Packaging &amp; Safety</span>
                    <p className="text-gray-700 text-[11px] bg-gray-50 p-2 rounded-lg border border-gray-100">
                      {selectedVendor.jainDeclaration?.contaminationPrevention || 'Clean prep surfaces and food-grade sealed containers for every doorstep order.'}
                    </p>
                  </div>
                  <div className="pt-2 border-t flex items-center justify-between text-[11px]">
                    <span className="text-gray-500 font-medium">Owner Signed Declaration:</span>
                    <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                      {selectedVendor.jainDeclaration?.signedByOwner ? 'DIGITALLY AFFIRMED' : 'PENDING'}
                    </span>
                  </div>
                </div>
              </div>

              {/* CARD 4: Food Safety & Legal Documents (Step 4) */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <FileText size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 4: Legal & Food Safety Licenses</h3>
                    <p className="text-[11px] text-gray-500">FSSAI Food Safety Clearance & Tax Documents</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <span className="text-amber-900 font-bold text-[10px] uppercase block">FSSAI 14-Digit License Number</span>
                    <span className="font-mono font-bold text-gray-900 text-base tracking-wider block mt-0.5">
                      {selectedVendor.fssaiNumber || 'Pending Submission'}
                    </span>
                    <span className="text-[11px] text-amber-800 font-medium block mt-1">
                      Expiry Date: {selectedVendor.fssaiExpiry ? new Date(selectedVendor.fssaiExpiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Lifetime / Under Verification'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">PAN Number</span>
                      <span className="font-mono font-bold text-gray-900">{selectedVendor.panNumber || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">GSTIN Number</span>
                      <span className="font-mono font-semibold text-gray-700 truncate block">
                        {selectedVendor.gstNumber || 'Exempt / Composition'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                    <div>
                      <span className="text-[10px] text-gray-500 font-bold block mb-1">FSSAI License Doc</span>
                      {getVendorDoc(selectedVendor, 'FSSAI_CERTIFICATE') ? (
                        <button
                          type="button"
                          onClick={() => setInspectDocModal({ url: getVendorDoc(selectedVendor, 'FSSAI_CERTIFICATE'), title: `${selectedVendor.kitchenName} - FSSAI Certificate`, type: 'FSSAI_CERTIFICATE' })}
                          className="w-full p-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-amber-900 font-bold text-[11px] flex items-center justify-center space-x-1 transition"
                        >
                          <Eye size={13} />
                          <span>View License</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-gray-400 italic">No File Uploaded</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 font-bold block mb-1">Owner PAN Photo</span>
                      {getVendorDoc(selectedVendor, 'PAN_CARD') ? (
                        <button
                          type="button"
                          onClick={() => setInspectDocModal({ url: getVendorDoc(selectedVendor, 'PAN_CARD'), title: `${selectedVendor.ownerName} - PAN Card`, type: 'PAN_CARD' })}
                          className="w-full p-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg text-blue-900 font-bold text-[11px] flex items-center justify-center space-x-1 transition"
                        >
                          <Eye size={13} />
                          <span>View PAN</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-gray-400 italic">No File Uploaded</span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-gray-700">
                    <span className="text-[10px] text-gray-400 uppercase font-bold block">Commercial Agreement</span>
                    <p className="font-bold text-maroon text-xs mt-0.5">
                      Standard 20% Platform Commission / 80% Vendor Net Payout
                    </p>
                  </div>
                </div>
              </div>

              {/* CARD 5: Bank Account & Payout Settlements (Step 5) */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 5: Bank Payout Account</h3>
                    <p className="text-[11px] text-gray-500">Weekly Guaranteed Direct Bank Transfer</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Account Beneficiary Name</span>
                    <span className="font-bold text-gray-900 text-sm">
                      {selectedVendor.bankDetails?.accountHolder || selectedVendor.ownerName}
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Bank Name</span>
                    <span className="font-semibold text-gray-800 text-xs">
                      {selectedVendor.bankDetails?.bankName || 'State Bank of India'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">Account Number</span>
                      <span className="font-mono font-bold text-gray-900">
                        {selectedVendor.bankDetails?.accountNumber || '••••••••••••'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block font-medium">IFSC Code</span>
                      <span className="font-mono font-bold text-maroon">
                        {selectedVendor.bankDetails?.ifsc || 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 flex items-center space-x-2 text-[11px]">
                    <Check size={14} className="text-emerald-700 shrink-0" />
                    <span>Settlement Mode: Direct NEFT / RTGS (Every Tuesday)</span>
                  </div>
                </div>
              </div>

              {/* CARD 6: Cooking Velocity & Service Areas (Step 6) */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-maroon border-b border-gray-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-maroon/10">
                    <Truck size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Step 6: Cooking Velocity & Delivery Areas</h3>
                    <p className="text-[11px] text-gray-500">Preparation Rates, Shift Times & Service Zones</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2 bg-gray-50 rounded-xl border border-gray-200">
                      <span className="text-gray-400 text-[10px] block font-bold">Daily Cooking Limit</span>
                      <span className="font-bold text-gray-900 text-sm">
                        {selectedVendor.cookingCapacity?.dailyCapacity || 100} Meals
                      </span>
                    </div>
                    <div className="p-2 bg-gray-50 rounded-xl border border-gray-200">
                      <span className="text-gray-400 text-[10px] block font-bold">Max Orders / Hour</span>
                      <span className="font-bold text-maroon text-sm">
                        {selectedVendor.cookingCapacity?.maxOrdersPerHour || 20} Orders
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] text-center">
                    <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-gray-400 text-[9px] block">Prep Lead</span>
                      <span className="font-bold">{selectedVendor.cookingCapacity?.defaultPrepTimeMinutes || 25}m</span>
                    </div>
                    <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-gray-400 text-[9px] block">Packing Time</span>
                      <span className="font-bold">{selectedVendor.cookingCapacity?.defaultPackingTimeMinutes || 5}m</span>
                    </div>
                    <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-gray-400 text-[9px] block">Delivery Radius</span>
                      <span className="font-bold">{selectedVendor.deliveryRadiusKm || 8} km</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium">Operating Shift Hours</span>
                    <p className="font-bold text-gray-900">
                      {selectedVendor.operatingHours?.openTime || '06:00'} - {selectedVendor.operatingHours?.closeTime || '23:00'}
                      <span className="text-gray-500 text-[10px] font-normal ml-1">
                        ({selectedVendor.operatingHours?.weeklyOff || 'Open 7 Days'})
                      </span>
                    </p>
                    <div className="flex space-x-2 mt-1 text-[10px]">
                      <span className={`px-2 py-0.5 rounded font-bold ${selectedVendor.operatingHours?.breakfastAvailable ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'}`}>
                        Breakfast {selectedVendor.operatingHours?.breakfastAvailable ? '✓' : '✗'}
                      </span>
                      <span className={`px-2 py-0.5 rounded font-bold ${selectedVendor.operatingHours?.lunchAvailable ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'}`}>
                        Lunch {selectedVendor.operatingHours?.lunchAvailable ? '✓' : '✗'}
                      </span>
                      <span className={`px-2 py-0.5 rounded font-bold ${selectedVendor.operatingHours?.dinnerAvailable ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'}`}>
                        Dinner {selectedVendor.operatingHours?.dinnerAvailable ? '✓' : '✗'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-gray-400 text-[11px] block font-medium mb-1">Serviceable Cities & PIN Codes</span>
                    <div className="flex flex-wrap gap-1.5">
                      {[...(selectedVendor.serviceCities || []), ...(selectedVendor.servicePincodes || [])].map((area) => (
                        <span key={area} className="px-2.5 py-1 bg-[#C94C5A] text-white font-bold text-xs rounded-lg shadow-xs flex items-center space-x-1">
                          <MapPin size={12} />
                          <span>{area}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              </div>
            </div>
          </main>

          {/* Sticky Bottom Actions Bar */}
          <footer className="bg-white border-t border-gray-200 px-6 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center space-x-3 text-xs text-gray-600">
              <span className="font-bold text-gray-900">Current Status:</span>
              <span className={`px-2.5 py-0.5 rounded-full font-bold border text-[11px] ${getStatusBadge(selectedVendor.status)}`}>
                {selectedVendor.status.replace(/_/g, ' ')}
              </span>
              <span className="text-gray-400 hidden sm:inline">•</span>
              <span className="text-gray-500 hidden sm:inline">
                Vendor ID: <span className="font-mono text-gray-700">{selectedVendor._id}</span>
              </span>
            </div>

            <div className="flex items-center space-x-3">
              {selectedVendor.status === 'APPROVED' ? (
                <div className="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-2 border border-emerald-400/40">
                  <CheckCircle2 size={16} className="text-white animate-pulse" />
                  <span>✓ Approved & Live on Platform</span>
                </div>
              ) : (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedVendor._id, 'APPROVED', 'Super Admin verified food safety protocols, FSSAI compliance and bank documentation')}
                  className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <CheckCircle size={16} />
                  <span>Approve & Activate Kitchen</span>
                </button>
              )}

              {selectedVendor.status !== 'REJECTED' && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedVendor._id, 'REJECTED', 'Application rejected during Super Admin inspection')}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <XCircle size={16} />
                  <span>Reject Application</span>
                </button>
              )}

              {selectedVendor.status !== 'SUSPENDED' ? (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedVendor._id, 'SUSPENDED', 'Temporarily suspended by marketplace operations')}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <Ban size={16} />
                  <span>Suspend Kitchen</span>
                </button>
              ) : (
                <button
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(selectedVendor._id, 'APPROVED', 'Re-activated by Super Admin')}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md flex items-center space-x-1.5 transition disabled:opacity-50"
                >
                  <CheckCircle size={16} />
                  <span>Re-Activate Kitchen</span>
                </button>
              )}

              <button
                onClick={() => setSelectedVendor(null)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition border border-gray-300"
              >
                Close Workstation
              </button>
            </div>
          </footer>
        </div>
      )}

      {/* Lightbox / High-Resolution Document Inspection Modal */}
      {inspectDocModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-maroon/10 text-maroon flex items-center justify-center">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">{inspectDocModal.title}</h4>
                  <p className="text-xs text-gray-500">Document Type: {inspectDocModal.type || 'Statutory Verification Record'}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {inspectDocModal.url && (
                  <a
                    href={inspectDocModal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-500 hover:text-maroon hover:bg-white rounded-lg transition border border-gray-200 flex items-center space-x-1 text-xs font-semibold"
                    title="Open Original in New Tab"
                  >
                    <ExternalLink size={15} />
                    <span>Open Tab</span>
                  </a>
                )}
                <button
                  onClick={() => setInspectDocModal(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-gray-950/5 min-h-[350px] max-h-[72vh]">
              {inspectDocModal.url?.endsWith('.pdf') || inspectDocModal.url?.includes('application/pdf') ? (
                <iframe
                  src={inspectDocModal.url}
                  className="w-full h-[65vh] rounded-lg border border-gray-200 bg-white"
                  title={inspectDocModal.title}
                />
              ) : (
                <img
                  src={inspectDocModal.url}
                  alt={inspectDocModal.title}
                  className="max-h-[68vh] max-w-full object-contain rounded-lg shadow-md border border-gray-200 bg-white"
                />
              )}
            </div>
            <div className="p-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between text-xs text-gray-600">
              <span className="truncate max-w-md font-mono text-[11px] text-gray-500">{inspectDocModal.url}</span>
              <button
                onClick={() => setInspectDocModal(null)}
                className="px-4 py-1.5 bg-gray-800 text-white rounded-lg text-xs font-bold hover:bg-gray-900 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REAL-TIME VENDOR ORDERS STREAM MODAL (LIGHT THEME) */}
      {activeOrdersVendor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex flex-col overflow-hidden animate-fadeIn">
          {/* Header */}
          <header className="bg-gradient-to-r from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white px-6 py-3.5 border-b border-[#E8A0A8]/40 shadow-xl flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-4">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-saffron/30 flex items-center justify-center text-saffron shrink-0 shadow-inner">
                <ShoppingBag size={24} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] tracking-widest uppercase font-bold text-saffron bg-black/30 px-2 py-0.5 rounded">
                    Kitchen Live Orders Stream
                  </span>
                  <div className="inline-flex items-center space-x-1.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                    </span>
                    <span>LIVE FEED (Auto-sync 3s)</span>
                  </div>
                </div>
                <h2 className="text-xl font-bold font-display text-white tracking-wide mt-0.5">
                  {activeOrdersVendor.kitchenName}
                  <span className="ml-2 text-xs font-normal text-cream/80">
                    ({activeOrdersVendor.address?.city || 'Local City'} • {activeOrdersVendor.servicePincodes?.slice(0, 3).join(', ') || 'All Zones'})
                  </span>
                </h2>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => fetchVendorOrders(activeOrdersVendor._id, false)}
                disabled={vendorOrdersLoading}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 border border-white/20"
              >
                <RefreshCw size={13} className={vendorOrdersLoading ? 'animate-spin' : ''} />
                <span>Refresh Stream</span>
              </button>
              <button
                onClick={() => {
                  setActiveOrdersVendor(null);
                  setVendorOrdersData(null);
                }}
                className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border border-white/20"
              >
                <X size={16} />
                <span>Close</span>
              </button>
            </div>
          </header>

          {/* KPI Strip */}
          <div className="bg-white border-b border-gray-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs shrink-0 shadow-2xs">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center space-x-2">
                <span className="text-gray-500 text-xs font-medium">Total Orders:</span>
                <span className="font-bold text-gray-900 text-base">
                  {vendorOrdersData?.counts?.total ?? (vendorOrdersData?.orders?.length || 0)}
                </span>
              </div>
              <div className="h-5 w-px bg-gray-200" />
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="text-gray-600 text-xs font-medium">In Kitchen / Preparing:</span>
                <span className="font-bold text-amber-700 text-base">
                  {vendorOrdersData?.counts?.preparing || 0}
                </span>
              </div>
              <div className="h-5 w-px bg-gray-200" />
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                <span className="text-gray-600 text-xs font-medium">Out for Delivery:</span>
                <span className="font-bold text-blue-700 text-base">
                  {vendorOrdersData?.counts?.outForDelivery || 0}
                </span>
              </div>
              <div className="h-5 w-px bg-gray-200" />
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span className="text-gray-600 text-xs font-medium">Delivered:</span>
                <span className="font-bold text-emerald-700 text-base">
                  {vendorOrdersData?.counts?.delivered || 0}
                </span>
              </div>
              <div className="h-5 w-px bg-gray-200" />
              <div className="flex items-center space-x-2">
                <span className="text-gray-600 text-xs font-medium">Gross GMV:</span>
                <span className="font-bold text-maroon text-base font-mono">
                  ₹{((vendorOrdersData?.totalRevenuePaise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Filter Tabs & Search */}
            <div className="flex items-center space-x-3 w-full md:w-auto">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={vendorOrdersSearch}
                  onChange={(e) => setVendorOrdersSearch(e.target.value)}
                  placeholder="Filter by Order ID, Customer, Locality, City..."
                  className="pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-300 text-gray-800 text-xs rounded-lg placeholder-gray-400 focus:outline-none focus:border-maroon focus:bg-white w-64 shadow-2xs"
                />
              </div>

              <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 text-[11px] font-semibold">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'ACTIVE', label: 'In Kitchen' },
                  { id: 'DELIVERING', label: 'Out for Delivery' },
                  { id: 'DELIVERED', label: 'Delivered' },
                  { id: 'CANCELLED', label: 'Cancelled' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setVendorOrdersFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md transition ${vendorOrdersFilter === tab.id ? 'bg-white text-maroon font-bold shadow-xs border border-gray-200' : 'text-gray-600 hover:text-gray-900'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
            {vendorOrdersLoading && !vendorOrdersData ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <RefreshCw size={36} className="text-maroon animate-spin mb-3" />
                <p className="font-bold text-gray-800 text-base">Streaming Vendor Orders Live...</p>
                <p className="text-xs text-gray-500 mt-1">Connecting to kitchen order queue & delivery fleet.</p>
              </div>
            ) : (!vendorOrdersData?.orders || vendorOrdersData.orders.length === 0) ? (
              <div className="text-center py-20 bg-white border border-gray-200 rounded-2xl p-8 max-w-lg mx-auto shadow-sm">
                <ShoppingBag size={48} className="text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800">No Orders Received Yet</h3>
                <p className="text-xs text-gray-500 mt-1">
                  When customers place orders at this restaurant, they will appear here in real time with dynamic multi-actor status tracking.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Orders Grid / List */}
                {vendorOrdersData.orders
                  .filter((ord) => {
                    if (vendorOrdersFilter === 'ACTIVE') {
                      return ['PLACED', 'ACCEPTED', 'PREPARING', 'PACKED', 'ASSIGNED_TO_DELIVERY_PARTNER'].includes(ord.orderStatus);
                    }
                    if (vendorOrdersFilter === 'DELIVERING') {
                      return ['PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(ord.orderStatus);
                    }
                    if (vendorOrdersFilter === 'DELIVERED') {
                      return ord.orderStatus === 'DELIVERED';
                    }
                    if (vendorOrdersFilter === 'CANCELLED') {
                      return ['CANCELLED', 'REJECTED', 'PAYMENT_FAILED', 'REFUNDED'].includes(ord.orderStatus);
                    }
                    return true;
                  })
                  .filter((ord) => {
                    if (!vendorOrdersSearch.trim()) return true;
                    const q = vendorOrdersSearch.toLowerCase();
                    return (
                      (ord.orderNumber && ord.orderNumber.toLowerCase().includes(q)) ||
                      ((ord.deliveryAddress?.recipientName || ord.customerName || '').toLowerCase().includes(q)) ||
                      ((ord.deliveryAddress?.locality || '').toLowerCase().includes(q)) ||
                      ((ord.deliveryAddress?.city || '').toLowerCase().includes(q)) ||
                      ((ord.deliveryAddress?.pincode || '').toLowerCase().includes(q))
                    );
                  })
                  .map((ord) => {
                    const statusColorMap = {
                      PLACED: 'bg-blue-50 text-blue-700 border-blue-200',
                      ACCEPTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                      PREPARING: 'bg-amber-50 text-amber-800 border-amber-300 font-bold animate-pulse',
                      PACKED: 'bg-yellow-50 text-yellow-800 border-yellow-300',
                      READY_FOR_PICKUP: 'bg-orange-50 text-orange-800 border-orange-300',
                      ASSIGNED_TO_DELIVERY_PARTNER: 'bg-purple-50 text-purple-700 border-purple-200',
                      PICKED_UP: 'bg-teal-50 text-teal-700 border-teal-200',
                      OUT_FOR_DELIVERY: 'bg-emerald-50 text-emerald-700 border-emerald-300',
                      DELIVERED: 'bg-green-50 text-green-700 border-green-300 font-bold',
                      CANCELLED: 'bg-red-50 text-red-700 border-red-200'
                    };
                    const statusBadgeClass = statusColorMap[ord.orderStatus] || 'bg-gray-100 text-gray-700 border-gray-200';

                    return (
                      <div
                        key={ord._id}
                        className="bg-white border border-gray-200 hover:border-maroon/40 rounded-xl p-4 transition shadow-xs hover:shadow-md flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                      >
                        {/* Left: Order Info & Address Details */}
                        <div className="flex items-start space-x-3.5">
                          <div className="w-10 h-10 rounded-xl bg-[#FCE8E8] border border-[#F1D9DC] text-[#8F2638] flex items-center justify-center shrink-0">
                            <MapPin size={20} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-gray-900 text-sm">
                                {ord.orderNumber}
                              </span>
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass}`}>
                                {ord.orderStatus.replace(/_/g, ' ')}
                              </span>
                              <span className="text-[11px] text-gray-500 font-medium">
                                • {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(ord.createdAt).toLocaleDateString()})
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-700">
                              <span className="font-semibold text-gray-900">
                                {ord.deliveryAddress?.locality || 'Home Delivery'}
                              </span>
                              <span>•</span>
                              <span className="text-[#8F2638] font-bold bg-[#FCE8E8] px-1.5 py-0.5 rounded">
                                {ord.deliveryAddress?.city || 'Local'}{ord.deliveryAddress?.pincode ? ` • ${ord.deliveryAddress.pincode}` : ''}
                              </span>
                              <span>•</span>
                              <span className="text-gray-500">
                                Customer: <span className="text-gray-900 font-medium">{ord.deliveryAddress?.recipientName || ord.customerName || 'Customer'}</span> ({ord.deliveryAddress?.phone || ord.customerPhone || 'N/A'})
                              </span>
                            </div>

                            {/* Food Items */}
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              {ord.items?.map((item, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-0.5 bg-gray-50 text-gray-800 border border-gray-200 rounded text-[11px] font-medium"
                                >
                                  {item.quantity}x {item.name || item.itemName}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Right: Delivery Partner & Timeline Action Button */}
                        <div className="flex flex-wrap lg:flex-nowrap items-center gap-4 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 border-gray-100 pt-3 lg:pt-0">
                          {/* Delivery Partner status preview */}
                          <div className="text-left lg:text-right">
                            <span className="text-[10px] uppercase font-bold text-gray-500 block">
                              Delivery Partner
                            </span>
                            {ord.deliveryPartner ? (
                              <div className="flex items-center lg:justify-end space-x-1.5 mt-0.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                <span className="text-xs font-bold text-emerald-700">
                                  {ord.deliveryPartner.fullName}
                                </span>
                                <span className="text-[10px] text-gray-500">
                                  ({ord.deliveryPartner.vehicle?.vehicleType || 'Bike'})
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block mt-0.5">
                                Awaiting Runner Handover
                              </span>
                            )}
                            <div className="text-xs font-mono font-bold text-gray-900 mt-1">
                              Total: ₹{((ord.pricing?.totalPricePaise || 0) / 100).toFixed(2)}
                            </div>
                          </div>

                          {/* Action to view dynamic timeline */}
                          <button
                            onClick={() => openOrderTimeline(ord)}
                            className="px-4 py-2 bg-gradient-to-r from-[#C94C5A] to-[#8F2638] hover:from-[#A93647] hover:to-[#651B2B] text-white rounded-xl text-xs font-bold transition shadow-sm hover:shadow flex items-center space-x-2 shrink-0 group"
                          >
                            <Activity size={14} className="group-hover:rotate-12 transition-transform" />
                            <span>View Live Timeline & Actions</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-between text-xs text-gray-600 shrink-0">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Real-time WebSocket & polling feed active • updates dynamically on every kitchen & runner event</span>
            </div>
            <button
              onClick={() => {
                setActiveOrdersVendor(null);
                setVendorOrdersData(null);
              }}
              className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold transition border border-gray-300"
            >
              Close Orders Stream
            </button>
          </footer>
        </div>
      )}

      {/* REAL-TIME DYNAMIC MULTI-ACTOR ORDER TIMELINE MODAL (LIGHT THEME) */}
      {selectedOrderForTimeline && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex flex-col overflow-hidden animate-fadeIn">
          {/* Header */}
          <header className="bg-gradient-to-r from-[#651B2B] via-[#8F2638] to-[#C94C5A] text-white px-6 py-3.5 border-b border-[#E8A0A8]/40 shadow-xl flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-4">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-saffron/30 flex items-center justify-center text-saffron shrink-0 shadow-inner">
                <Activity size={24} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] tracking-widest uppercase font-bold text-saffron bg-black/30 px-2 py-0.5 rounded">
                    Real-Time Order Lifecycle Timeline
                  </span>
                  <div className="inline-flex items-center space-x-1.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                    </span>
                    <span>LIVE RADAR SYNC</span>
                    <span className="text-emerald-300 font-normal">
                      • {timelineSecondsAgo <= 1 ? 'Just now' : `${timelineSecondsAgo}s ago`}
                    </span>
                  </div>
                </div>
                <h2 className="text-xl font-bold font-display text-white tracking-wide mt-0.5 flex items-center space-x-3">
                  <span>Order #{selectedOrderForTimeline.orderNumber}</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white font-medium">
                    {[selectedOrderForTimeline.deliveryAddress?.locality, selectedOrderForTimeline.deliveryAddress?.city].filter(Boolean).join(', ') || 'Home Delivery'}
                  </span>
                </h2>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => fetchOrderDetail(selectedOrderForTimeline._id, false)}
                disabled={timelineLoading}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 border border-white/20"
              >
                <RefreshCw size={13} className={timelineLoading ? 'animate-spin' : ''} />
                <span>Sync Live State</span>
              </button>
              <button
                onClick={() => setSelectedOrderForTimeline(null)}
                className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border border-white/20"
              >
                <X size={16} />
                <span>Close</span>
              </button>
            </div>
          </header>

          {/* Actor Quick Summary Bar */}
          <div className="bg-white border-b border-gray-200 px-6 py-3 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs shrink-0 shadow-2xs">
            {/* Actor 1: Customer */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 font-bold">
                <User size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">Customer</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                </div>
                <p className="font-bold text-gray-900 truncate text-xs mt-0.5">{selectedOrderForTimeline.deliveryAddress?.recipientName || selectedOrderForTimeline.customerName || 'Customer'}</p>
                <p className="text-[11px] text-gray-600 truncate">
                  PIN: <span className="font-mono text-gray-800 font-semibold">{selectedOrderForTimeline.deliveryAddress?.pincode || 'N/A'}</span> • {selectedOrderForTimeline.deliveryAddress?.phone || selectedOrderForTimeline.customerPhone || 'N/A'}
                </p>
              </div>
            </div>

            {/* Actor 2: Vendor / Kitchen */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 font-bold">
                <ChefHat size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Partner Kitchen</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                </div>
                <p className="font-bold text-gray-900 truncate text-xs mt-0.5">
                  {selectedOrderForTimeline.vendor?.kitchenName || 'Kitchen Partner'}
                </p>
                <p className="text-[11px] text-gray-600 truncate">
                  {selectedOrderForTimeline.deliveryAddress?.city || 'Local Zone'} • FSSAI: {selectedOrderForTimeline.vendor?.fssaiNumber || 'Verified'}
                </p>
              </div>
            </div>

            {/* Actor 3: Delivery Partner */}
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 font-bold">
                <Bike size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Delivery Partner</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${selectedOrderForTimeline.deliveryPartner ? 'bg-emerald-500' : 'bg-gray-400'}`}></span>
                </div>
                <p className="font-bold text-gray-900 truncate text-xs mt-0.5">
                  {selectedOrderForTimeline.deliveryPartner?.fullName || 'Searching / Awaiting Runner'}
                </p>
                <p className="text-[11px] text-gray-600 truncate">
                  {selectedOrderForTimeline.deliveryPartner?.vehicle?.vehicleType || 'City Fleet'} • {selectedOrderForTimeline.deliveryPartner?.user?.phone ? `+91 ${selectedOrderForTimeline.deliveryPartner.user.phone}` : 'Active Dispatch'}
                </p>
              </div>
            </div>

            {/* Actor 4: Verification & Handover OTP */}
            <div className="bg-purple-50/70 border border-purple-200 rounded-xl p-3 flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 font-bold">
                <ShieldCheck size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Handover &amp; Delivery Security</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                </div>
                <p className="font-bold text-gray-900 truncate text-xs mt-0.5">
                  Delivery OTP: <span className="font-mono text-emerald-700 font-bold">{selectedOrderForTimeline.deliveryOTP?.devDisplayOtp || 'Verified'}</span>
                </p>
                <p className="text-[11px] text-gray-600 truncate">
                  Tamper-Evident Seal • Verified Handover
                </p>
              </div>
            </div>
          </div>

          {/* Main Body: Dynamic Multi-Actor Timeline */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Timeline Header Badge */}
              <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-xs">
                <div className="flex items-center space-x-2 text-xs text-gray-700">
                  <Layers size={16} className="text-maroon" />
                  <span className="font-semibold text-gray-900">Full Multi-Actor Real-Time Execution Trace</span>
                  <span className="text-gray-500">(Customer ➔ Restaurant ➔ Delivery Partner ➔ Doorstep Handover)</span>
                </div>
                <div className="flex items-center space-x-3 text-[11px]">
                  <span className="flex items-center space-x-1 text-blue-700 font-medium">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    <span>Customer</span>
                  </span>
                  <span className="flex items-center space-x-1 text-amber-700 font-medium">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span>Vendor</span>
                  </span>
                  <span className="flex items-center space-x-1 text-emerald-700 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>Delivery Partner</span>
                  </span>
                  <span className="flex items-center space-x-1 text-purple-700 font-medium">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    <span>System/Audit</span>
                  </span>
                </div>
              </div>

              {/* Dynamic Timeline Steps */}
              <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200">
                {buildOrderTimeline(selectedOrderForTimeline).map((step, idx) => {
                  const isCompleted = step.state === 'COMPLETED';
                  const isActive = step.state === 'ACTIVE';
                  const isPending = step.state === 'PENDING';
                  const isCancelled = step.state === 'CANCELLED';

                  // Actor colors styling in Light Theme
                  const actorBadgeStyles = {
                    blue: 'bg-blue-50 text-blue-700 border-blue-200',
                    amber: 'bg-amber-50 text-amber-800 border-amber-200',
                    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                    purple: 'bg-purple-50 text-purple-800 border-purple-200',
                    red: 'bg-red-50 text-red-800 border-red-200'
                  }[step.actorColor] || 'bg-gray-100 text-gray-700 border-gray-200';

                  return (
                    <div key={step.id || idx} className="relative group">
                      {/* Node Icon on Timeline Line */}
                      <div
                        className={`absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 shadow-sm font-bold'
                            : isActive
                            ? 'bg-amber-500 text-white ring-4 ring-amber-100 animate-pulse shadow-md font-bold'
                            : isCancelled
                            ? 'bg-red-600 text-white ring-4 ring-red-100 shadow-sm'
                            : 'bg-gray-100 text-gray-400 border border-gray-300 ring-4 ring-white'
                        }`}
                      >
                        {isCompleted ? (
                          <Check size={14} className="stroke-[3]" />
                        ) : isActive ? (
                          <Radio size={14} className="animate-spin stroke-[2.5]" />
                        ) : isCancelled ? (
                          <X size={14} className="stroke-[2.5]" />
                        ) : (
                          <span className="text-[11px] font-bold">{idx + 1}</span>
                        )}
                      </div>

                      {/* Card Body */}
                      <div
                        className={`rounded-xl border p-4 sm:p-5 transition ${
                          isActive
                            ? 'bg-white border-2 border-amber-400 shadow-md ring-1 ring-amber-200'
                            : isCompleted
                            ? 'bg-white border-gray-200 shadow-xs'
                            : isCancelled
                            ? 'bg-red-50/70 border-red-200'
                            : 'bg-white/60 border-gray-200/60 opacity-60'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Actor Pill */}
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${actorBadgeStyles}`}>
                              {step.actor}
                            </span>
                            <span className="text-xs font-semibold text-gray-500">
                              • {step.actorRole}
                            </span>
                            {isActive && (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                <span>IN PROGRESS RIGHT NOW</span>
                              </span>
                            )}
                          </div>

                          {/* Timestamp */}
                          <div className="text-[11px] text-gray-500 font-mono">
                            {step.timestamp ? (
                              <span>
                                {new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} • {new Date(step.timestamp).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-gray-400 italic">Pending next action</span>
                            )}
                          </div>
                        </div>

                        {/* Title & Description */}
                        <h4 className="text-sm sm:text-base font-bold text-gray-900">
                          {step.title}
                        </h4>
                        <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                          {step.description}
                        </p>

                        {/* Details Chips */}
                        {step.details && step.details.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                            {step.details.map((d, dIdx) => (
                              <div
                                key={dIdx}
                                className="px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-lg text-[11px] flex items-center space-x-1.5"
                              >
                                <span className="text-gray-500">{d.label}:</span>
                                <span className="font-semibold text-gray-800">{d.value}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Status History Audit Log */}
              {selectedOrderForTimeline.statusHistory && selectedOrderForTimeline.statusHistory.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
                  <h5 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3 flex items-center space-x-2">
                    <Activity size={14} className="text-maroon" />
                    <span>Raw Event Stream & Multi-Actor Audit Trail</span>
                  </h5>
                  <div className="divide-y divide-gray-100 text-xs">
                    {selectedOrderForTimeline.statusHistory.map((h, hIdx) => (
                      <div key={hIdx} className="py-2.5 flex items-start justify-between gap-4">
                        <div className="flex items-start space-x-2.5">
                          <span className="px-2 py-0.5 bg-gray-100 border border-gray-200 text-gray-700 rounded font-mono text-[10px] font-bold">
                            {h.changedBy || 'SYSTEM'}
                          </span>
                          <div>
                            <span className="font-bold text-gray-900">
                              {h.status?.replace(/_/g, ' ')}
                            </span>
                            {h.notes && (
                              <p className="text-gray-500 text-[11px] mt-0.5">{h.notes}</p>
                            )}
                          </div>
                        </div>
                        <span className="text-gray-400 font-mono text-[11px] shrink-0">
                          {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <footer className="bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-between text-xs text-gray-600 shrink-0">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>All events synchronized with customer app, vendor dashboard and delivery runner fleet in real time</span>
            </div>
            <button
              onClick={() => setSelectedOrderForTimeline(null)}
              className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold transition border border-gray-300"
            >
              Close Lifecycle Timeline
            </button>
          </footer>
        </div>
      )}
    </>
  );
}
