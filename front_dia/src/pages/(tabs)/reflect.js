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

    setStats({
      total,
      analyzed,
      avgRating: avgRating.toFixed(1),
    });
  };

  // Handle conversation selection
  const handleConversationPress = async (conversation) => {
    setSelectedConversation(conversation);
    
    // If conversation has stored analysis, show it
    if (conversation.analysis) {
      setSelectedAnalysis(conversation.analysis);
    } else {
      setSelectedAnalysis(null);
    }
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
                  {stats.avgRating > 0 ? stats.avgRating : '-'}
                </Text>
                <Text style={styles.statLabel}>Avg Rating</Text>
              </View>
            </View>
          )}

          {/* Conversations List */}
          {conversations.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubbles-outline" size={64} color={COLORS.text.light} />
              <Text style={styles.emptyTitle}>No Completed Conversations</Text>
              <Text style={styles.emptyText}>
                Complete a practice conversation to see insights and reflections here.
              </Text>
            </View>
          ) : (
            <View style={styles.conversationsSection}>
              <Text style={styles.sectionTitle}>Your Conversations</Text>
              {conversations.map((conversation) => (
                <InsightCard
                  key={conversation._id}
                  title={conversation.title}
                  date={conversation.updatedAt}
                  messageCount={conversation.messages?.length || 0}
                  rating={conversation.rating}
                  hasAnalysis={!!conversation.analysis}
                  onPress={() => handleConversationPress(conversation)}
                />
              ))}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
    backgroundColor: '#f8f9fa',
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

