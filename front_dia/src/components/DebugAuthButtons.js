import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../config';
import { clearAuthData, getToken, getUser } from '../services/storage';

/**
 * Temporary debug component to help with authentication issues
 * Add this to any screen to quickly check/clear auth
 */
const DebugAuthButtons = () => {
  const handleCheckAuth = async () => {
    const token = await getToken();
    const user = await getUser();
    
    Alert.alert(
      'Auth Status',
      `Token: ${token ? 'EXISTS ✓' : 'MISSING ✗'}\n` +
      `Token Length: ${token?.length || 0}\n` +
      `User: ${user ? 'EXISTS ✓' : 'MISSING ✗'}\n` +
      `User Email: ${user?.email || 'N/A'}`,
      [{ text: 'OK' }]
    );
    
    console.log('=== AUTH DEBUG ===');
    console.log('Token:', token ? token.substring(0, 50) + '...' : 'NONE');
    console.log('User:', user);
    console.log('==================');
  };

  const handleClearAuth = async () => {
    Alert.alert(
      'Clear Authentication',
      'This will log you out. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await clearAuthData();
            Alert.alert('Success', 'Authentication cleared. Please restart the app or navigate away and back.');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🐛 Debug Tools</Text>
      <TouchableOpacity style={styles.button} onPress={handleCheckAuth}>
        <Text style={styles.buttonText}>Check Auth Status</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.button, styles.dangerButton]} onPress={handleClearAuth}>
        <Text style={[styles.buttonText, styles.dangerText]}>Clear Auth & Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
    backgroundColor: '#fff3cd',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: '#ffc107',
    marginVertical: SPACING.sm,
  },
  title: {
    fontSize: FONTS.sizes.sm,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: SPACING.sm,
  },
  button: {
    backgroundColor: COLORS.white,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.light,
  },
  dangerButton: {
    borderColor: COLORS.error,
  },
  buttonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    textAlign: 'center',
    fontWeight: '600',
  },
  dangerText: {
    color: COLORS.error,
  },
});

export default DebugAuthButtons;



