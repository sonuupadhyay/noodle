import { io } from 'socket.io-client';

const DEFAULT_PROD_BACKEND = 'https://jaintrainfood.onrender.com';

const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_URL ||
  (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000'
    : (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')
      ? window.location.origin
      : DEFAULT_PROD_BACKEND));

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_SERVER_URL, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 25,
      reconnectionDelay: 1000,
      auth: (cb) => cb({ token: typeof window !== 'undefined' ? (localStorage.getItem('pjm_admin_token') || '') : '' })
    });

    socket.on('connect', () => {
      console.log('🟢 Connected to Real-Time Admin Socket Stream:', socket.id);
      socket.emit('join_room', 'super_admin_room');
    });

    socket.on('disconnect', () => {
      console.log('🔴 Disconnected from Real-Time Admin Socket Stream');
    });
  }
  return socket;
}

export function subscribeToRealtimeUpdates(callback) {
  const s = getSocket();

  const handleUpdate = (data) => {
    if (callback) callback(data);
  };

  const events = [
    'order_created',
    'order_updated',
    'order_status_updated',
    'kot_generated',
    'order_assigned',
    'order_picked_up',
    'order_delivered',
    'order_cancelled',
    'delivery_assignment_status',
    'delivery_location_updated',
    'dashboard_stats_updated',
    'vendor_status_updated',
    'vendor_updated',
    'vendor_registered',
    'food_updated',
    'offer_updated',
    'review_created',
    'review_updated',
    'review_deleted',
    'commission_updated',
    'delivery_partner_updated',
    'delivery_partner_registered',
    'delivery_partner_online',
    'delivery_partner_offline',
    'delivery_partner_status_changed',
    'VENDOR_SETTLEMENT_COMPLETED',
    'settlement_updated',
    'admin:settlement:updated',
    'partner:earning:updated',
    'partner:settlement:created',
    'partner:settlement:updated',
    'partner:payment:completed',
    'partner:bank_updated',
    'delivery_event_recorded',
    'earnings_updated',
    'delivery_completed',
    'ORDER_CREATED',
    'ORDER_CONFIRMED',
    'ORDER_ACCEPTED',
    'ORDER_REJECTED',
    'VENDOR_ASSIGNED',
    'VENDOR_REASSIGNED',
    'PREPARATION_STARTED',
    'ORDER_PACKED',
    'DELIVERY_PARTNER_ASSIGNED',
    'ORDER_PICKED_UP',
    'ORDER_IN_TRANSIT',
    'ORDER_DELIVERED',
    'ORDER_CANCELLED',
    'REFUND_INITIATED',
    'REFUND_COMPLETED',
    'ORDER_ESCALATED',
    'ORDER_RESOLVED',
    'ticket_created',
    'customer_complaint_created',
    'finance:updated',
    'finance:ledger:posted',
    'finance:reconciliation:updated',
    'VENDOR_PAYMENT_COMPLETED',
    'VENDOR_SETTLEMENT_COMPLETED',
    'partner:payment:completed',
    'DELIVERY_SETTLEMENT_COMPLETED',
    'platformFee:updated',
    'platformFee:overrideUpdated',
    'platformFee:transactionCreated',
    'platformFee:refundAdjusted'
  ];

  events.forEach((evt) => s.on(evt, handleUpdate));

  return () => {
    events.forEach((evt) => s.off(evt, handleUpdate));
  };
}

