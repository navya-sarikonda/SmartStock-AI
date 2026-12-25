import apiClient from './apiClient';

export const movementService = {
  list: (params) => apiClient.get('/movements', { params }),
  create: (payload) => apiClient.post('/movements', payload),
};

