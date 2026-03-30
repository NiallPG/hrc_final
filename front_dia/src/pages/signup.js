import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context';
import { SignupScreen } from '../screens';

export default function Signup() {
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

  return <SignupScreen />;
}

