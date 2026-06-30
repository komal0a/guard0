import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wg_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('wg_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────────────
export const getMe = () => api.get('/auth/me').then((r) => r.data);
export const requestAccess = (data: { message?: string; location?: string }) =>
  api.post('/auth/request-access', data).then((r) => r.data);
export const linkTelegram = (chatId: string, username?: string) =>
  api.post('/auth/link-telegram', { chatId, username }).then((r) => r.data);

// ── Admin ─────────────────────────────────────────────────────────────────
export const getDashboard = () => api.get('/admin/dashboard').then((r) => r.data);
export const getAllUsers = () => api.get('/admin/users').then((r) => r.data);
export const getPendingUsers = () => api.get('/admin/users/pending').then((r) => r.data);
export const getApprovedUsers = () => api.get('/admin/users/approved').then((r) => r.data);
export const approveUser = (id: string) =>
  api.post(`/admin/users/${id}/approve`).then((r) => r.data);
export const rejectUser = (id: string) =>
  api.post(`/admin/users/${id}/reject`).then((r) => r.data);
export const triggerAlert = (userId?: string) =>
  api.post('/admin/alerts/trigger', userId ? { userId } : {}).then((r) => r.data);
export const getRecentAlerts = () =>
  api.get('/admin/alerts/recent').then((r) => r.data);

// ── Weather ───────────────────────────────────────────────────────────────
export const getCurrentWeather = (location: string) =>
  api.get(`/weather/current?location=${encodeURIComponent(location)}`).then((r) => r.data);
