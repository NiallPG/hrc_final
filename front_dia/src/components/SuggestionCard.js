import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

const getToneColor = (tone) => {
  const colors = {
    Professional: '#4A90E2',
    Friendly: '#50C878',
    Direct: '#FF6B6B',
    Diplomatic: '#9B59B6',
    Assertive: '#E67E22',
    Empathetic: '#FF69B4',
    Casual: '#3498DB',
    Analytical: '#2ECC71',
  };
  return colors[tone] || '#718096';
};

const getToneIcon = (tone) => {
  const icons = {
    Professional: 'briefcase-outline',
    Friendly: 'people-outline',
    Direct: 'arrow-forward-circle-outline',
    Diplomatic: 'leaf-outline',
    Assertive: 'fitness-outline',
    Empathetic: 'heart-outline',
    Casual: 'happy-outline',
    Analytical: 'stats-chart-outline',
  };
  return icons[tone] || 'chatbubble-outline';
};

const SuggestionCard = ({ suggestion, onPress, disabled }) => {
  // Support both old string format and new object format
  const isObjectFormat = typeof suggestion === 'object';
  const text = isObjectFormat ? suggestion.text : suggestion;
  const tone = isObjectFormat ? suggestion.tone : null;
  const description = isObjectFormat ? suggestion.description : null;

  return (
    <TouchableOpacity
      style={[styles.card, disabled && styles.cardDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Ionicons 
          name={tone ? getToneIcon(tone) : 'chatbubble-outline'} 
          size={24} 
          color={tone ? getToneColor(tone) : COLORS.text.secondary} 
        />
      </View>
      <View style={styles.content}>
        {tone && (
          <View style={styles.toneContainer}>
            <View style={[styles.toneBadge, { backgroundColor: getToneColor(tone) + '20' }]}>
              <Text style={[styles.toneText, { color: getToneColor(tone) }]}>
                {tone}
              </Text>
            </View>
            {description && (
              <Text style={styles.description}>• {description}</Text>
            )}
          </View>
        )}
        <Text style={styles.text} numberOfLines={4}>
          {text}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.light,
    flexDirection: 'row',
    alignItems: 'flex-start',
    ...SHADOWS.small,
  },
  cardDisabled: {
    opacity: 0.5,
  },
  iconContainer: {
    marginRight: SPACING.sm,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  toneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    flexWrap: 'wrap',
  },
  toneBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.xs,
  },
  toneText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  description: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontStyle: 'italic',
  },
  text: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 20,
  },
});

export default SuggestionCard;



