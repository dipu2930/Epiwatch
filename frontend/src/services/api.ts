import axios from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT from Zustand state
import { useAuthStore } from '../store/authStore';
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — only show errors, no redirect
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error || 'Something went wrong';
    if (err.response?.status === 401) {
      // Avoid spamming toasts if multiple requests fail at once
      if (!window.location.pathname.includes('/login')) {
         toast.error('Session expired. Please log in again.');
         useAuthStore.getState().logout();
         window.location.href = '/login';
      }
    } else {
      toast.error(message);
    }
    return Promise.reject(err);
  }
);

// ─── Auth ────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then(r => r.data),
  registerDoctor: (data: any) => 
    api.post('/auth/register-doctor', data).then(r => r.data),
  me: () => api.get('/auth/me').then(r => r.data),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('epiwatch-auth');
  }
};

// ─── Dashboard ───────────────────────────────────────────────
export const dashboardApi = {
  metrics: () => api.get('/dashboard/metrics').then(r => r.data),
  trend: (days = 30) => api.get(`/dashboard/trend?days=${days}`).then(r => r.data),
  diseaseDistribution: () => api.get('/dashboard/disease-distribution').then(r => r.data),
  stateSummary: () => api.get('/dashboard/state-summary').then(r => r.data),
  activityFeed: (limit = 10) => api.get(`/dashboard/activity-feed?limit=${limit}`).then(r => r.data),
};

// ─── Alerts ──────────────────────────────────────────────────
export const alertsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/alerts', { params }).then(r => r.data),
  unreadCount: () => api.get('/alerts/unread-count').then(r => r.data),
  markRead: (id: string) => api.patch(`/alerts/${id}/read`).then(r => r.data),
  resolve: (id: string) => api.patch(`/alerts/${id}/resolve`).then(r => r.data),
  create: (data: any) => api.post('/alerts', data).then(r => r.data),
};

// ─── Outbreaks ───────────────────────────────────────────────
export const outbreaksApi = {
  list: (params?: Record<string, any>) =>
    api.get('/outbreaks', { params }).then(r => r.data),
  get: (id: string) => api.get(`/outbreaks/${id}`).then(r => r.data),
  create: (data: any) => api.post('/outbreaks', data).then(r => r.data),
};

// ─── Cases ───────────────────────────────────────────────────
export const casesApi = {
  list: (params?: Record<string, any>) =>
    api.get('/cases', { params }).then(r => r.data),
  create: (data: any) => api.post('/cases', data).then(r => r.data),
  update: (id: string, data: any) => api.patch(`/cases/${id}`, data).then(r => r.data),
};

// ─── NLP ─────────────────────────────────────────────────────
export const nlpApi = {
  signals: (params?: Record<string, any>) =>
    api.get('/nlp/signals', { params }).then(r => r.data),
  keywordFrequency: (hours = 24) =>
    api.get(`/nlp/keyword-frequency?hours=${hours}`).then(r => r.data),
  languageDistribution: () => api.get('/nlp/language-distribution').then(r => r.data),
  analyze: (text: string, language?: string) =>
    api.post('/nlp/analyze', { text, language }).then(r => r.data),
  stats: () => api.get('/nlp/stats').then(r => r.data),
};

// ─── Predictions ─────────────────────────────────────────────
export const predictionsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/predictions', { params }).then(r => r.data),
  forecastChart: (params?: Record<string, any>) =>
    api.get('/predictions/forecast-chart', { params }).then(r => r.data),
  run: () => api.post('/predictions/run').then(r => r.data),
};

// ─── Weather ─────────────────────────────────────────────────
export const weatherApi = {
  list: (params?: Record<string, any>) =>
    api.get('/weather', { params }).then(r => r.data),
  correlation: () => api.get('/weather/correlation').then(r => r.data),
  riskMatrix: () => api.get('/weather/risk-matrix').then(r => r.data),
};

// ─── States ──────────────────────────────────────────────────
export const statesApi = {
  list: () => api.get('/states').then(r => r.data),
  districts: (id: number) => api.get(`/states/${id}/districts`).then(r => r.data),
  outbreaks: (id: number) => api.get(`/states/${id}/outbreaks`).then(r => r.data),
};

// ─── Reports ─────────────────────────────────────────────────
export const reportsApi = {
  summary: (params?: Record<string, any>) =>
    api.get('/reports/summary', { params }).then(r => r.data),
  exportCases: (params?: Record<string, any>) =>
    api.get('/reports/export/cases', { params, responseType: 'blob' }).then(r => r.data),
};

// ─── Users (Admin) ──────────────────────────────────────────
export const usersApi = {
  pending: () => api.get('/users/pending').then(r => r.data),
  approve: (id: string) => api.patch(`/users/${id}/approve`).then(r => r.data),
  reject: (id: string) => api.delete(`/users/${id}/reject`).then(r => r.data),
};

