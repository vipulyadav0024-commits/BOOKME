import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const client = axios.create({ baseURL: API_URL, timeout: 20000 });

// Admin routes use their own token so an admin session never mixes with a provider session.
client.interceptors.request.use((config) => {
  const isAdmin = config.url?.startsWith('/admin') && !config.url.startsWith('/admin/login');
  const token = localStorage.getItem(isAdmin ? 'adminToken' : 'token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthCall = url.includes('/login') || url.includes('/register');
    if (error.response?.status === 401 && !isAuthCall) {
      const admin = url.startsWith('/admin');
      localStorage.removeItem(admin ? 'adminToken' : 'token');
      window.dispatchEvent(new CustomEvent('bookme:unauthorized', { detail: { admin } }));
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || (error?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the API running?' : fallback);

export default client;
