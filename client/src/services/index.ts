import api from './api';

export const authService = {
  register: (data: { name: string; email: string; password: string; role?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: { name?: string; avatar?: string }) =>
    api.put('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/change-password', data),
};

export const businessService = {
  getProfile: () => api.get('/business'),
  saveProfile: (data: object) => api.post('/business', data),
};

export const complianceService = {
  getAll: (params?: object) => api.get('/compliance', { params }),
  getStats: () => api.get('/compliance/stats'),
  getOne: (id: string) => api.get(`/compliance/${id}`),
  create: (data: object) => api.post('/compliance', data),
  update: (id: string, data: object) => api.put(`/compliance/${id}`, data),
  delete: (id: string) => api.delete(`/compliance/${id}`),
};

export const documentService = {
  getAll: (params?: object) => api.get('/documents', { params }),
  getExpiring: () => api.get('/documents/expiring'),
  upload: (formData: FormData) =>
    api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, data: object) => api.put(`/documents/${id}`, data),
  delete: (id: string) => api.delete(`/documents/${id}`),
};

export const notificationService = {
  getAll: () => api.get('/notifications'),
  markAllRead: () => api.put('/notifications/read-all'),
  markOneRead: (id: string) => api.put(`/notifications/${id}/read`),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

export const regulatoryService = {
  getAll: (params?: object) => api.get('/regulatory', { params }),
  getOne: (id: string) => api.get(`/regulatory/${id}`),
  create: (data: object) => api.post('/regulatory', data),
  update: (id: string, data: object) => api.put(`/regulatory/${id}`, data),
  delete: (id: string) => api.delete(`/regulatory/${id}`),
};

export const adminService = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: (params?: object) => api.get('/admin/users', { params }),
  updateUser: (id: string, data: object) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  getRules: () => api.get('/admin/compliance-rules'),
  createRule: (data: object) => api.post('/admin/compliance-rules', data),
  updateRule: (id: string, data: object) => api.put(`/admin/compliance-rules/${id}`, data),
  deleteRule: (id: string) => api.delete(`/admin/compliance-rules/${id}`),
  broadcast: (data: object) => api.post('/admin/broadcast', data),
};

export const reportService = {
  generate: (type: string) => api.get(`/reports/${type}`),
};

export const aiService = {
  chat: (message: string, language = 'en') => api.post('/ai/chat', { message, language }),
};

export const documentAIService = {
  analyze: (formData: FormData) =>
    api.post('/document-ai/analyze', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  confirm: (data: { documentId?: string; complianceId?: string }) =>
    api.post('/document-ai/confirm', data),
};

export const journeyService = {
  getJourney: () => api.get('/journey'),
};

export const documentVerifyService = {
  verify: (id: string) => api.put(`/documents/${id}/verify`),
};
