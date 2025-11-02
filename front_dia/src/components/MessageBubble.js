import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../config';

const MessageBubble = ({ message, isUser }) => {
  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.otherContainer]}>
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.otherBubble]}>
        {message.isCustomMessage && (
          <View style={styles.customBadge}>
            <Text style={styles.customBadgeText}>✏️ Custom</Text>
          </View>
        )}
        <Text style={[styles.text, isUser ? styles.userText : styles.otherText]}>
          {message.content}
        </Text>
        <Text style={[styles.timestamp, isUser ? styles.userTimestamp : styles.otherTimestamp]}>
          {new Date(message.timestamp).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  userContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '75%',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#f0f0f0',
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: FONTS.sizes.md,
    lineHeight: 20,
  },
  userText: {
    color: COLORS.white,
  },
  otherText: {
    color: COLORS.text.primary,
  },
  timestamp: {
    fontSize: FONTS.sizes.xs,
    marginTop: SPACING.xs,
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'right',
  },
  otherTimestamp: {
    color: COLORS.text.light,
    textAlign: 'left',
  },
  customBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: 'flex-start',
    marginBottom: SPACING.xs,
  },
  customBadgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.dark,
    fontWeight: '600',
  },
});

export default MessageBubble;



