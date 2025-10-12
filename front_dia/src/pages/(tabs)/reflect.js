import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS, SPACING, FONTS } from '../../config';

export default function ReflectScreen() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Reflect & Insights</Text>
        <Text style={styles.subtitle}>Learn from your practice sessions</Text>
        
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            This page will provide users with:
          </Text>
          <Text style={styles.bulletPoint}>• Post-conversation reflection prompts and guided questions</Text>
          <Text style={styles.bulletPoint}>• Insights on communication patterns and areas for improvement</Text>
          <Text style={styles.bulletPoint}>• Personalized feedback based on practice sessions</Text>
          <Text style={styles.bulletPoint}>• Tips and strategies for effective workplace communication</Text>
          <Text style={styles.bulletPoint}>• Progress tracking with strengths and growth opportunities</Text>
          <Text style={styles.bulletPoint}>• Option to journal reflections for future reference</Text>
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

