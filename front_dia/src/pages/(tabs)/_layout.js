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
          height: 65,
          paddingBottom: 10,
          paddingTop: 10,
        },
        tabBarShowLabel: false,
        tabBarIconStyle: {
          marginTop: 5,
        },
      }}
    >
    <Tabs.Screen
        name="conversations"
        options={{
          title: 'History',
          tabBarIcon: ({ color }) => (
            <HistoryIcon color={color} size={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="scenarios"
        options={{
          title: 'Practice',
          tabBarIcon: ({ color }) => (
            <MessageIcon color={color} size={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <HomeIcon color={color} size={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="reflect"
        options={{
          title: 'Reflect',
          tabBarIcon: ({ color }) => (
            <BulbIcon color={color} size={28} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <UserIcon color={color} size={28} />
          ),
        }}
      />
    </Tabs>
  );
}

