import apiClient from './apiClient';

export const transactionService = {
  list: (params) => apiClient.get('/transactions', { params }),
  recordStockIn: (payload) => apiClient.post('/transactions/stock-in', payload),
  recordStockOut: (payload) => apiClient.post('/transactions/stock-out', payload),
  create: (payload) => apiClient.post('/transactions', payload),
};

export const notifyInventoryUpdated = () => {
  window.dispatchEvent(new CustomEvent('smartstock:inventory-updated'));
};

