import React from 'react';
import { Stack } from 'expo-router';
import { AuthProvider } from '../context';
import { AccessibilityProvider } from '../context';

export default function RootLayout() {
  return (
    <AuthProvider>
      <AccessibilityProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="home" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AccessibilityProvider>
    </AuthProvider>
  );
}

