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
      auth: (cb) => cb({ token: typeof window !== 'undefined' ? (localStorage.getItem('pjm_customer_token') || '') : '' })
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('pjm_auth_changed', () => {
        if (socket) {
          socket.disconnect();
          socket.connect();
        }
      });
    }

    socket.on('connect', () => {
      console.log('🟢 Connected to Real-Time Customer Socket Stream:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('🔴 Disconnected from Real-Time Customer Socket Stream');
    });
  }
  return socket;
}

/**
 * Subscribe to real-time status transitions for a specific order
 * @param {string} orderId - MongoDB ObjectId or orderNumber
 * @param {Function} callback - Function called with updated order payload
 * @returns {Function} - Unsubscribe cleanup function
 */
export function subscribeToOrder(orderId, callback) {
  if (!orderId) return () => {};
  const s = getSocket();
  const roomName = `order_${orderId}`;

  // Join the order room
  if (s.connected) {
    s.emit('join_room', roomName);
  } else {
    s.once('connect', () => {
      s.emit('join_room', roomName);
    });
  }

  const handleUpdate = (data) => {
    if (!data) return;
    const match =
      (data.orderId && data.orderId.toString() === orderId.toString()) ||
      (data.orderNumber && data.orderNumber.toString() === orderId.toString()) ||
      (data.order && (data.order._id?.toString() === orderId.toString() || data.order.orderNumber === orderId));

    if (match) {
      console.log(`⚡ [Real-Time Tracking] Order status update received:`, data.orderStatus || data.order?.orderStatus);
      if (callback) callback(data);
    }
  };

  const handleDirectOrderUpdate = (data) => {
    if (callback) callback(data);
  };

  s.on('order_updated', handleUpdate);
  s.on('order_status_updated', handleUpdate);
  s.on(`order_${orderId}`, handleDirectOrderUpdate);

  return () => {
    s.off('order_updated', handleUpdate);
    s.off('order_status_updated', handleUpdate);
    s.off(`order_${orderId}`, handleDirectOrderUpdate);
  };
}

export function subscribeToMarketplaceUpdates(callback, onReconnect) {
  const s = getSocket();
  const events = [
    'vendor_status_updated',
    'vendor_updated',
    'vendor_registered',
    'food_updated',
    'category_updated',
    'vendor_rating_updated',
    'food_rating_updated',
    'review_created',
    'review_updated',
    'review_deleted',
    'offer_updated',
    'order_created',
    'order_updated',
    'order_status_updated'
  ];

  const handlers = events.map((evt) => {
    const handler = (payload) => callback?.(evt, payload);
    s.on(evt, handler);
    return { evt, handler };
  });

  const handleConnect = () => {
    onReconnect?.();
  };
  s.on('connect', handleConnect);

  return () => {
    handlers.forEach(({ evt, handler }) => s.off(evt, handler));
    s.off('connect', handleConnect);
  };
}
