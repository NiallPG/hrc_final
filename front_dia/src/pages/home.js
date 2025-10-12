import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
    } else {
      // Redirect to tabs navigation after successful login
      router.replace('/(tabs)/dashboard');
    }
  }, [isAuthenticated]);

  return null;
}

