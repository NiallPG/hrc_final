import React from 'react';
import { Tabs } from 'expo-router';
import { HomeIcon, MessageIcon, HistoryIcon, BulbIcon, UserIcon } from '../../components';
import { COLORS } from '../../config';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.text.secondary,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.light,
          borderTopWidth: 1,
          height: 70,
          paddingBottom: 8,
          paddingTop: 5,
        },
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: -2,
        },
        tabBarIconStyle: {
          marginTop: 2,
        },
      }}
    >
    <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarAccessibilityLabel: 'Home tab',
          tabBarIcon: ({ color }) => (
            <HomeIcon color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="scenarios"
        options={{
          title: 'Practice',
          tabBarAccessibilityLabel: 'Practice tab',
          tabBarIcon: ({ color }) => (
            <MessageIcon color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="conversations"
        options={{
          title: 'History',
          tabBarAccessibilityLabel: 'History tab',
          tabBarIcon: ({ color }) => (
            <HistoryIcon color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="reflect"
        options={{
          title: 'Insights',
          tabBarAccessibilityLabel: 'Insights tab',
          tabBarIcon: ({ color }) => (
            <BulbIcon color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Settings',
          tabBarAccessibilityLabel: 'Settings tab',
          tabBarIcon: ({ color }) => (
            <UserIcon color={color} size={24} />
          ),
        }}
      />
    </Tabs>
  );
}

