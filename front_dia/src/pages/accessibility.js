import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAccessibility } from '../context/AccessibilityContext';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../config';

const FONT_SIZE_OPTIONS = [
  { key: 'small', label: 'Small', preview: 14 },
  { key: 'medium', label: 'Medium', preview: 16 },
  { key: 'large', label: 'Large', preview: 20 },
  { key: 'extraLarge', label: 'Extra Large', preview: 24 },
];

export default function AccessibilityScreen() {
  const router = useRouter();
  const { fontSize, highContrast, updateFontSize, updateHighContrast } = useAccessibility();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Accessibility</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {/* Font Size Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Text Size</Text>
          <Text style={styles.sectionDescription}>
            Adjust the text size throughout the app.
          </Text>

          <View style={styles.fontSizeOptions}>
            {FONT_SIZE_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.fontSizeOption,
                  fontSize === option.key && styles.fontSizeOptionActive,
                ]}
                onPress={() => updateFontSize(option.key)}
                accessibilityLabel={`Set text size to ${option.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected: fontSize === option.key }}
              >
                <Text
                  style={[
                    styles.fontSizePreview,
                    { fontSize: option.preview },
                    fontSize === option.key && styles.fontSizePreviewActive,
                  ]}
                >
                  Aa
                </Text>
                <Text
                  style={[
                    styles.fontSizeLabel,
                    fontSize === option.key && styles.fontSizeLabelActive,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Live Preview */}
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>Preview</Text>
            <Text style={[styles.previewText, { fontSize: FONT_SIZE_OPTIONS.find(o => o.key === fontSize)?.preview || 16 }]}>
              This is how text will appear in the app with your current size setting.
            </Text>
          </View>
        </View>

        {/* High Contrast Section */}
        <View style={styles.section}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.sectionTitle}>High Contrast</Text>
              <Text style={styles.sectionDescription}>
                Increase color contrast for better readability.
              </Text>
            </View>
            <Switch
              value={highContrast}
              onValueChange={updateHighContrast}
              trackColor={{ false: COLORS.light, true: COLORS.primary }}
              thumbColor={COLORS.white}
              accessibilityLabel="Toggle high contrast mode"
              accessibilityRole="switch"
            />
          </View>

          {highContrast && (
            <View style={[styles.previewBox, styles.highContrastPreview]}>
              <Text style={styles.previewLabel}>High Contrast Preview</Text>
              <Text style={[styles.previewText, { color: '#000000' }]}>
                Text will appear with stronger contrast against backgrounds.
              </Text>
            </View>
          )}
        </View>

        {/* Screen Reader Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Screen Reader</Text>
          <Text style={styles.sectionDescription}>
            This app includes labels for screen reader support. Enable VoiceOver (iOS) or TalkBack (Android) in your device settings for full screen reader functionality.
          </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl + 10,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  content: {
    padding: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  sectionDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  fontSizeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  fontSizeOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.light,
    backgroundColor: '#f8f9fa',
  },
  fontSizeOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#fef2f2',
  },
  fontSizePreview: {
    fontWeight: '700',
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  fontSizePreviewActive: {
    color: COLORS.primary,
  },
  fontSizeLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  fontSizeLabelActive: {
    color: COLORS.primary,
  },
  previewBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: '#f8f9fa',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  highContrastPreview: {
    backgroundColor: '#ffffff',
    borderColor: '#000000',
    borderWidth: 2,
  },
  previewLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
    color: COLORS.text.light,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.xs,
  },
  previewText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 24,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  toggleInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
});
