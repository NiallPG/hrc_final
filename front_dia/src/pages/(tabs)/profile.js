import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { userAPI } from '../../services/api';
import NotificationBell from '../../components/NotificationBell';
import PersonalityProfileCard from '../../components/PersonalityProfileCard';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../../config';

const AI_STYLE_OPTIONS = [
  { key: 'concise', label: 'Concise' },
  { key: 'balanced', label: 'Balanced' },
  { key: 'detailed', label: 'Detailed' },
];

const THEME_OPTIONS = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
  { key: 'system', label: 'System' },
];

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const router = useRouter();

  const [refreshing, setRefreshing] = useState(false);
  const [personalitySummary, setPersonalitySummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryRefreshing, setSummaryRefreshing] = useState(false);
  const [personalityProfile, setPersonalityProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(null);
  const [profileRefreshing, setProfileRefreshing] = useState(false);

  // Settings state
  const [settings, setSettings] = useState({
    aiResponseStyle: 'balanced',
    suggestionsCount: 4,
    practiceReminders: true,
    weeklyDigest: true,
    theme: 'system',
    analyticsEnabled: true,
  });
  const [settingsLoading, setSettingsLoading] = useState(true);

  React.useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([loadSettings(), loadPersonalitySummary(), loadPersonalityProfile()]);
  }, []);

  const loadSettings = async () => {
    try {
      const response = await userAPI.getSettings();
      if (response.success && response.data) {
        setSettings(prev => ({ ...prev, ...response.data }));
      }
    } catch (error) {
      console.warn('Failed to load settings:', error.message);
    } finally {
      setSettingsLoading(false);
    }
  };

  const loadPersonalitySummary = async () => {
    try {
      const response = await userAPI.getPersonalitySummary();
      if (response.success && response.data) {
        setPersonalitySummary(response.data);
      }
    } catch (error) {
      console.warn('Failed to load personality summary:', error.message);
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleRefreshSummary = async () => {
    setSummaryRefreshing(true);
    try {
      const response = await userAPI.refreshPersonalitySummary();
      if (response.success && response.data) {
        setPersonalitySummary(response.data);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh personality summary.');
    } finally {
      setSummaryRefreshing(false);
    }
  };

  const loadPersonalityProfile = async () => {
    setProfileError(null);
    try {
      const response = await userAPI.getPersonalityProfile();
      if (response.success) {
        setPersonalityProfile(response.profile || null);
      } else {
        setProfileError('Unable to load profile');
      }
    } catch (error) {
      setProfileError(error?.message || 'Unable to load profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleRefreshProfile = async () => {
    setProfileRefreshing(true);
    setProfileError(null);
    try {
      const response = await userAPI.refreshPersonalityProfile();
      if (response.success) {
        setPersonalityProfile(response.profile || null);
      } else {
        setProfileError('Unable to refresh profile');
      }
    } catch (error) {
      setProfileError(error?.message || 'Unable to refresh profile');
    } finally {
      setProfileRefreshing(false);
    }
  };

  const updateSetting = async (key, value) => {
    const prev = settings[key];
    setSettings(s => ({ ...s, [key]: value }));
    try {
      await userAPI.updateSettings({ [key]: value });
    } catch (error) {
      setSettings(s => ({ ...s, [key]: prev }));
      console.warn('Failed to update setting:', error.message);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          setTimeout(() => router.replace('/login'), 100);
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
      }
    >
      <View style={styles.content}>
        {/* Header Row */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Settings</Text>
            <Text style={styles.subtitle}>Manage your account and preferences</Text>
          </View>
          <NotificationBell />
        </View>

        {/* Personality Profile */}
        <PersonalityProfileCard
          profile={personalityProfile}
          loading={profileLoading}
          refreshing={profileRefreshing}
          error={profileError}
          onRefresh={handleRefreshProfile}
        />

        {/* Narrative Summary */}
        {(summaryLoading || personalitySummary?.summary) && (
          <View style={styles.narrativeCard}>
            <View style={styles.narrativeHeader}>
              <Text style={styles.narrativeTitle}>In your own words</Text>
              <TouchableOpacity
                onPress={handleRefreshSummary}
                disabled={summaryRefreshing}
                accessibilityLabel="Refresh narrative summary"
                accessibilityRole="button"
              >
                {summaryRefreshing ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Ionicons name="refresh" size={18} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            </View>
            {summaryLoading ? (
              <ActivityIndicator style={{ marginVertical: SPACING.sm }} color={COLORS.primary} />
            ) : (
              <Text style={styles.narrativeText}>{personalitySummary.summary}</Text>
            )}
          </View>
        )}

        {/* Profile Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Profile Information</Text>
            <TouchableOpacity
              onPress={() => router.push('/edit-profile')}
              accessibilityLabel="Edit profile"
              accessibilityRole="button"
            >
              <Text style={styles.editLink}>Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.infoCard}>
            <InfoRow label="Name" value={user?.name || 'N/A'} />
            <InfoRow label="Email" value={user?.email || 'N/A'} />
          </View>
        </View>

        {/* Account Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Preferences</Text>

          {/* AI Response Style */}
          <Text style={styles.prefLabel}>AI Response Style</Text>
          <View style={styles.segmentRow}>
            {AI_STYLE_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.segmentButton,
                  settings.aiResponseStyle === opt.key && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('aiResponseStyle', opt.key)}
                accessibilityLabel={`AI style: ${opt.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected: settings.aiResponseStyle === opt.key }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.aiResponseStyle === opt.key && styles.segmentTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Suggestions Count */}
          <Text style={styles.prefLabel}>Suggestions per Turn</Text>
          <View style={styles.segmentRow}>
            {[2, 3, 4, 5, 6].map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.segmentButton,
                  settings.suggestionsCount === num && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('suggestionsCount', num)}
                accessibilityLabel={`${num} suggestions per turn`}
                accessibilityRole="button"
                accessibilityState={{ selected: settings.suggestionsCount === num }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.suggestionsCount === num && styles.segmentTextActive,
                  ]}
                >
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Theme */}
          <Text style={styles.prefLabel}>Theme</Text>
          <View style={styles.segmentRow}>
            {THEME_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.segmentButton,
                  settings.theme === opt.key && styles.segmentButtonActive,
                ]}
                onPress={() => updateSetting('theme', opt.key)}
                accessibilityLabel={`Theme: ${opt.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected: settings.theme === opt.key }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    settings.theme === opt.key && styles.segmentTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Toggle Settings */}
          <ToggleRow
            label="Practice Reminders"
            value={settings.practiceReminders}
            onToggle={(v) => updateSetting('practiceReminders', v)}
          />
          <ToggleRow
            label="Weekly Digest"
            value={settings.weeklyDigest}
            onToggle={(v) => updateSetting('weeklyDigest', v)}
          />
          <ToggleRow
            label="Analytics"
            value={settings.analyticsEnabled}
            onToggle={(v) => updateSetting('analyticsEnabled', v)}
          />
        </View>

        {/* Navigation Links */}
        <View style={styles.section}>
          <SettingLink
            icon="notifications-outline"
            label="Notifications"
            onPress={() => router.push('/notifications')}
          />
          <SettingLink
            icon="accessibility-outline"
            label="Accessibility"
            onPress={() => router.push('/accessibility')}
          />
          <SettingLink
            icon="lock-closed-outline"
            label="Change Password"
            onPress={() => router.push('/change-password')}
          />
          <SettingLink
            icon="help-circle-outline"
            label="Help & Support"
            onPress={() => Alert.alert('Help & Support', 'Contact support@dialogix.app for assistance.')}
          />
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          accessibilityLabel="Logout"
          accessibilityRole="button"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>

        {/* App Info */}
        <View style={styles.appInfoSection}>
          <Text style={styles.appInfoText}>Dialogix v1.0.0</Text>
        </View>
      </View>
    </ScrollView>
  );
}

/* ---------- Sub-components ---------- */

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ToggleRow({ label, value, onToggle }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: COLORS.light, true: COLORS.primary }}
        thumbColor={COLORS.white}
        accessibilityLabel={`Toggle ${label}`}
        accessibilityRole="switch"
      />
    </View>
  );
}

function SettingLink({ icon, label, onPress }) {
  return (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      <View style={styles.settingItemLeft}>
        <Ionicons name={icon} size={22} color={COLORS.text.secondary} />
        <Text style={styles.settingText}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.text.light} />
    </TouchableOpacity>
  );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },

  // Narrative Summary
  narrativeCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  narrativeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  narrativeTitle: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '700',
    color: COLORS.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  narrativeText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 22,
  },

  // Sections
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  editLink: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },

  // Info Card
  infoCard: {
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    flex: 1,
    textAlign: 'right',
  },

  // Preferences
  prefLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: 3,
    gap: 3,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.sm,
  },
  segmentButtonActive: {
    backgroundColor: COLORS.primary,
  },
  segmentText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: COLORS.white,
  },

  // Toggles
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    marginTop: SPACING.xs,
  },
  toggleLabel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
  },

  // Setting Links
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  settingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
  },

  // Logout
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.error,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
  },
  logoutButtonText: {
    color: COLORS.error,
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
  },

  // App Info
  appInfoSection: {
    alignItems: 'center',
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  appInfoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
  },
});
