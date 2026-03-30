import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context';
import { COLORS } from '../config';
import { Logo } from '../components';

export default function Index() {
  const router = useRouter();
  const { isAuthenticated, isLoading, onboardingComplete } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        if (!onboardingComplete) {
          router.replace('/onboarding');
        } else {
          router.replace('/home');
        }
      } else {
        router.replace('/login');
      }
    }
  }, [isAuthenticated, isLoading, onboardingComplete]);

  // Show loading screen while checking auth status
  return (
    <View style={styles.container}>
      {/* Decorative yellow elements - various sizes */}
      <View style={styles.yellowCircle1} />
      <View style={styles.yellowCircle2} />
      <View style={styles.yellowCircle3} />
      <View style={styles.yellowCircle4} />
      <View style={styles.yellowCircle5} />
      <View style={styles.yellowDot1} />
      <View style={styles.yellowDot2} />
      <View style={styles.yellowDot3} />
      
      <Logo size={150} />
      <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  loader: {
    marginTop: 20,
  },
  yellowCircle1: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: COLORS.secondary,
    opacity: 0.12,
    overflow: 'hidden',
  },
  yellowCircle2: {
    position: 'absolute',
    bottom: -80,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: COLORS.secondary,
    opacity: 0.08,
    overflow: 'hidden',
  },
  yellowCircle3: {
    position: 'absolute',
    top: '40%',
    right: -90,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: COLORS.secondary,
    opacity: 0.09,
    overflow: 'hidden',
  },
  yellowCircle4: {
    position: 'absolute',
    top: '20%',
    left: -50,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.secondary,
    opacity: 0.1,
    overflow: 'hidden',
  },
  yellowCircle5: {
    position: 'absolute',
    bottom: '25%',
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.secondary,
    opacity: 0.07,
    overflow: 'hidden',
  },
  yellowDot1: {
    position: 'absolute',
    top: '15%',
    right: 40,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.secondary,
    opacity: 0.2,
    overflow: 'hidden',
  },
  yellowDot2: {
    position: 'absolute',
    bottom: '35%',
    left: 30,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.secondary,
    opacity: 0.15,
    overflow: 'hidden',
  },
  yellowDot3: {
    position: 'absolute',
    top: '65%',
    right: 25,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.secondary,
    opacity: 0.18,
    overflow: 'hidden',
  },
});

