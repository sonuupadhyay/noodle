import { io } from 'socket.io-client';

const DEFAULT_PROD_BACKEND = 'https://jaintrainfood.onrender.com';

const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_URL ||
  (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000'
    : (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')
      ? window.location.origin
      : DEFAULT_PROD_BACKEND));

let socket = null;

function joinPartnerRooms(s) {
  if (!s || !s.connected) return;
  s.emit('join_room', 'delivery_partner_room');
  try {
    const rawPartner = localStorage.getItem('pjm_delivery_partner');
    if (rawPartner) {
      const parsedPartner = JSON.parse(rawPartner);
      if (parsedPartner?._id) s.emit('join_room', `partner_${parsedPartner._id}`);
      if (parsedPartner?.user?._id) s.emit('join_room', `user_${parsedPartner.user._id}`);
      else if (parsedPartner?.user) s.emit('join_room', `user_${parsedPartner.user}`);
    }
    const rawUser = localStorage.getItem('pjm_delivery_user');
    if (rawUser) {
      const parsedUser = JSON.parse(rawUser);
      if (parsedUser?._id) s.emit('join_room', `user_${parsedUser._id}`);
      if (parsedUser?.partnerId) s.emit('join_room', `partner_${parsedUser.partnerId}`);
    }
  } catch {}
}

export function getDeliverySocket() {
  if (!socket) {
    socket = io(SOCKET_SERVER_URL, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 25,
      reconnectionDelay: 1000,
      auth: (cb) => cb({ token: typeof window !== 'undefined' ? (localStorage.getItem('pjm_delivery_token') || '') : '' })
    });

    socket.on('connect', () => {
      console.log('🟢 Connected to Delivery Partner Socket Stream:', socket.id);
      joinPartnerRooms(socket);
    });

    socket.on('disconnect', () => {
      console.log('🔴 Disconnected from Delivery Partner Socket Stream');
    });
  } else {
    joinPartnerRooms(socket);
  }
  return socket;
}

export function subscribeToDeliveryUpdates(callback, onReconnect = null) {
  const s = getDeliverySocket();

  const handleUpdate = (eventName) => (data) => {
    if (callback) callback(data, eventName);
  };

  const events = [
    'assignment_offered',
    'order_updated',
    'order_status_updated',
    'order_out_for_delivery',
    'order_delivered',
    'delivery_location_update',
    'partner:earning:updated',
    'partner:settlement:created',
    'partner:settlement:updated',
    'partner:payment:completed',
    'earnings_updated',
    'settlement_updated'
  ];

  const handlers = events.map((evt) => {
    const fn = handleUpdate(evt);
    s.on(evt, fn);
    return [evt, fn];
  });

  const reconnectHandler = () => {
    joinPartnerRooms(s);
    if (onReconnect) onReconnect();
  };
  s.on('connect', reconnectHandler);

  return () => {
    handlers.forEach(([evt, fn]) => s.off(evt, fn));
    s.off('connect', reconnectHandler);
  };
}

