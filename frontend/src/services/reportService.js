import apiClient from './apiClient';

export const reportService = {
  generate: (params) => apiClient.get('/reports', { params }),
  getTypes: () => apiClient.get('/reports/types'),
};

