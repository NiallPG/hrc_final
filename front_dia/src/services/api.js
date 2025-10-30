import axios from 'axios';
import API_CONFIG, { API_ENDPOINTS } from '../config/api';
import { getToken } from './storage';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL + API_CONFIG.API_VERSION,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      // Server responded with error
      const errorMessage = error.response.data?.message || 'An error occurred';
      return Promise.reject({
        message: errorMessage,
        status: error.response.status,
        data: error.response.data,
      });
    } else if (error.request) {
      // Request made but no response
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        status: 0,
      });
    } else {
      // Something else happened
      return Promise.reject({
        message: error.message || 'An unexpected error occurred',
        status: -1,
      });
    }
  }
);

// Auth API methods
export const authAPI = {
  signup: async (data) => {
    return apiClient.post(API_ENDPOINTS.AUTH.SIGNUP, data);
  },
  
  login: async (data) => {
    return apiClient.post(API_ENDPOINTS.AUTH.LOGIN, data);
  },
  
  getMe: async () => {
    return apiClient.get(API_ENDPOINTS.AUTH.ME);
  },
  
  forgotPassword: async (data) => {
    return apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, data);
  },
  
  resetPassword: async (data) => {
    return apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, data);
  },
  
  changePassword: async (data) => {
    return apiClient.post(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, data);
  },
};

export default apiClient;

