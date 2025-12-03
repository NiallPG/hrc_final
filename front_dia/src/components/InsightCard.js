import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

export default function InsightCard({ 
  title, 
  date, 
  messageCount, 
  rating, 
  hasAnalysis,
  onPress 
}) {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  const renderStars = (rating) => {
    if (!rating) return null;
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons 
            key={star} 
            name={star <= rating ? 'star' : 'star-outline'}
            size={18}
            color={COLORS.secondary}
            style={styles.star}
          />
        ))}
      </View>
    );
  };

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {hasAnalysis && (
            <View style={styles.badge}>
              <Ionicons name="checkmark-circle" size={14} color={COLORS.white} />
              <Text style={styles.badgeText}>Analyzed</Text>
            </View>
          )}
        </View>
        <Text style={styles.date}>{formatDate(date)}</Text>
      </View>
      
      <View style={styles.footer}>
        <View style={styles.metaInfo}>
          <Text style={styles.messageCount}>
            {messageCount} {messageCount === 1 ? 'message' : 'messages'}
          </Text>
        </View>
        {renderStars(rating)}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.light,
    ...SHADOWS.small,
  },
  header: {
    marginBottom: SPACING.sm,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  title: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    flex: 1,
    marginRight: SPACING.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.success,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  badgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.white,
    fontWeight: '600',
  },
  date: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  messageCount: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
  },
  starsContainer: {
    flexDirection: 'row',
  },
  star: {
    marginLeft: 2,
  },
});

