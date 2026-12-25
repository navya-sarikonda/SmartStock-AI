import apiClient from './apiClient';

export const supplierService = {
  list: (params) => apiClient.get('/suppliers', { params }),
  getById: (id) => apiClient.get(`/suppliers/${id}`),
  create: (payload) => apiClient.post('/suppliers', payload),
  update: (id, payload) => apiClient.patch(`/suppliers/${id}`, payload),
  remove: (id) => apiClient.delete(`/suppliers/${id}`),
};
