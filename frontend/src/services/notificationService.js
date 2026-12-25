import apiClient from './apiClient';

export const notificationService = {
  list: (filter = 'active') => apiClient.get('/notifications', { params: { filter } }),
  markAsRead: (id) => apiClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () => apiClient.patch('/notifications/read-all'),
};

