import { io } from 'socket.io-client';

const DEFAULT_PROD_BACKEND = 'https://jaintrainfood.onrender.com';

const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_URL ||
  (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000'
    : (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')
      ? window.location.origin
      : DEFAULT_PROD_BACKEND));

let socket = null;

export function getDeliverySocket() {
  if (!socket) {
    socket = io(SOCKET_SERVER_URL, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 25,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      console.log('🟢 Connected to Delivery Partner Socket Stream:', socket.id);
      socket.emit('join_room', 'delivery_partner_room');
    });

    socket.on('disconnect', () => {
      console.log('🔴 Disconnected from Delivery Partner Socket Stream');
    });
  }
  return socket;
}

export function subscribeToDeliveryUpdates(callback) {
  const s = getDeliverySocket();

  const handleUpdate = (data) => {
    if (callback) callback(data);
  };

  s.on('assignment_offered', handleUpdate);
  s.on('order_updated', handleUpdate);
  s.on('order_status_updated', handleUpdate);
  s.on('order_arrived_station', handleUpdate);
  s.on('order_delivered', handleUpdate);
  s.on('delivery_location_update', handleUpdate);
  s.on('train_delay_alert', handleUpdate);

  return () => {
    s.off('assignment_offered', handleUpdate);
    s.off('order_updated', handleUpdate);
    s.off('order_status_updated', handleUpdate);
    s.off('order_arrived_station', handleUpdate);
    s.off('order_delivered', handleUpdate);
    s.off('delivery_location_update', handleUpdate);
    s.off('train_delay_alert', handleUpdate);
  };
}

