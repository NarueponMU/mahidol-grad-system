import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Inject the current mock role into every request
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const role = localStorage.getItem('mock_role') || 'staff';
    config.headers['X-Mock-Role'] = role;
  }
  return config;
});

// Global response error handler
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
