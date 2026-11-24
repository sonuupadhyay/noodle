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
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      console.log('🟢 Connected to Real-Time Vendor Socket Stream:', socket.id);
      socket.emit('join_room', 'vendors_room');
    });

    socket.on('disconnect', () => {
      console.log('🔴 Disconnected from Real-Time Vendor Socket Stream');
    });
  }
  return socket;
}

export function subscribeToVendorUpdates(callback) {
  const s = getSocket();

  const handleUpdate = (data) => {
    if (callback) callback(data);
  };

  s.on('vendor_status_updated', handleUpdate);
  s.on('order_created', handleUpdate);
  s.on('order_updated', handleUpdate);
  s.on('new_order_assigned', handleUpdate);

  return () => {
    s.off('vendor_status_updated', handleUpdate);
    s.off('order_created', handleUpdate);
    s.off('order_updated', handleUpdate);
    s.off('new_order_assigned', handleUpdate);
  };
}

