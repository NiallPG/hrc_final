// API Configuration
const API_CONFIG = {
  // Update this to your backend URL
  // For local development:
  //   - Physical device: Use your computer's IP address (e.g., 'http://192.168.1.100:4000')
  //   - Android emulator: 'http://10.0.2.2:4000'
  //   - iOS simulator: 'http://localhost:4000'
  //   - Expo Go on same network: Use your computer's local IP (find with: ipconfig on Windows, ifconfig on Mac/Linux)
  // For production: your deployed backend URL
  // Change this to match your setup:
  // - For web/emulator: 'http://localhost:4000'
  // - For physical device: 'http://YOUR_COMPUTER_IP:4000' (run: node scripts/get-ip.js to find it)
  // - For Android emulator: 'http://10.0.2.2:4000'
  BASE_URL: "http://10.183.70.182:4000",
  API_VERSION: "/api",
  TIMEOUT: 60000, // 60 seconds - increased for GPT response generation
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
    EXTRACT_CONTEXT: "/conversations/extract-context",
    START: (id) => `/conversations/${id}/start`,
    RESPOND: (id) => `/conversations/${id}/respond`,
    NEXT_SUGGESTIONS: (id) => `/conversations/${id}/next-suggestions`,
    FEEDBACK: (id) => `/conversations/${id}/feedback`,
    COMPLETE: (id) => `/conversations/${id}/complete`,
    BY_ID: (id) => `/conversations/${id}`,
    END: (id) => `/conversations/${id}/end`,
    NOTES: (id) => `/conversations/${id}/notes`,
    RATING: (id) => `/conversations/${id}/rating`,
    ANALYZE: (id) => `/conversations/${id}/analyze`,
    COMPARE: "/conversations/compare",
  },
  USER: {
    PROFILE: "/user/profile",
    SETTINGS: "/user/settings",
    PERSONALITY_SUMMARY: "/user/personality-summary",
    PERSONALITY_SUMMARY_REFRESH: "/user/personality-summary/refresh",
    PERSONALITY_PROFILE: "/user/personality-profile",
    PERSONALITY_PROFILE_REFRESH: "/user/personality-profile/refresh",
    ONBOARDING: "/user/onboarding",
    ONBOARDING_COMPLETE: "/user/onboarding/complete",
    ONBOARDING_SKIP: "/user/onboarding/skip",
  },
  NOTIFICATIONS: {
    BASE: "/notifications",
    UNREAD_COUNT: "/notifications/unread-count",
    MARK_READ: (id) => `/notifications/${id}/read`,
    READ_ALL: "/notifications/read-all",
  },
  METRICS: {
    OVERVIEW: "/metrics/overview",
    ACTIVITY: "/metrics/activity",
    RATINGS: "/metrics/ratings",
    PROGRESS: "/metrics/progress",
  },
};

export default API_CONFIG;
