import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';
import { getStoredToken } from '../utils/tokenStorage';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status || 0;
    const requestUrl = error.config?.url || '';
    if (
      status === 401 &&
      !requestUrl.includes('/auth/login') &&
      !requestUrl.includes('/auth/register')
    ) {
      window.dispatchEvent(new CustomEvent('smartstock:unauthorized'));
    }

    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server. Ensure the backend is running.');
    const normalized = new Error(message);
    normalized.statusCode = status;
    normalized.details = error.response?.data?.details || null;
    return Promise.reject(normalized);
  }
);

export default apiClient;
