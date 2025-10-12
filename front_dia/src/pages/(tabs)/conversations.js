import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS, SPACING, FONTS } from '../../config';

export default function ConversationsScreen() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Conversation History</Text>
        <Text style={styles.subtitle}>Review your past practice sessions</Text>
        
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            This page will allow users to:
          </Text>
          <Text style={styles.bulletPoint}>• View a chronological list of all past practice conversations</Text>
          <Text style={styles.bulletPoint}>• See details about each scenario practiced</Text>
          <Text style={styles.bulletPoint}>• Review conversation transcripts and AI suggestions given</Text>
          <Text style={styles.bulletPoint}>• Track progress over time with metrics and analytics</Text>
          <Text style={styles.bulletPoint}>• Revisit and replay previous scenarios</Text>
          <Text style={styles.bulletPoint}>• Access notes and reflections from past sessions</Text>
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

