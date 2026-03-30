import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context';
import { LoginScreen } from '../screens';

export default function Login() {
  const router = useRouter();
  const { isAuthenticated, onboardingComplete } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      if (!onboardingComplete) {
        router.replace('/onboarding');
      } else {
        router.replace('/home');
      }
    }
  }, [isAuthenticated, onboardingComplete]);

  return <LoginScreen />;
}

