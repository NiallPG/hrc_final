import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS, SPACING, FONTS } from '../../config';

export default function ScenariosScreen() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Practice Scenarios</Text>
        <Text style={styles.subtitle}>Choose a workplace conversation to practice</Text>
        
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>
            This page will enable users to:
          </Text>
          <Text style={styles.bulletPoint}>• Browse workplace scenario categories (e.g., Requesting a Raise, Addressing Missed Deadlines, Conflict Resolution)</Text>
          <Text style={styles.bulletPoint}>• Select a specific scenario to practice</Text>
          <Text style={styles.bulletPoint}>• Access guided conversation flow with AI suggestions</Text>
          <Text style={styles.bulletPoint}>• Practice dialogues in a safe, simulated environment</Text>
          <Text style={styles.bulletPoint}>• Get real-time AI feedback and alternative phrasing suggestions</Text>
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

