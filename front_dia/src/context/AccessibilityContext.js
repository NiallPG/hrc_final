import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { userAPI } from '../services/api';
import { useAuth } from './AuthContext';

const AccessibilityContext = createContext({});

const FONT_SCALE_MAP = {
  small: 0.85,
  medium: 1,
  large: 1.2,
  extraLarge: 1.4,
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};

export const AccessibilityProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [fontSize, setFontSize] = useState('medium');
  const [highContrast, setHighContrast] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadSettings();
    }
  }, [isAuthenticated]);

  const loadSettings = async () => {
    try {
      const response = await userAPI.getSettings();
      if (response.success && response.data) {
        if (response.data.fontSize) setFontSize(response.data.fontSize);
        if (response.data.highContrast !== undefined) setHighContrast(response.data.highContrast);
      }
    } catch (error) {
      console.warn('Failed to load accessibility settings:', error.message);
    }
  };

  const updateFontSize = useCallback(async (newSize) => {
    setFontSize(newSize);
    try {
      await userAPI.updateSettings({ fontSize: newSize });
    } catch (error) {
      console.warn('Failed to save font size setting:', error.message);
    }
  }, []);

  const updateHighContrast = useCallback(async (enabled) => {
    setHighContrast(enabled);
    try {
      await userAPI.updateSettings({ highContrast: enabled });
    } catch (error) {
      console.warn('Failed to save high contrast setting:', error.message);
    }
  }, []);

  const fontScale = FONT_SCALE_MAP[fontSize] || 1;

  const value = {
    fontSize,
    fontScale,
    highContrast,
    updateFontSize,
    updateHighContrast,
    isLoading,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
};

export default AccessibilityContext;
