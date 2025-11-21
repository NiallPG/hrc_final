// API Configuration
const API_CONFIG = {
  // Update this to your backend URL
  // For local development: 'http://localhost:4000' or your machine's IP address
  // For production: your deployed backend URL
  BASE_URL: "http://10.21.121.109:4000",
  API_VERSION: "/api",
  TIMEOUT: 15000,
};

export const API_ENDPOINTS = {
  AUTH: {
    SIGNUP: "/auth/signup",
    LOGIN: "/auth/login",
    ME: "/auth/me",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
    CHANGE_PASSWORD: "/auth/change-password",
  },
  CONVERSATIONS: {
    BASE: "/conversations",
    START: (id) => `/conversations/${id}/start`,
    RESPOND: (id) => `/conversations/${id}/respond`,
    FEEDBACK: (id) => `/conversations/${id}/feedback`,
    COMPLETE: (id) => `/conversations/${id}/complete`,
    BY_ID: (id) => `/conversations/${id}`,
  },
};

export default API_CONFIG;
