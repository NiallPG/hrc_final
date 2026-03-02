import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../config';

const MessageBubble = ({ message, isUser }) => {
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowOther]}>
      {/* Avatar for "other" person */}
      {!isUser && (
        <View style={styles.avatarOther}>
          <Ionicons name="person" size={14} color={COLORS.white} />
        </View>
      )}

      <View
        style={[styles.bubble, isUser ? styles.userBubble : styles.otherBubble]}
        accessibilityLabel={`${isUser ? 'You' : 'Other person'} said: ${message.content}`}
        accessibilityRole="text"
      >
        {message.isCustomMessage && (
          <View style={styles.customBadge}>
            <Ionicons name="create-outline" size={10} color={COLORS.dark} />
            <Text style={styles.customBadgeText}>Custom</Text>
          </View>
        )}
        <Text style={[styles.text, isUser ? styles.userText : styles.otherText]}>
          {message.content}
        </Text>
        <Text style={[styles.timestamp, isUser ? styles.userTimestamp : styles.otherTimestamp]}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>

      {/* Avatar for user */}
      {isUser && (
        <View style={styles.avatarUser}>
          <Ionicons name="person" size={14} color={COLORS.white} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  avatarOther: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.text.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.xs,
    marginBottom: 2,
  },
  avatarUser: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.xs,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '72%',
    borderRadius: 18,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 6,
  },
  otherBubble: {
    backgroundColor: '#f0f2f5',
    borderBottomLeftRadius: 6,
  },
  text: {
    fontSize: FONTS.sizes.md,
    lineHeight: 22,
  },
  userText: {
    color: COLORS.white,
  },
  otherText: {
    color: COLORS.text.primary,
  },
  timestamp: {
    fontSize: 10,
    marginTop: SPACING.xs,
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'right',
  },
  otherTimestamp: {
    color: COLORS.text.light,
    textAlign: 'left',
  },
  customBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
    marginBottom: SPACING.xs,
  },
  customBadgeText: {
    fontSize: 10,
    color: COLORS.white,
    fontWeight: '600',
  },
});

export default MessageBubble;
