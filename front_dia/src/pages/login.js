import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context';
import { LoginScreen } from '../screens';

export default function Login() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/home');
    }
  }, [isAuthenticated]);

  return <LoginScreen />;
}

