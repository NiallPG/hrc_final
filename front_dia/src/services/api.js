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
      console.log('✅ Token added to request:', config.url);
    } else {
      console.warn('⚠️ No token found for request:', config.url);
    }
    return config;
  },
  (error) => {
    console.error('❌ Request interceptor error:', error);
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
      
      // 401 is often expected (expired/invalid session); warn avoids RN LogBox redbox
      if (error.response.status === 401) {
        console.warn('🔒 Authentication (401):', {
          url: error.config?.url,
          message: errorMessage,
          hasAuthHeader: !!error.config?.headers?.Authorization,
        });
      }
      
      return Promise.reject({
        message: errorMessage,
        status: error.response.status,
        data: error.response.data,
      });
    } else if (error.request) {
      // Request made but no response
      // debugging expo stuff, can remove later
      const baseURL = error.config?.baseURL || API_CONFIG.BASE_URL;
      const url = error.config?.url || '';
      const fullURL = `${baseURL}${url}`;
      
      console.error('❌ Network Error:', {
        url: fullURL,
        message: 'Connection refused. Make sure:',
        tips: [
          '1. Backend server is running (check backend terminal)',
          '2. Backend URL is correct in src/config/api.js',
          '3. If using physical device, use your computer\'s IP address',
          '4. If using emulator, use 10.0.2.2:4000 (Android) or localhost:4000 (iOS)',
        ]
      });
      
      return Promise.reject({
        message: `Cannot connect to server at ${fullURL}. Please ensure the backend is running and the URL is correct.`,
        status: 0,
        url: fullURL,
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

// Conversation API methods
export const conversationAPI = {
  create: async (data) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.BASE, data);
  },

  extractContext: async (description) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.EXTRACT_CONTEXT, { description });
  },
  
  getAll: async () => {
    return apiClient.get(API_ENDPOINTS.CONVERSATIONS.BASE);
  },
  
  getById: async (id) => {
    return apiClient.get(API_ENDPOINTS.CONVERSATIONS.BY_ID(id));
  },
  
  start: async (id) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.START(id));
  },
  
  respond: async (id, message, isCustomMessage = false) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.RESPOND(id), {
      message,
      isCustomMessage,
    });
  },

  nextSuggestions: async (id) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.NEXT_SUGGESTIONS(id));
  },

  getFeedback: async (id, message) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.FEEDBACK(id), {
      message,
    });
  },
  
  complete: async (id) => {
    return apiClient.patch(API_ENDPOINTS.CONVERSATIONS.COMPLETE(id));
  },
  
  delete: async (id) => {
    return apiClient.delete(API_ENDPOINTS.CONVERSATIONS.BY_ID(id));
  },
  
  // New reflective insights endpoints
  end: async (id) => {
    return apiClient.patch(API_ENDPOINTS.CONVERSATIONS.END(id));
  },
  
  addNotes: async (id, notes) => {
    return apiClient.patch(API_ENDPOINTS.CONVERSATIONS.NOTES(id), { notes });
  },
  
  addRating: async (id, rating) => {
    return apiClient.patch(API_ENDPOINTS.CONVERSATIONS.RATING(id), { rating });
  },
  
  analyze: async (id) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.ANALYZE(id));
  },
  
  compare: async (conversationIdA, conversationIdB) => {
    return apiClient.post(API_ENDPOINTS.CONVERSATIONS.COMPARE, {
      conversationIdA,
      conversationIdB,
    });
  },
};

// User API methods (profile, settings, personality)
export const userAPI = {
  getProfile: async () => {
    return apiClient.get(API_ENDPOINTS.USER.PROFILE);
  },

  updateProfile: async (data) => {
    return apiClient.patch(API_ENDPOINTS.USER.PROFILE, data);
  },

  getSettings: async () => {
    return apiClient.get(API_ENDPOINTS.USER.SETTINGS);
  },

  updateSettings: async (data) => {
    return apiClient.patch(API_ENDPOINTS.USER.SETTINGS, data);
  },

  getPersonalitySummary: async () => {
    return apiClient.get(API_ENDPOINTS.USER.PERSONALITY_SUMMARY);
  },

  refreshPersonalitySummary: async () => {
    return apiClient.post(API_ENDPOINTS.USER.PERSONALITY_SUMMARY_REFRESH);
  },

  getPersonalityProfile: async () => {
    return apiClient.get(API_ENDPOINTS.USER.PERSONALITY_PROFILE);
  },

  refreshPersonalityProfile: async () => {
    return apiClient.post(API_ENDPOINTS.USER.PERSONALITY_PROFILE_REFRESH);
  },

  getOnboarding: async () => {
    return apiClient.get(API_ENDPOINTS.USER.ONBOARDING);
  },

  updateOnboarding: async (data) => {
    return apiClient.patch(API_ENDPOINTS.USER.ONBOARDING, data);
  },

  completeOnboarding: async () => {
    return apiClient.post(API_ENDPOINTS.USER.ONBOARDING_COMPLETE);
  },

  skipOnboarding: async () => {
    return apiClient.post(API_ENDPOINTS.USER.ONBOARDING_SKIP);
  },
};

// Notification API methods
export const notificationAPI = {
  getAll: async (page = 1, limit = 20) => {
    return apiClient.get(API_ENDPOINTS.NOTIFICATIONS.BASE, {
      params: { page, limit },
    });
  },

  getUnreadCount: async () => {
    return apiClient.get(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
  },

  markAsRead: async (id) => {
    return apiClient.patch(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
  },

  markAllAsRead: async () => {
    return apiClient.patch(API_ENDPOINTS.NOTIFICATIONS.READ_ALL);
  },
};

// Metrics API methods
export const metricsAPI = {
  getOverview: async () => {
    return apiClient.get(API_ENDPOINTS.METRICS.OVERVIEW);
  },

  getActivity: async (period = 'weekly', range = 12) => {
    return apiClient.get(API_ENDPOINTS.METRICS.ACTIVITY, {
      params: { period, range },
    });
  },

  getRatings: async () => {
    return apiClient.get(API_ENDPOINTS.METRICS.RATINGS);
  },

  getProgress: async () => {
    return apiClient.get(API_ENDPOINTS.METRICS.PROGRESS);
  },
};

export default apiClient;

