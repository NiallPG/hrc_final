import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { getToken, getUser, clearAuthData, saveToken, saveUser } from '../services/storage';
import { useAuth } from '../context/AuthContext';

export default function StorageDebugPanel() {
  const { refreshAuthStatus, isAuthenticated } = useAuth();
  const [storageData, setStorageData] = useState({ token: null, user: null });
  const [lastUpdate, setLastUpdate] = useState(new Date().toLocaleTimeString());

  const refreshStorage = async () => {
    const token = await getToken();
    const user = await getUser();
    setStorageData({ token, user });
    setLastUpdate(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    refreshStorage();
    // Auto-refresh every 3 seconds to show real-time changes
    const interval = setInterval(refreshStorage, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleClearStorage = async () => {
    Alert.alert(
      'Clear Storage',
      'This will clear auth data and log you out. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            console.log('🗑️ Manually clearing storage via debug panel');
            await clearAuthData();
            await refreshStorage();
            await refreshAuthStatus(); // Trigger auth context to re-check
            Alert.alert('Success', 'Storage cleared! You should be redirected to login.');
          }
        }
      ]
    );
  };

  const handleTestSave = async () => {
    await saveToken('test-token-123');
    await saveUser({ id: 'test-id', email: 'test@example.com', name: 'Test User' });
    await refreshStorage();
    Alert.alert('Success', 'Test data saved!');
  };

  const handleForceLogout = async () => {
    Alert.alert(
      'Force Logout',
      'This simulates manual storage clearing from console',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Force Logout',
          style: 'destructive',
          onPress: async () => {
            console.log('🚨 FORCE LOGOUT - Simulating console storage clear');
            // Clear localStorage directly to simulate manual clearing
            if (typeof window !== 'undefined' && window.localStorage) {
              localStorage.removeItem('auth_token');
              localStorage.removeItem('user_data');
            }
            await refreshStorage();
            Alert.alert('Storage Cleared', 'App should detect and logout in ~2 seconds');
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔍 Storage Debug Panel</Text>
      <Text style={styles.lastUpdate}>Last updated: {lastUpdate} | Auth: {isAuthenticated ? '✅ YES' : '❌ NO'}</Text>
      
      <View style={styles.dataContainer}>
        <Text style={styles.label}>Token:</Text>
        <Text style={styles.value} numberOfLines={1} ellipsizeMode="middle">
          {storageData.token ? storageData.token.substring(0, 50) + '...' : '❌ NONE'}
        </Text>
        
        <Text style={styles.label}>User:</Text>
        <Text style={styles.value}>
          {storageData.user ? `✅ ${storageData.user.email || 'Unknown'}` : '❌ NONE'}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={refreshStorage}>
          <Text style={styles.buttonText}>🔄 Refresh</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.clearButton]} onPress={handleClearStorage}>
          <Text style={styles.buttonText}>🗑️ Clear</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={[styles.button, styles.testButton]} onPress={handleTestSave}>
          <Text style={styles.buttonText}>💾 Test Save</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.warningButton]} onPress={handleForceLogout}>
          <Text style={styles.buttonText}>⚠️ Force Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.info}>
        Platform: Web (localStorage) | Auto-refresh: 3s
      </Text>
      
      <Text style={styles.info}>
        "Force Logout" simulates console clearing
      </Text>
      
      <Text style={styles.info}>
        Open browser console (F12) to see detailed logs
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    margin: 10,
    borderWidth: 2,
    borderColor: '#007bff',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#007bff',
  },
  lastUpdate: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 15,
  },
  dataContainer: {
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 4,
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 5,
    color: '#212529',
  },
  value: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#495057',
    backgroundColor: '#e9ecef',
    padding: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  button: {
    flex: 1,
    backgroundColor: '#007bff',
    padding: 12,
    borderRadius: 4,
    alignItems: 'center',
  },
  testButton: {
    backgroundColor: '#28a745',
  },
  clearButton: {
    backgroundColor: '#dc3545',
  },
  warningButton: {
    backgroundColor: '#ff6b00',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  info: {
    fontSize: 11,
    color: '#6c757d',
    marginTop: 10,
    textAlign: 'center',
  },
});

