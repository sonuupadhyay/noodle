import axios from 'axios';

const DEFAULT_PROD_BACKEND = 'https://jaintrainfood.onrender.com';
const LOCAL_BACKEND = 'http://localhost:5000';
const LOCAL_IPV4_BACKEND = 'http://127.0.0.1:5000';

const isLocalhost = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);

let activeBaseUrl = import.meta.env.VITE_API_BASE ||
  (isLocalhost
    ? `${LOCAL_BACKEND}/api`
    : (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')
      ? `${window.location.origin}/api`
      : `${DEFAULT_PROD_BACKEND}/api`));

export const API_BASE = activeBaseUrl;

const api = axios.create({
  baseURL: activeBaseUrl,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  if (activeBaseUrl && config.baseURL !== activeBaseUrl) {
    config.baseURL = activeBaseUrl;
  }
  const token = localStorage.getItem('pjm_vendor_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // When payload is FormData, remove manual Content-Type header so the browser sets the multipart boundary automatically
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type'];
    delete config.headers['content-type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    // Auto fallback handling
    if (
      (!error.response || error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') &&
      originalRequest &&
      !originalRequest._retryFallback
    ) {
      // 1. If localhost:5000 had a connection reset, retry on 127.0.0.1:5000 to bypass Windows IPv6 resolution issues
      if (
        (originalRequest.baseURL?.includes('localhost:5000') || originalRequest.url?.includes('localhost:5000')) &&
        !originalRequest._retryIpv4
      ) {
        originalRequest._retryIpv4 = true;
        originalRequest.baseURL = (originalRequest.baseURL || '').replace('localhost:5000', '127.0.0.1:5000');
        if (originalRequest.url?.includes('localhost:5000')) {
          originalRequest.url = originalRequest.url.replace('localhost:5000', '127.0.0.1:5000');
        }
        try {
          const ipv4Res = await axios(originalRequest);
          activeBaseUrl = `${LOCAL_IPV4_BACKEND}/api`;
          api.defaults.baseURL = activeBaseUrl;
          return ipv4Res.data;
        } catch {
          // Continue to cloud fallback below if local IPv4 is also unreachable
        }
      }

      // 2. If local backend is completely stopped, fallback to cloud only when not on localhost
      if (
        !isLocalhost &&
        (originalRequest.baseURL?.includes('5000') ||
        originalRequest.url?.includes('5000'))
      ) {
        originalRequest._retryFallback = true;
        const cloudBaseUrl = `${DEFAULT_PROD_BACKEND}/api`;
        originalRequest.baseURL = cloudBaseUrl;
        originalRequest.timeout = 60000;
        console.warn(`[PJM Vendor] Local backend unreachable. Retrying with cloud: ${cloudBaseUrl}`);
        try {
          const fallbackRes = await axios(originalRequest);
          activeBaseUrl = cloudBaseUrl;
          api.defaults.baseURL = activeBaseUrl;
          return fallbackRes.data;
        } catch (fallbackErr) {
          return Promise.reject(fallbackErr.response?.data || fallbackErr);
        }
      }
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('pjm_vendor_token');
      localStorage.removeItem('pjm_vendor_user');
      if (window.location.pathname !== '/vendor/login') {
        window.location.href = '/vendor/login';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;

