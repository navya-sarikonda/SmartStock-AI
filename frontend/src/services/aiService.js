import apiClient from './apiClient';

export const aiService = {
  getHistory: () => apiClient.get('/ai/history'),
  sendMessage: (message) => apiClient.post('/ai/chat', { message }),
  clearHistory: () => apiClient.delete('/ai/history'),
};

