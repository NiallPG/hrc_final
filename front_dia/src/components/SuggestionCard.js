import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

const SuggestionCard = ({ suggestion, onPress, disabled }) => {
  return (
    <TouchableOpacity
      style={[styles.card, disabled && styles.cardDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>💬</Text>
      </View>
      <Text style={styles.text} numberOfLines={3}>
        {suggestion}
      </Text>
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
    alignItems: 'center',
    ...SHADOWS.small,
  },
  cardDisabled: {
    opacity: 0.5,
  },
  iconContainer: {
    marginRight: SPACING.md,
  },
  icon: {
    fontSize: FONTS.sizes.lg,
  },
  text: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 20,
  },
});

export default SuggestionCard;



