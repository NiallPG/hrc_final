import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS, SPACING, FONTS } from '../../config';

export default function ProfileScreen() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Profile & Settings</Text>
        <Text style={styles.subtitle}>Manage your account and preferences</Text>
        
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            This page will allow users to:
          </Text>
          <Text style={styles.bulletPoint}>• View and edit profile information</Text>
          <Text style={styles.bulletPoint}>• Manage account settings and preferences</Text>
          <Text style={styles.bulletPoint}>• Configure notification preferences</Text>
          <Text style={styles.bulletPoint}>• Review privacy and security settings</Text>
          <Text style={styles.bulletPoint}>• Access help and support resources</Text>
          <Text style={styles.bulletPoint}>• View app version and legal information</Text>
          <Text style={styles.bulletPoint}>• Logout option with secure data handling</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 20,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xl,
  },
  placeholder: {
    backgroundColor: '#f5f5f5',
    padding: SPACING.lg,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  placeholderText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
    fontWeight: '600',
  },
  bulletPoint: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.sm,
    lineHeight: 20,
  },
});

