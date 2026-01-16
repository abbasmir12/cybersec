/**
 * API Client for CyberSec Training Platform
 * Handles all backend communication with JWT auth
 */

import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

// Create axios instance with auth interceptor
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const authApi = {
  register: async (email, password, username) => {
    const response = await api.post('/auth/register', { email, password, username });
    return response.data;
  },
  
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  
  guestAccess: async () => {
    const response = await api.post('/auth/guest');
    return response.data;
  },
  
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// ==================== LABS ====================
export const labsApi = {
  create: async (intent, difficulty = 'intermediate') => {
    const response = await api.post('/labs', { intent, difficulty });
    return response.data;
  },
  
  getAll: async () => {
    const response = await api.get('/labs');
    return response.data;
  },
  
  getById: async (labId) => {
    const response = await api.get(`/labs/${labId}`);
    return response.data;
  },
  
  start: async (labId) => {
    const response = await api.post(`/labs/${labId}/start`);
    return response.data;
  },
  
  sendRequest: async (labId, payload) => {
    const response = await api.post(`/labs/${labId}/request`, payload);
    return response.data;
  },
  
  submit: async (labId, payload, methodology, notes = null) => {
    const response = await api.post(`/labs/${labId}/submit`, {
      payload,
      methodology,
      notes,
    });
    return response.data;
  },
  
  evaluate: async (labId) => {
    const response = await api.post(`/labs/${labId}/evaluate`);
    return response.data;
  },
  
  getEvaluation: async (labId) => {
    const response = await api.get(`/labs/${labId}/evaluation`);
    return response.data;
  },
};

// ==================== HISTORY & STATS ====================
export const historyApi = {
  getHistory: async () => {
    const response = await api.get('/history');
    return response.data;
  },
  
  getStats: async () => {
    const response = await api.get('/stats');
    return response.data;
  },
};

export default api;
