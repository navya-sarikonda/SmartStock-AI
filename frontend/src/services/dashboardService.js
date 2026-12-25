import apiClient from './apiClient';

export const dashboardService = {
  getOverview: () => apiClient.get('/dashboard/overview'),
};

