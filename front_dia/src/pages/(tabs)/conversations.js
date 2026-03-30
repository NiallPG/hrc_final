import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';
import { conversationAPI } from '../../services/api';

export default function ConversationsScreen() {
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // all, active, completed

  useEffect(() => {
    loadConversations();
  }, []);

  // Refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadConversations();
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
      Alert.alert('Error', 'Failed to load conversation history');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  }, []);

  const handleConversationPress = (conversation) => {
    router.push(`/conversation/${conversation._id}`);
  };

  const handleDeleteConversation = (conversation) => {
    Alert.alert(
      'Delete Conversation',
      `Are you sure you want to delete "${conversation.title}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await conversationAPI.delete(conversation._id);
              setConversations(conversations.filter(c => c._id !== conversation._id));
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to delete conversation');
            }
          },
        },
      ]
    );
  };

  const getFilteredConversations = () => {
    if (filter === 'all') return conversations;
    return conversations.filter(c => c.status === filter);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return COLORS.success;
      case 'active':
        return COLORS.primary;
      default:
        return COLORS.text.secondary;
    }
  };

  const getStatusIconName = (status) => {
    switch (status) {
      case 'completed':
        return 'checkmark-circle';
      case 'active':
        return 'play';
      default:
        return 'ellipse';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'active':
        return 'In Progress';
      default:
        return 'Draft';
    }
  };

  const filteredConversations = getFilteredConversations();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading history...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>Conversation History</Text>
            <Text style={styles.subtitle}>Review your practice sessions</Text>
          </View>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => router.push('/(tabs)/scenarios')}
          >
            <Text style={styles.createButtonText}>+ New</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
            onPress={() => setFilter('all')}
          >
            <Text
              style={[styles.filterText, filter === 'all' && styles.filterTextActive]}
              numberOfLines={1}
            >
              All ({conversations.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'active' && styles.filterTabActive]}
            onPress={() => setFilter('active')}
          >
            <Text
              style={[styles.filterText, filter === 'active' && styles.filterTextActive]}
              numberOfLines={1}
            >
              Active ({conversations.filter(c => c.status === 'active').length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'completed' && styles.filterTabActive]}
            onPress={() => setFilter('completed')}
          >
            <Text
              style={[styles.filterText, filter === 'completed' && styles.filterTextActive]}
              numberOfLines={1}
            >
              Done ({conversations.filter(c => c.status === 'completed').length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Statistics */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{conversations.length}</Text>
            <Text style={styles.statLabel}>Total Sessions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {conversations.filter(c => c.status === 'completed').length}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {conversations.reduce((sum, c) => sum + (c.messages?.length || 0), 0)}
            </Text>
            <Text style={styles.statLabel}>Total Messages</Text>
          </View>
        </View>

        {/* Conversations List */}
        <View style={styles.section}>
          {filteredConversations.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={64} color={COLORS.text.light} />
              <Text style={styles.emptyStateTitle}>
                {filter === 'all' ? 'No conversations yet' : `No ${filter} conversations`}
              </Text>
              <Text style={styles.emptyStateText}>
                {filter === 'all'
                  ? 'Start practicing scenarios to build your conversation history'
                  : `You don't have any ${filter} conversations at the moment`}
              </Text>
              {filter === 'all' && (
                <TouchableOpacity
                  style={styles.emptyStateButton}
                  onPress={() => router.push('/(tabs)/scenarios')}
                >
                  <Text style={styles.emptyStateButtonText}>Start Practicing</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredConversations.map((conversation) => (
              <TouchableOpacity
                key={conversation._id}
                style={styles.conversationCard}
                onPress={() => handleConversationPress(conversation)}
                activeOpacity={0.7}
              >
                <View style={styles.conversationHeader}>
                  <View style={styles.conversationTitleRow}>
                    <Text style={styles.conversationTitle}>{conversation.title}</Text>
                    <View
                      style={[
                        styles.statusIndicator,
                        { backgroundColor: getStatusColor(conversation.status) },
                      ]}
                    >
                      <Ionicons 
                        name={getStatusIconName(conversation.status)} 
                        size={12} 
                        color={COLORS.white} 
                      />
                    </View>
                  </View>
                  <Text style={styles.statusLabel}>{getStatusText(conversation.status)}</Text>
                </View>

                <View style={styles.conversationDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="person-outline" size={16} color={COLORS.text.secondary} />
                    <Text style={styles.conversationDetail}>
                      {conversation.context.person || 'N/A'}
                      {conversation.context.personRole ? ` (${conversation.context.personRole})` : ''}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={16} color={COLORS.text.secondary} />
                    <Text style={styles.conversationDetail}>
                      {conversation.context.place || 'N/A'}
                    </Text>
                  </View>
                  {conversation.context.goal && (
                    <View style={styles.detailRow}>
                      <Ionicons name="flag-outline" size={16} color={COLORS.text.secondary} />
                      <Text style={styles.conversationGoal} numberOfLines={2}>
                        {conversation.context.goal}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.conversationFooter}>
                  <View style={styles.detailRow}>
                    <Ionicons name="chatbubble-outline" size={14} color={COLORS.text.secondary} />
                    <Text style={styles.messageCount}>
                      {conversation.messages?.length || 0} messages
                    </Text>
                  </View>
                  <Text style={styles.conversationDate}>
                    {new Date(conversation.updatedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionButtons}>
                  {(conversation.status === 'active' || conversation.status === 'draft') && (
                    <TouchableOpacity
                      style={styles.continueButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleConversationPress(conversation);
                      }}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={styles.continueButtonText}>Continue</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteConversation(conversation);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  headerLeft: {
    flex: 1,
    marginRight: SPACING.md,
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
  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignSelf: 'flex-start',
    marginTop: SPACING.xs,
    ...SHADOWS.small,
  },
  createButtonText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
    backgroundColor: '#f8f9fa',
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
  },
  filterTab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.sm,
  },
  filterTabActive: {
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  filterText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  filterTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: SPACING.xl,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyStateTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  emptyStateText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  emptyStateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  emptyStateButtonText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.md,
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
    marginBottom: SPACING.sm,
  },
  conversationTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs,
  },
  conversationTitle: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginRight: SPACING.sm,
  },
  statusIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
  conversationDetails: {
    marginBottom: SPACING.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: SPACING.xs,
  },
  conversationDetail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    flex: 1,
  },
  conversationGoal: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontStyle: 'italic',
    marginTop: SPACING.xs,
  },
  conversationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.light,
  },
  messageCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
  conversationDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.light,
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
  },
  continueButtonText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  deleteButton: {
    padding: SPACING.xs,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
