/**
 * SECURITY TEST SUITE: Authentication & Token Handling
 *
 * Tests the authentication flow, token management, and secure storage
 * patterns used in the application.
 */

const fs = require('fs');
const path = require('path');

const API_SERVICE_PATH = path.resolve(__dirname, '../../services/api.js');
const STORAGE_PATH = path.resolve(__dirname, '../../services/storage.js');
const AUTH_CONTEXT_PATH = path.resolve(__dirname, '../../context/AuthContext.js');
const LOGIN_SCREEN_PATH = path.resolve(__dirname, '../../screens/LoginScreen.js');

const apiSource = fs.readFileSync(API_SERVICE_PATH, 'utf-8');
const storageSource = fs.readFileSync(STORAGE_PATH, 'utf-8');
const authSource = fs.readFileSync(AUTH_CONTEXT_PATH, 'utf-8');
const loginSource = fs.readFileSync(LOGIN_SCREEN_PATH, 'utf-8');

// ─── Token Handling ──────────────────────────────────────────────────────────
describe('SEC-AUTH-01: Token Storage Security', () => {
  test('uses expo-secure-store for native token storage', () => {
    expect(storageSource).toContain("import * as SecureStore from 'expo-secure-store'");
  });

  test('uses SecureStore.setItemAsync for saving tokens (encrypted)', () => {
    expect(storageSource).toContain('SecureStore.setItemAsync');
  });

  test('uses SecureStore.getItemAsync for reading tokens', () => {
    expect(storageSource).toContain('SecureStore.getItemAsync');
  });

  test('uses SecureStore.deleteItemAsync for clearing tokens', () => {
    expect(storageSource).toContain('SecureStore.deleteItemAsync');
  });

  test('has platform-aware storage (web vs native)', () => {
    expect(storageSource).toContain("Platform.OS === 'web'");
  });

  test('provides clearAuthData function for full cleanup on logout', () => {
    expect(storageSource).toContain('clearAuthData');
    expect(storageSource).toContain('removeToken');
    expect(storageSource).toContain('removeUser');
  });
});

// ─── Authorization Header ────────────────────────────────────────────────────
describe('SEC-AUTH-02: Authorization Header Security', () => {
  test('uses Bearer token scheme in Authorization header', () => {
    expect(apiSource).toContain('Bearer ${token}');
  });

  test('has request interceptor that attaches token automatically', () => {
    expect(apiSource).toContain('interceptors.request.use');
  });

  test('has response interceptor for handling auth errors', () => {
    expect(apiSource).toContain('interceptors.response.use');
  });

  test('handles 401 unauthorized responses explicitly', () => {
    expect(apiSource).toContain('status === 401');
  });

  test('sets Content-Type header to application/json', () => {
    expect(apiSource).toContain("'Content-Type': 'application/json'");
  });
});

// ─── Auth Context Security ───────────────────────────────────────────────────
describe('SEC-AUTH-03: Authentication Flow Security', () => {
  test('verifies token validity on app startup via /me endpoint', () => {
    expect(authSource).toContain('authAPI.getMe()');
  });

  test('clears auth data when token verification fails', () => {
    expect(authSource).toContain('clearAuthData');
    // Should clear data in the catch block
    expect(authSource).toContain('Token invalid');
  });

  test('trims email input before sending to API (prevents whitespace attacks)', () => {
    expect(loginSource).toContain('email.trim()');
  });

  test('clears state on logout (prevents stale session)', () => {
    expect(authSource).toContain('setUser(null)');
    expect(authSource).toContain('setIsAuthenticated(false)');
  });

  test('has periodic storage check to detect tampering', () => {
    expect(authSource).toContain('setInterval');
    expect(authSource).toContain('Storage cleared externally');
  });

  test('useAuth hook throws if used outside provider (prevents misuse)', () => {
    expect(authSource).toContain('useAuth must be used within an AuthProvider');
  });
});

// ─── Error Handling Security ─────────────────────────────────────────────────
describe('SEC-AUTH-04: Error Handling Security', () => {
  test('does not expose raw error stack traces to users', () => {
    // The error response should wrap errors, not expose raw stack
    expect(apiSource).toContain('errorMessage');
    expect(apiSource).not.toContain('error.stack');
  });

  test('error responses are structured objects (not raw strings)', () => {
    expect(apiSource).toContain('message: errorMessage');
    expect(apiSource).toContain('status: error.response.status');
  });

  test('network errors provide user-friendly messages', () => {
    expect(apiSource).toContain('Cannot connect to server');
  });
});
