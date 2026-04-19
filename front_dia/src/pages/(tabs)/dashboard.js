import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';
import { conversationAPI, userAPI } from '../../services/api';
import { useAuth } from '../../context';
import PerformanceMetrics from '../../components/PerformanceMetrics';
import PersonalityProfileCard from '../../components/PersonalityProfileCard';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [personalityProfile, setPersonalityProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(null);

  useEffect(() => {
    loadConversations();
    loadPersonalityProfile();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
      loadPersonalityProfile();
    }, [])
  );

  const loadConversations = async () => {
    try {
      setLoading(true);
      const response = await conversationAPI.getAll();
      if (response.success) {
        setConversations(response.data || []);
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getUserName = () => {
    return user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  };

  // Calculate statistics
  const stats = {
    total: conversations.length,
    completed: conversations.filter((c) => c.status === 'completed').length,
    active: conversations.filter((c) => c.status === 'active').length,
    totalMessages: conversations.reduce((sum, c) => sum + (c.messages?.length || 0), 0),
    avgRating: (() => {
      const ratedConvs = conversations.filter((c) => c.rating && c.status === 'completed');
      if (ratedConvs.length === 0) return 0;
      const sum = ratedConvs.reduce((acc, c) => acc + c.rating, 0);
      return (sum / ratedConvs.length).toFixed(1);
    })(),
  };

  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  // Get recent conversations (last 3)
  const recentConversations = conversations
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 3);

  // Get active conversations
  const activeConversations = conversations.filter((c) => c.status === 'active');

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
      }
    >
      {/* Welcome Header */}
      <View style={styles.header}>
        <View style={styles.headerGreetingRow}>
          <Text style={styles.greeting}>
            {getGreeting()}, {getUserName()}!
          </Text>
          <Text style={styles.subtitle}>Ready to practice your conversations?</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.primaryAction]}
          onPress={() => router.push('/(tabs)/scenarios')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="rocket-outline"
            size={32}
            color={COLORS.white}
            style={styles.actionIcon}
          />
          <Text style={[styles.actionText, styles.primaryActionText]}>Start Practice</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryAction]}
          onPress={() => router.push('/(tabs)/conversations')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="book-outline"
            size={32}
            color={COLORS.primary}
            style={styles.actionIcon}
          />
          <Text style={styles.actionText}>View History</Text>
        </TouchableOpacity>
      </View>

      {/* Statistics Cards */}
      <View style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Your Progress</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Sessions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.active}</Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalMessages}</Text>
            <Text style={styles.statLabel}>Messages</Text>
          </View>
        </View>
      </View>

      {/* Progress Insight */}
      {stats.total > 0 && (
        <View style={styles.insightCard}>
          <View style={styles.insightTitleRow}>
            <Ionicons
              name="stats-chart-outline"
              size={20}
              color={COLORS.primary}
              style={styles.insightIcon}
            />
            <Text style={styles.insightTitle}>Completion Rate</Text>
          </View>
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <View
                style={[styles.progressBarFill, { width: `${completionRate}%` }]}
              />
            </View>
            <Text style={styles.progressText}>{completionRate}%</Text>
          </View>
          {stats.avgRating > 0 && (
            <View style={styles.ratingContainer}>
              <Text style={styles.ratingLabel}>Average Rating:</Text>
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={star <= Math.round(parseFloat(stats.avgRating)) ? 'star' : 'star-outline'}
                    size={18}
                    color={star <= Math.round(parseFloat(stats.avgRating)) ? COLORS.secondary : COLORS.light}
                    style={styles.star}
                  />
                ))}
                <Text style={styles.ratingValue}> {stats.avgRating}</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Personality Profile (compact) */}
      <PersonalityProfileCard
        profile={personalityProfile}
        loading={profileLoading}
        error={profileError}
        variant="compact"
        onRefresh={loadPersonalityProfile}
        onSeeFullProfile={() => router.push('/(tabs)/profile')}
      />

      {/* Performance Metrics */}
      {stats.total > 0 && <PerformanceMetrics />}

      {/* Active Conversations */}
      {activeConversations.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Continue Practicing</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/conversations')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          {activeConversations.slice(0, 2).map((conversation) => (
            <TouchableOpacity
              key={conversation._id}
              style={styles.conversationCard}
              onPress={() => router.push(`/conversation/${conversation._id}`)}
              activeOpacity={0.7}
            >
              <View style={styles.conversationHeader}>
                <Text style={styles.conversationTitle}>{conversation.title}</Text>
                <View style={styles.activeBadge}>
                  <Ionicons name="play" size={10} color={COLORS.primary} />
                  <Text style={styles.activeBadgeText}>Active</Text>
                </View>
              </View>
              <Text style={styles.conversationDetail}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={14}
                  color={COLORS.text.secondary}
                  style={styles.inlineIcon}
                />{' '}
                {conversation.messages?.length || 0} messages
              </Text>
              <Text style={styles.conversationDate}>
                Updated {new Date(conversation.updatedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Recent Activity */}
      {recentConversations.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/conversations')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          {recentConversations.map((conversation) => (
            <TouchableOpacity
              key={conversation._id}
              style={styles.conversationCard}
              onPress={() => router.push(`/conversation/${conversation._id}`)}
              activeOpacity={0.7}
            >
              <View style={styles.conversationHeader}>
                <Text style={styles.conversationTitle}>{conversation.title}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        conversation.status === 'completed'
                          ? COLORS.success + '20'
                          : COLORS.primary + '20',
                    },
                  ]}
                >
                  <Ionicons 
                    name={conversation.status === 'completed' ? 'checkmark-circle' : 'play'}
                    size={12}
                    color={conversation.status === 'completed' ? COLORS.success : COLORS.primary}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color:
                          conversation.status === 'completed'
                            ? COLORS.success
                            : COLORS.primary,
                      },
                    ]}
                  >
                    {conversation.status === 'completed' ? 'Completed' : 'Active'}
                  </Text>
                </View>
              </View>
              <Text style={styles.conversationDetail}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={14}
                  color={COLORS.text.secondary}
                  style={styles.inlineIcon}
                />{' '}
                {conversation.messages?.length || 0} messages
              </Text>
              <Text style={styles.conversationDate}>
                {new Date(conversation.updatedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Empty State */}
      {conversations.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={64}
            color={COLORS.primary}
            style={styles.emptyIcon}
          />
          <Text style={styles.emptyTitle}>Welcome to Dialogix!</Text>
          <Text style={styles.emptyText}>
            Start practicing workplace conversations to build confidence and improve your
            communication skills.
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => router.push('/(tabs)/scenarios')}
          >
            <Text style={styles.emptyButtonText}>Start Your First Practice</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Motivational Tip */}
      {stats.total > 0 && (
        <View style={styles.tipCard}>
          <Ionicons
            name="bulb-outline"
            size={24}
            color={COLORS.secondary}
            style={styles.tipIcon}
          />
          <Text style={styles.tipText}>
            {stats.completed === 0
              ? 'Complete your first conversation to unlock insights and reflections!'
              : stats.completed < 3
                ? 'Great start! Keep practicing to build your confidence.'
                : 'You\'re making excellent progress! Review your insights to continue improving.'}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 20,
    paddingBottom: SPACING.xxl,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  headerGreetingRow: {
    flexDirection: 'column',
    gap: SPACING.xs,
  },
  greeting: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  greetingIcon: {
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  quickActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    ...SHADOWS.small,
  },
  primaryAction: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  secondaryAction: {
    borderColor: COLORS.light,
  },
  actionIcon: {
    marginBottom: SPACING.xs,
  },
  actionText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  primaryActionText: {
    color: COLORS.white,
  },
  statsSection: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  statCard: {
    flexBasis: '48%',
    flexGrow: 1,
    maxWidth: '49%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  statNumber: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  insightCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
    ...SHADOWS.small,
  },
  insightTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  insightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  insightIcon: {
    marginRight: SPACING.xs,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  progressBarBackground: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.full,
  },
  progressText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.primary,
    minWidth: 40,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  ratingLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginRight: SPACING.sm,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  star: {
    marginLeft: 2,
  },
  ratingValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginLeft: SPACING.xs,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  seeAllText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  conversationCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.light,
    ...SHADOWS.small,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs,
  },
  conversationTitle: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginRight: SPACING.sm,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  activeBadgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  conversationDetail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  inlineIcon: {
    marginRight: 4,
  },
  conversationDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyIcon: {
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    lineHeight: 22,
  },
  emptyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.small,
  },
  emptyButtonText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
  },
  tipCard: {
    backgroundColor: COLORS.secondary + '20',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
  },
  tipIcon: {
    marginRight: SPACING.sm,
  },
  tipText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 20,
  },
});

