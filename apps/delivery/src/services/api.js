import axios from 'axios';

const DEFAULT_PROD_BACKEND = 'https://jaintrainfood.onrender.com';

export const API_BASE = import.meta.env.VITE_API_BASE ||
  (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000/api'
    : (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')
      ? `${window.location.origin}/api`
      : `${DEFAULT_PROD_BACKEND}/api`));

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pjm_delivery_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('pjm_delivery_token');
      localStorage.removeItem('pjm_delivery_user');
      if (window.location.pathname !== '/delivery/login') {
        window.location.href = '/delivery/login';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;

