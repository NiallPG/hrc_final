import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Storage keys
const STORAGE_KEYS = {
  TOKEN: 'auth_token',
  USER: 'user_data',
};

// Platform-aware storage functions
const isWeb = Platform.OS === 'web';

// Helper functions for web storage
const webStorage = {
  setItem: async (key, value) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(key, value);
      return true;
    }
    throw new Error('localStorage is not available');
  },
  getItem: async (key) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem(key);
    }
    return null;
  },
  removeItem: async (key) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(key);
      return true;
    }
    throw new Error('localStorage is not available');
  }
};

// Token management
export const saveToken = async (token) => {
  try {
    if (isWeb) {
      await webStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } else {
      await SecureStore.setItemAsync(STORAGE_KEYS.TOKEN, token);
    }
    console.log('Token saved successfully');
    return true;
  } catch (error) {
    console.error('Error saving token:', error);
    return false;
  }
};

export const getToken = async () => {
  try {
    let token;
    if (isWeb) {
      token = await webStorage.getItem(STORAGE_KEYS.TOKEN);
    } else {
      token = await SecureStore.getItemAsync(STORAGE_KEYS.TOKEN);
    }
    return token;
  } catch (error) {
    console.error('Error getting token:', error);
    return null;
  }
};

export const removeToken = async () => {
  try {
    if (isWeb) {
      await webStorage.removeItem(STORAGE_KEYS.TOKEN);
    } else {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN);
    }
    console.log('Token removed successfully');
    return true;
  } catch (error) {
    console.error('Error removing token:', error);
    return false;
  }
};

// User data management
export const saveUser = async (user) => {
  try {
    const userString = JSON.stringify(user);
    if (isWeb) {
      await webStorage.setItem(STORAGE_KEYS.USER, userString);
    } else {
      await SecureStore.setItemAsync(STORAGE_KEYS.USER, userString);
    }
    console.log('User saved successfully');
    return true;
  } catch (error) {
    console.error('Error saving user:', error);
    return false;
  }
};

export const getUser = async () => {
  try {
    let userString;
    if (isWeb) {
      userString = await webStorage.getItem(STORAGE_KEYS.USER);
    } else {
      userString = await SecureStore.getItemAsync(STORAGE_KEYS.USER);
    }
    const user = userString ? JSON.parse(userString) : null;
    return user;
  } catch (error) {
    console.error('Error getting user:', error);
    return null;
  }
};

export const removeUser = async () => {
  try {
    if (isWeb) {
      await webStorage.removeItem(STORAGE_KEYS.USER);
    } else {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.USER);
    }
    console.log('User removed successfully');
    return true;
  } catch (error) {
    console.error('Error removing user:', error);
    return false;
  }
};

// Clear all auth data
export const clearAuthData = async () => {
  try {
    await removeToken();
    await removeUser();
    console.log('All auth data cleared successfully');
    return true;
  } catch (error) {
    console.error('Error clearing auth data:', error);
    return false;
  }
};

