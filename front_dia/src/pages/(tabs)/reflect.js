import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';
import { conversationAPI } from '../../services/api';
import InsightCard from '../../components/InsightCard';
import ConversationAnalysisModal from '../../components/ConversationAnalysisModal';
import ConversationComparisonModal from '../../components/ConversationComparisonModal';

export default function ReflectScreen() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    analyzed: 0,
    avgRating: 0,
  });

  // Comparison state
  const [compareMode, setCompareMode] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [showComparisonModal, setShowComparisonModal] = useState(false);

  // Fetch all conversations
  const fetchConversations = async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await conversationAPI.getAll();
      
      if (response.success && response.data) {
        // Filter only completed conversations
        const inactiveConversations = response.data.filter(
          (conv) => conv.status === 'completed'
        );

        // Sort by date (most recent first)
        const sorted = inactiveConversations.sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        );

        setConversations(sorted);
        calculateStats(sorted);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      Alert.alert('Error', 'Failed to load conversations. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Calculate statistics
  const calculateStats = (conversations) => {
    const total = conversations.length;
    const analyzed = conversations.filter((c) => c.analysis).length;
    const ratedConvs = conversations.filter((c) => c.rating);
    const avgRating = ratedConvs.length > 0
      ? ratedConvs.reduce((sum, c) => sum + c.rating, 0) / ratedConvs.length
      : 0;

    // Calculate average AI score from analyzed conversations
    const scoredConvs = conversations.filter((c) => c.analysis?.overallScore);
    const avgScore = scoredConvs.length > 0
      ? scoredConvs.reduce((sum, c) => sum + c.analysis.overallScore, 0) / scoredConvs.length
      : 0;

    setStats({
      total,
      analyzed,
      avgRating: avgRating.toFixed(1),
      avgScore: avgScore > 0 ? avgScore.toFixed(1) : null,
    });
  };

  // Handle conversation selection (normal mode)
  const handleConversationPress = async (conversation) => {
    if (compareMode) {
      handleCompareSelect(conversation);
      return;
    }

    setSelectedConversation(conversation);
    
    // If conversation has stored analysis, show it
    if (conversation.analysis) {
      setSelectedAnalysis(conversation.analysis);
    } else {
      setSelectedAnalysis(null);
    }
  };

  // Handle compare mode selection
  const handleCompareSelect = (conversation) => {
    const isSelected = selectedForCompare.some((c) => c._id === conversation._id);

    if (isSelected) {
      // Deselect
      setSelectedForCompare(selectedForCompare.filter((c) => c._id !== conversation._id));
    } else {
      if (selectedForCompare.length >= 2) {
        // Replace the first selected
        setSelectedForCompare([selectedForCompare[1], conversation]);
      } else {
        setSelectedForCompare([...selectedForCompare, conversation]);
      }
    }
  };

  // Toggle compare mode
  const toggleCompareMode = () => {
    if (compareMode) {
      // Exit compare mode
      setCompareMode(false);
      setSelectedForCompare([]);
    } else {
      // Enter compare mode
      setCompareMode(true);
      setSelectedForCompare([]);
    }
  };

  // Run comparison
  const handleCompare = async () => {
    if (selectedForCompare.length !== 2) {
      Alert.alert('Select Two', 'Please select exactly two conversations to compare.');
      return;
    }

    try {
      setComparisonLoading(true);
      setShowComparisonModal(true);

      const response = await conversationAPI.compare(
        selectedForCompare[0]._id,
        selectedForCompare[1]._id
      );

      if (response.success && response.data) {
        setComparisonData(response.data);
      }
    } catch (error) {
      console.error('Error comparing conversations:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to compare conversations. Please try again.'
      );
      setShowComparisonModal(false);
    } finally {
      setComparisonLoading(false);
    }
  };

  // Close comparison modal
  const handleCloseComparison = () => {
    setShowComparisonModal(false);
    setComparisonData(null);
    setCompareMode(false);
    setSelectedForCompare([]);
  };

  // Handle analyze conversation
  const handleAnalyze = async () => {
    if (!selectedConversation) return;

    try {
      setAnalyzingId(selectedConversation._id);
      
      const response = await conversationAPI.analyze(selectedConversation._id);
      
      if (response.success && response.data) {
        setSelectedAnalysis(response.data.analysis);
        
        // Update conversation in the list
        const updatedConversations = conversations.map((conv) =>
          conv._id === selectedConversation._id
            ? { ...conv, analysis: response.data.analysis }
            : conv
        );
        setConversations(updatedConversations);
        calculateStats(updatedConversations);
        
        Alert.alert('Success', 'Analysis generated successfully!');
      }
    } catch (error) {
      console.error('Error analyzing conversation:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to analyze conversation. Please try again.'
      );
    } finally {
      setAnalyzingId(null);
    }
  };

  // Handle add notes
  const handleAddNotes = async (notes) => {
    if (!selectedConversation) return;

    try {
      const response = await conversationAPI.addNotes(
        selectedConversation._id,
        notes
      );

      if (response.success) {
        // Update conversation in the list
        const updatedConversations = conversations.map((conv) =>
          conv._id === selectedConversation._id
            ? { ...conv, notes }
            : conv
        );
        setConversations(updatedConversations);
        setSelectedConversation({ ...selectedConversation, notes });
        
        Alert.alert('Success', 'Notes saved successfully!');
      }
    } catch (error) {
      console.error('Error saving notes:', error);
      Alert.alert('Error', 'Failed to save notes. Please try again.');
    }
  };

  // Handle add rating
  const handleAddRating = async (rating) => {
    if (!selectedConversation) return;

    try {
      const response = await conversationAPI.addRating(
        selectedConversation._id,
        rating
      );

      if (response.success) {
        // Update conversation in the list
        const updatedConversations = conversations.map((conv) =>
          conv._id === selectedConversation._id
            ? { ...conv, rating }
            : conv
        );
        setConversations(updatedConversations);
        setSelectedConversation({ ...selectedConversation, rating });
        calculateStats(updatedConversations);
      }
    } catch (error) {
      console.error('Error saving rating:', error);
      Alert.alert('Error', 'Failed to save rating. Please try again.');
    }
  };

  // Handle close modal
  const handleCloseModal = () => {
    setSelectedConversation(null);
    setSelectedAnalysis(null);
  };

  // Initial load
  useEffect(() => {
    fetchConversations();
  }, []);

  // Refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchConversations();
    }, [])
  );

  // Handle refresh
  const onRefresh = useCallback(() => {
    fetchConversations(true);
  }, []);

  // Check if a conversation is selected for compare
  const isSelectedForCompare = (conversationId) => {
    return selectedForCompare.some((c) => c._id === conversationId);
  };

  // Get selection index (1 or 2)
  const getCompareIndex = (conversationId) => {
    const index = selectedForCompare.findIndex((c) => c._id === conversationId);
    return index >= 0 ? index + 1 : null;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading your insights...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.content}>
          {/* Header */}
          <Text style={styles.title}>Reflect & Insights</Text>
          <Text style={styles.subtitle}>Learn from your practice sessions</Text>

          {/* Stats Cards */}
          {conversations.length > 0 && (
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{stats.total}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{stats.analyzed}</Text>
                <Text style={styles.statLabel}>Analyzed</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {stats.avgScore ? stats.avgScore : '-'}
                </Text>
                <Text style={styles.statLabel}>Avg Score</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {stats.avgRating > 0 ? stats.avgRating : '-'}
                </Text>
                <Text style={styles.statLabel}>Avg Rating</Text>
              </View>
            </View>
          )}

          {/* Compare Mode Toggle */}
          {conversations.length >= 2 && (
            <View style={styles.compareModeContainer}>
              <TouchableOpacity
                style={[
                  styles.compareModeButton,
                  compareMode && styles.compareModeButtonActive,
                ]}
                onPress={toggleCompareMode}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="git-compare-outline"
                  size={20}
                  color={compareMode ? COLORS.white : '#6366F1'}
                />
                <Text
                  style={[
                    styles.compareModeButtonText,
                    compareMode && styles.compareModeButtonTextActive,
                  ]}
                >
                  {compareMode ? 'Cancel Compare' : 'Compare Progress'}
                </Text>
              </TouchableOpacity>

              {compareMode && (
                <Text style={styles.compareModeHint}>
                  Select 2 conversations to compare your progress
                </Text>
              )}
            </View>
          )}

          {/* Compare Action Bar */}
          {compareMode && selectedForCompare.length === 2 && (
            <TouchableOpacity
              style={styles.compareActionButton}
              onPress={handleCompare}
              activeOpacity={0.7}
            >
              <Ionicons name="analytics-outline" size={20} color={COLORS.white} />
              <Text style={styles.compareActionButtonText}>
                Compare Selected Conversations
              </Text>
            </TouchableOpacity>
          )}

          {/* Selected Conversations Preview (Compare Mode) */}
          {compareMode && selectedForCompare.length > 0 && (
            <View style={styles.comparePreviewContainer}>
              {selectedForCompare.map((conv, index) => (
                <View key={conv._id} style={styles.comparePreviewCard}>
                  <View style={styles.comparePreviewBadge}>
                    <Text style={styles.comparePreviewBadgeText}>
                      {index + 1}
                    </Text>
                  </View>
                  <Text style={styles.comparePreviewTitle} numberOfLines={1}>
                    {conv.title}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleCompareSelect(conv)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={18} color={COLORS.text.light} />
                  </TouchableOpacity>
                </View>
              ))}
              {selectedForCompare.length === 1 && (
                <View style={styles.comparePreviewPlaceholder}>
                  <Ionicons name="add-circle-outline" size={18} color={COLORS.text.light} />
                  <Text style={styles.comparePreviewPlaceholderText}>
                    Select one more
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Conversations List */}
          {conversations.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubbles-outline" size={64} color={COLORS.text.light} />
              <Text style={styles.emptyTitle}>Nothing to reflect on yet</Text>
              <Text style={styles.emptyText}>
                Complete a conversation to start reflecting. Your insights and comparisons will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.conversationsSection}>
              <Text style={styles.sectionTitle}>
                {compareMode ? 'Select Conversations to Compare' : 'Your Conversations'}
              </Text>
              {conversations.map((conversation) => {
                const selected = isSelectedForCompare(conversation._id);
                const compareIndex = getCompareIndex(conversation._id);

                return (
                  <View key={conversation._id}>
                    {compareMode && (
                      <View style={styles.compareCardWrapper}>
                        {selected && (
                          <View style={styles.compareSelectionIndicator}>
                            <View style={styles.compareSelectionBadge}>
                              <Text style={styles.compareSelectionBadgeText}>
                                {compareIndex}
                              </Text>
                            </View>
                          </View>
                        )}
                        <View
                          style={[
                            styles.compareCardBorder,
                            selected && styles.compareCardBorderSelected,
                          ]}
                        >
                          <InsightCard
                            title={conversation.title}
                            date={conversation.updatedAt}
                            messageCount={conversation.messages?.length || 0}
                            rating={conversation.rating}
                            hasAnalysis={!!conversation.analysis}
                            onPress={() => handleConversationPress(conversation)}
                          />
                        </View>
                      </View>
                    )}
                    {!compareMode && (
                      <InsightCard
                        title={conversation.title}
                        date={conversation.updatedAt}
                        messageCount={conversation.messages?.length || 0}
                        rating={conversation.rating}
                        hasAnalysis={!!conversation.analysis}
                        onPress={() => handleConversationPress(conversation)}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Analysis Modal */}
      <ConversationAnalysisModal
        visible={!!selectedConversation}
        onClose={handleCloseModal}
        conversation={selectedConversation}
        analysis={selectedAnalysis}
        loading={analyzingId === selectedConversation?._id}
        onAnalyze={handleAnalyze}
        onAddNotes={handleAddNotes}
        onAddRating={handleAddRating}
      />

      {/* Comparison Modal */}
      <ConversationComparisonModal
        visible={showComparisonModal}
        onClose={handleCloseComparison}
        comparison={comparisonData}
        loading={comparisonLoading}
        conversationA={selectedForCompare[0]}
        conversationB={selectedForCompare[1]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 20,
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
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xl,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.xs,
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
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },

  // Compare Mode
  compareModeContainer: {
    marginBottom: SPACING.md,
  },
  compareModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 2,
    borderColor: '#6366F1',
    backgroundColor: COLORS.white,
  },
  compareModeButtonActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  compareModeButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: '#6366F1',
  },
  compareModeButtonTextActive: {
    color: COLORS.white,
  },
  compareModeHint: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },

  // Compare Action
  compareActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: '#6366F1',
    marginBottom: SPACING.md,
    ...SHADOWS.medium,
  },
  compareActionButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Compare Preview
  comparePreviewContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  comparePreviewCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: '#EEF2FF',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  comparePreviewBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  comparePreviewBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  comparePreviewTitle: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    fontWeight: '500',
  },
  comparePreviewPlaceholder: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    backgroundColor: '#F8F9FA',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.light,
    borderStyle: 'dashed',
  },
  comparePreviewPlaceholderText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
  },

  // Compare Card Styling
  compareCardWrapper: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  compareCardBorder: {
    borderRadius: BORDER_RADIUS.lg + 2,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  compareCardBorderSelected: {
    borderColor: '#6366F1',
  },
  compareSelectionIndicator: {
    position: 'absolute',
    top: -8,
    right: -4,
    zIndex: 10,
  },
  compareSelectionBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
    ...SHADOWS.small,
  },
  compareSelectionBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.white,
  },

  // Existing styles
  conversationsSection: {
    marginTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  emptyState: {
    alignItems: 'center',
    padding: SPACING.xxl,
    marginTop: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
