import React from 'react';
import { TouchableOpacity, Text, View, Dimensions, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.72;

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
  const isObjectFormat = typeof suggestion === 'object';
  const text = isObjectFormat ? suggestion.text : suggestion;
  const tone = isObjectFormat ? suggestion.tone : null;
  const description = isObjectFormat ? suggestion.description : null;
  const toneColor = tone ? getToneColor(tone) : COLORS.text.secondary;

  return (
    <TouchableOpacity
      style={[styles.card, disabled && styles.cardDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      accessibilityLabel={`Suggestion${tone ? ` (${tone})` : ''}: ${text}`}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      {/* Colored top accent */}
      <View style={[styles.accentStrip, { backgroundColor: toneColor }]} />

      <View style={styles.cardInner}>
        {/* Tone header */}
        {tone && (
          <View style={styles.toneRow}>
            <View style={[styles.iconCircle, { backgroundColor: toneColor + '18' }]}>
              <Ionicons name={getToneIcon(tone)} size={18} color={toneColor} />
            </View>
            <View style={styles.toneInfo}>
              <Text style={[styles.toneName, { color: toneColor }]}>{tone}</Text>
              {description && (
                <Text style={styles.toneDesc}>{description}</Text>
              )}
            </View>
          </View>
        )}

        {/* Message preview */}
        <Text style={styles.messageText} numberOfLines={3}>
          {text}
        </Text>

        {/* Tap hint */}
        <View style={styles.tapHint}>
          <Text style={styles.tapHintText}>Tap to use</Text>
          <Ionicons name="arrow-forward" size={12} color={COLORS.text.light} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.light,
    ...SHADOWS.small,
  },
  cardDisabled: {
    opacity: 0.45,
  },
  accentStrip: {
    height: 3,
    width: '100%',
  },
  cardInner: {
    padding: SPACING.md,
  },
  toneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  toneInfo: {
    flex: 1,
  },
  toneName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  toneDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    marginTop: 1,
  },
  messageText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 20,
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: SPACING.sm,
    gap: 4,
  },
  tapHintText: {
    fontSize: 11,
    color: COLORS.text.light,
    fontWeight: '500',
  },
});

export default SuggestionCard;
