import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context';
import { SignupScreen } from '../screens';

export default function Signup() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/home');
    }
  }, [isAuthenticated]);

  return <SignupScreen />;
}

