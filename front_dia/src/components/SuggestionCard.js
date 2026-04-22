import React, { useState } from 'react';
import { TouchableOpacity, Text, View, Dimensions, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.72;

// Color + icon mapping covers both classic "tones" (used by the legacy mock
// data and the feedback modal) and "archetypes" (what the backend's Peak
// Storytelling prompt actually returns). Falls back to a neutral style.
const LABEL_STYLES = {
  // Tones
  Professional: { color: '#4A90E2', icon: 'briefcase-outline' },
  Friendly: { color: '#50C878', icon: 'people-outline' },
  Direct: { color: '#FF6B6B', icon: 'arrow-forward-circle-outline' },
  Diplomatic: { color: '#9B59B6', icon: 'leaf-outline' },
  Assertive: { color: '#E67E22', icon: 'fitness-outline' },
  Empathetic: { color: '#FF69B4', icon: 'heart-outline' },
  Casual: { color: '#3498DB', icon: 'happy-outline' },
  Analytical: { color: '#2ECC71', icon: 'stats-chart-outline' },
  // Leadership archetypes (Peak Storytelling Framework)
  Caregiver: { color: '#FF7AA2', icon: 'heart-outline' },
  Sage: { color: '#3B5BA5', icon: 'book-outline' },
  Innocent: { color: '#5DADE2', icon: 'sunny-outline' },
  Everyperson: { color: '#27AE60', icon: 'people-outline' },
  Lover: { color: '#E91E63', icon: 'heart-circle-outline' },
  Jester: { color: '#F1C40F', icon: 'happy-outline' },
  Hero: { color: '#E74C3C', icon: 'flash-outline' },
  Ruler: { color: '#8E44AD', icon: 'ribbon-outline' },
  Explorer: { color: '#16A085', icon: 'compass-outline' },
};

const getLabelStyle = (label) =>
  LABEL_STYLES[label] || { color: '#718096', icon: 'chatbubble-outline' };

const SuggestionCard = ({ suggestion, onPress, disabled }) => {
  const [expanded, setExpanded] = useState(false);
  const isObjectFormat = typeof suggestion === 'object' && suggestion !== null;
  const text = isObjectFormat ? suggestion.text : suggestion;

  // Backend returns "archetype"; legacy mock + feedback shape uses "tone".
  // Prefer archetype so real coaching labels actually render.
  const label = isObjectFormat ? suggestion.archetype || suggestion.tone : null;
  const description = isObjectFormat ? suggestion.description : null;
  const framework = isObjectFormat ? suggestion.framework : null;
  const rationale = isObjectFormat ? suggestion.rationale : null;
  const hasRationale = !!(framework || rationale);

  const { color: labelColor, icon: labelIcon } = getLabelStyle(label);

  return (
    <View style={[styles.card, disabled && styles.cardDisabled]}>
      {/* Colored top accent */}
      <View style={[styles.accentStrip, { backgroundColor: labelColor }]} />

      {/* Main pressable area — selecting the suggestion */}
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.85}
        accessibilityLabel={`Suggestion${label ? ` (${label})` : ''}: ${text}`}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={styles.cardInner}
      >
        {/* Label header (archetype or tone) */}
        {label && (
          <View style={styles.toneRow}>
            <View style={[styles.iconCircle, { backgroundColor: labelColor + '18' }]}>
              <Ionicons name={labelIcon} size={18} color={labelColor} />
            </View>
            <View style={styles.toneInfo}>
              <Text style={[styles.toneName, { color: labelColor }]}>{label}</Text>
              {description && (
                <Text style={styles.toneDesc} numberOfLines={1}>
                  {description}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Message preview */}
        <Text style={styles.messageText} numberOfLines={expanded ? undefined : 3}>
          {text}
        </Text>
      </TouchableOpacity>

      {/* Expandable "Why this works" — a separate pressable so it doesn't
          fire the main onPress (which sends the message). */}
      {hasRationale && (
        <View style={styles.whyWrapper}>
          <TouchableOpacity
            onPress={() => setExpanded((v) => !v)}
            style={styles.whyToggle}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityLabel={
              expanded ? 'Hide explanation' : 'Show why this works'
            }
            accessibilityRole="button"
          >
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={labelColor}
            />
            <Text style={[styles.whyToggleText, { color: labelColor }]}>
              {expanded ? 'Hide' : 'Why this works'}
            </Text>
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={12}
              color={labelColor}
            />
          </TouchableOpacity>

          {expanded && (
            <View style={styles.whyBody}>
              {framework && (
                <View
                  style={[
                    styles.frameworkChip,
                    { backgroundColor: labelColor + '15', borderColor: labelColor + '40' },
                  ]}
                >
                  <Text style={[styles.frameworkChipText, { color: labelColor }]}>
                    {framework}
                  </Text>
                </View>
              )}
              {rationale && <Text style={styles.rationaleText}>{rationale}</Text>}
            </View>
          )}
        </View>
      )}

      {/* Tap hint */}
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.85}
        style={styles.tapHint}
      >
        <Text style={styles.tapHintText}>Tap to use</Text>
        <Ionicons name="arrow-forward" size={12} color={COLORS.text.light} />
      </TouchableOpacity>
    </View>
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
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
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

  // ── "Why this works" expansion ──
  whyWrapper: {
    paddingHorizontal: SPACING.md,
  },
  whyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 4,
  },
  whyToggleText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  whyBody: {
    marginTop: 4,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.light,
  },
  frameworkChip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: 6,
  },
  frameworkChipText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  rationaleText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 17,
    fontStyle: 'italic',
  },

  // ── Tap hint footer ──
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.sm,
    gap: 4,
  },
  tapHintText: {
    fontSize: 11,
    color: COLORS.text.light,
    fontWeight: '500',
  },
});

export default SuggestionCard;
