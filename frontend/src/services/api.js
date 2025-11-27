import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance
const apiClient = axios.create({
  baseURL: API,
});

// Add token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (username, password) => 
    apiClient.post('/auth/login', { username, password }),
  getMe: () => 
    apiClient.get('/auth/me'),
};

// Öğrenci API
export const ogrenciAPI = {
  getAll: (bolum) => 
    apiClient.get('/ogrenciler', { params: { bolum } }),
  getById: (id) => 
    apiClient.get(`/ogrenciler/${id}`),
  create: (data) => 
    apiClient.post('/ogrenciler', data),
  update: (id, data) => 
    apiClient.put(`/ogrenciler/${id}`, data),
  delete: (id) => 
    apiClient.delete(`/ogrenciler/${id}`),
  updateTytKonu: (ogrenciId, konuId, data) => 
    apiClient.put(`/ogrenciler/${ogrenciId}/tyt-konular/${konuId}`, data),
  updateAytKonu: (ogrenciId, konuId, data) => 
    apiClient.put(`/ogrenciler/${ogrenciId}/ayt-konular/${konuId}`, data),
};

// Görev API
export const gorevAPI = {
  create: (ogrenciId, data) => 
    apiClient.post(`/ogrenciler/${ogrenciId}/gorevler`, data),
  update: (ogrenciId, gorevId, data) => 
    apiClient.put(`/ogrenciler/${ogrenciId}/gorevler/${gorevId}`, data),
  delete: (ogrenciId, gorevId) => 
    apiClient.delete(`/ogrenciler/${ogrenciId}/gorevler/${gorevId}`),
};

// Deneme Sonucu API
export const denemeSonucuAPI = {
  create: (ogrenciId, data) => 
    apiClient.post(`/ogrenciler/${ogrenciId}/deneme-sonuclari`, data),
  delete: (ogrenciId, sonucId) => 
    apiClient.delete(`/ogrenciler/${ogrenciId}/deneme-sonuclari/${sonucId}`),
};

// Ders API
export const dersAPI = {
  getAll: (params) => 
    apiClient.get('/dersler', { params }),
  create: (data) => 
    apiClient.post('/dersler', data),
  delete: (id) => 
    apiClient.delete(`/dersler/${id}`),
};

// Konu API
export const konuAPI = {
  getAll: (params) => 
    apiClient.get('/konular', { params }),
  create: (data) => 
    apiClient.post('/konular', data),
  delete: (id) => 
    apiClient.delete(`/konular/${id}`),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => 
    apiClient.get('/dashboard/stats'),
};

// Exam Templates API
export const examTemplateAPI = {
  getTemplate: (sinavTipi, bolum) => 
    apiClient.get(`/exam-templates/${sinavTipi}`, { params: { bolum } }),
};

// Çalışma Kaydı API
export const calismaAPI = {
  create: (ogrenciId, data) => 
    apiClient.post(`/ogrenciler/${ogrenciId}/calisma-kayitlari`, data),
  getOzet: (ogrenciId, gunSayisi = 7) => 
    apiClient.get(`/ogrenciler/${ogrenciId}/calisma-ozeti`, { params: { gun_sayisi: gunSayisi } }),
};

// Hedef API
export const hedefAPI = {
  create: (ogrenciId, data) => 
    apiClient.post(`/ogrenciler/${ogrenciId}/hedefler`, data),
};

// Takvim API
export const takvimAPI = {
  getAll: (params) => 
    apiClient.get('/takvim', { params }),
  create: (data) => 
    apiClient.post('/takvim', data),
  update: (id, data) => 
    apiClient.put(`/takvim/${id}`, data),
  delete: (id) => 
    apiClient.delete(`/takvim/${id}`),
};

export default apiClient;
