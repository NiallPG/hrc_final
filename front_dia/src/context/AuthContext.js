import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI, userAPI } from '../services';
import { saveToken, getToken, saveUser, getUser, clearAuthData } from '../services';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(true);

  // Check if user is already logged in on app start
  useEffect(() => {
    checkAuthStatus();

    // Add a periodic check to detect manual storage clearing
    // This runs every 2 seconds to detect if storage was manually cleared
    const storageCheckInterval = setInterval(async () => {
      const token = await getToken();
      const savedUser = await getUser();
      
      // If we think we're authenticated but storage is empty, logout
      if (isAuthenticated && (!token || !savedUser)) {
        console.log('🚨 Storage cleared externally - logging out');
        setUser(null);
        setIsAuthenticated(false);
      }
    }, 2000);

    return () => clearInterval(storageCheckInterval);
  }, [isAuthenticated]);

  const checkAuthStatus = async () => {
    try {
      console.log('=== CHECKING AUTH STATUS ===');
      setIsLoading(true);
      const token = await getToken();
      const savedUser = await getUser();

      console.log('Token from storage:', token ? 'EXISTS' : 'NONE');
      console.log('User from storage:', savedUser ? savedUser.email : 'NONE');

      if (token && savedUser) {
        // Verify token is still valid by calling /me endpoint
        try {
          console.log('Verifying token with backend...');
          const response = await authAPI.getMe();
          if (response.success) {
            console.log('Token valid, user authenticated');
            setUser(response.data.user);
            setIsAuthenticated(true);
            // Check onboarding status
            try {
              const onboardingRes = await userAPI.getOnboarding();
              const isComplete = onboardingRes?.data?.isComplete ?? true;
              setOnboardingComplete(isComplete);
              console.log('Onboarding complete:', isComplete);
            } catch (e) {
              console.log('Could not fetch onboarding status, assuming complete');
              setOnboardingComplete(true);
            }
          } else {
            console.log('Token invalid, clearing auth data');
            // Token invalid, clear auth data
            await clearAuthData();
            setUser(null);
            setIsAuthenticated(false);
          }
        } catch (error) {
          console.log('Token verification failed, clearing auth data');
          // Token invalid or network error
          await clearAuthData();
          setUser(null);
          setIsAuthenticated(false);
        }
      } else {
        console.log('No token or user found, user not authenticated');
      }
      console.log('=== AUTH CHECK COMPLETED ===');
    } catch (error) {
      console.error('Error checking auth status:', error);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      console.log('=== LOGIN STARTED ===');
      const response = await authAPI.login({ email, password });
      
      if (response.success) {
        const { user, token } = response.data;
        console.log('Login successful, saving token and user...');
        
        // Save token and user data
        const tokenSaved = await saveToken(token);
        const userSaved = await saveUser(user);
        
        console.log('Token saved:', tokenSaved);
        console.log('User saved:', userSaved);
        
        // Update state
        setUser(user);
        setIsAuthenticated(true);
        
        console.log('=== LOGIN COMPLETED ===');
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        message: error.message || 'Login failed. Please try again.' 
      };
    }
  };

  const signup = async (name, email, password) => {
    try {
      console.log('=== SIGNUP STARTED ===');
      const response = await authAPI.signup({ name, email, password });
      
      if (response.success) {
        const { user, token } = response.data;
        console.log('Signup successful, saving token and user...');
        
        // Save token and user data
        const tokenSaved = await saveToken(token);
        const userSaved = await saveUser(user);
        
        console.log('Token saved:', tokenSaved);
        console.log('User saved:', userSaved);
        
        // Update state
        setUser(user);
        setIsAuthenticated(true);
        setOnboardingComplete(false);

        console.log('=== SIGNUP COMPLETED ===');
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || 'Signup failed' };
      }
    } catch (error) {
      console.error('Signup error:', error);
      return { 
        success: false, 
        message: error.message || 'Signup failed. Please try again.' 
      };
    }
  };

  const logout = async () => {
    try {
      console.log('=== LOGOUT STARTED ===');
      
      // Clear auth data from storage
      const clearResult = await clearAuthData();
      console.log('Clear auth data result:', clearResult);
      
      // Clear state
      setUser(null);
      setIsAuthenticated(false);
      
      console.log('=== LOGOUT COMPLETED ===');
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      // Even if there's an error, try to clear the state
      setUser(null);
      setIsAuthenticated(false);
      return { success: false, message: 'Logout failed' };
    }
  };

  const forgotPassword = async (email) => {
    try {
      const response = await authAPI.forgotPassword({ email });
      
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || 'Failed to send reset email' };
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      return { 
        success: false, 
        message: error.message || 'Failed to send reset email. Please try again.' 
      };
    }
  };

  const resetPassword = async (token, newPassword) => {
    try {
      const response = await authAPI.resetPassword({ token, newPassword });
      
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || 'Failed to reset password' };
      }
    } catch (error) {
      console.error('Reset password error:', error);
      return { 
        success: false, 
        message: error.message || 'Failed to reset password. Please try again.' 
      };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const response = await authAPI.changePassword({ currentPassword, newPassword });
      
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || 'Failed to change password' };
      }
    } catch (error) {
      console.error('Change password error:', error);
      return { 
        success: false, 
        message: error.message || 'Failed to change password. Please try again.' 
      };
    }
  };

  const refreshAuthStatus = async () => {
    console.log('🔄 Manually refreshing auth status...');
    await checkAuthStatus();
  };

  const updateUser = async (updates) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      await saveUser(updatedUser);
    }
  };

  const markOnboardingComplete = () => {
    setOnboardingComplete(true);
  };

  const value = {
    user,
    isLoading,
    isAuthenticated,
    onboardingComplete,
    login,
    signup,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
    refreshAuthStatus,
    updateUser,
    markOnboardingComplete,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;

