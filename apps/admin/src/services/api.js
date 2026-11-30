import axios from 'axios';

const DEFAULT_PROD_BACKEND = 'https://jaintrainfood.onrender.com';
const LOCAL_BACKEND = 'http://localhost:5000';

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
  const token = localStorage.getItem('pjm_admin_token');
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

    // On localhost, retry with IPv4 127.0.0.1 if localhost resolution failed
    if (
      (!error.response || error.code === 'ERR_NETWORK') &&
      originalRequest &&
      !originalRequest._retryIpv4 &&
      isLocalhost &&
      originalRequest.baseURL?.includes('localhost:5000')
    ) {
      originalRequest._retryIpv4 = true;
      const ipv4BaseUrl = 'http://127.0.0.1:5000/api';
      originalRequest.baseURL = ipv4BaseUrl;
      try {
        const fallbackRes = await axios(originalRequest);
        activeBaseUrl = ipv4BaseUrl;
        api.defaults.baseURL = activeBaseUrl;
        return fallbackRes.data;
      } catch (fallbackErr) {
        return Promise.reject(fallbackErr.response?.data || fallbackErr);
      }
    }

    // Only fallback to cloud backend if NOT running on localhost
    if (
      !isLocalhost &&
      (!error.response || error.code === 'ERR_NETWORK') &&
      originalRequest &&
      !originalRequest._retryFallback &&
      (originalRequest.baseURL?.includes(':5000') || originalRequest.url?.includes(':5000'))
    ) {
      originalRequest._retryFallback = true;
      activeBaseUrl = `${DEFAULT_PROD_BACKEND}/api`;
      api.defaults.baseURL = activeBaseUrl;
      originalRequest.baseURL = activeBaseUrl;
      console.warn(`[PJM Admin] Backend port 5000 unreachable. Auto-falling back to cloud: ${activeBaseUrl}`);
      try {
        const fallbackRes = await axios(originalRequest);
        return fallbackRes.data;
      } catch (fallbackErr) {
        return Promise.reject(fallbackErr.response?.data || fallbackErr);
      }
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('pjm_admin_token');
      localStorage.removeItem('pjm_admin_user');
      if (window.location.pathname !== '/admin/login') {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;

