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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';
import { ScenarioCreationModal, DebugAuthButtons } from '../../components';
import { conversationAPI } from '../../services/api';
import { useAuth } from '../../context';

export default function ScenariosScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Debug: Log auth status
  useEffect(() => {
    console.log('📋 Scenarios Screen - Auth Status:', {
      isAuthenticated,
      hasUser: !!user,
      userEmail: user?.email
    });
  }, [isAuthenticated, user]);

  // Predefined scenario templates
  const templates = [
    {
      title: 'Request a Raise',
      icon: 'cash-outline',
      description: 'Practice asking for a salary increase',
      context: {
        place: 'Manager\'s office',
        person: 'Your Manager',
        personRole: 'Direct Supervisor',
        reason: 'You have been exceeding targets and taking on additional responsibilities',
        goal: 'Negotiate a fair salary increase or promotion',
      },
    },
    {
      title: 'Address Missed Deadline',
      icon: 'calendar-outline',
      description: 'Handle a difficult conversation about delays',
      context: {
        place: 'Conference room',
        person: 'Project Manager',
        personRole: 'Team Lead',
        reason: 'A project deadline was missed due to unforeseen challenges',
        goal: 'Explain the situation professionally and propose a solution',
      },
    },
    {
      title: 'Conflict Resolution',
      icon: 'people-outline',
      description: 'Resolve a disagreement with a colleague',
      context: {
        place: 'Office common area',
        person: 'Team Member',
        personRole: 'Colleague',
        reason: 'There has been a misunderstanding affecting team collaboration',
        goal: 'Clear the air and restore a positive working relationship',
      },
    },
    {
      title: 'Feedback Discussion',
      icon: 'stats-chart-outline',
      description: 'Receive and respond to performance feedback',
      context: {
        place: 'Manager\'s office',
        person: 'Your Manager',
        personRole: 'Supervisor',
        reason: 'Quarterly performance review meeting',
        goal: 'Understand feedback and discuss growth opportunities',
      },
    },
  ];

  useEffect(() => {
    loadScenarios();
  }, []);

  const loadScenarios = async () => {
    try {
      setLoading(true);
      const response = await conversationAPI.getAll();
      if (response.success) {
        setScenarios(response.data || []);
      }
    } catch (error) {
      console.error('Error loading scenarios:', error);
      Alert.alert('Error', 'Failed to load scenarios');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadScenarios();
    setRefreshing(false);
  }, []);

  const handleCreateScenario = async (data) => {
    try {
      console.log('🔄 Creating scenario...', { isAuthenticated, hasUser: !!user });
      const response = await conversationAPI.create(data);
      if (response.success) {
        // Navigate to the conversation screen
        router.push(`/conversation/${response.data._id}`);
      }
    } catch (error) {
      console.error('❌ Failed to create scenario:', error);

      // Provide specific error message for 401
      if (error.status === 401) {
        Alert.alert(
          'Authentication Required',
          'Your session has expired. Please log out and log in again.',
          [
            { text: 'OK' },
            { text: 'Go to Profile', onPress: () => router.push('/(tabs)/profile') }
          ]
        );
      }
      throw error; // Let modal handle the error
    }
  };

  const handleTemplateSelect = async (template) => {
    Alert.alert(
      template.title,
      template.description,
      [
        {
          text: 'Customize',
          onPress: () => setModalVisible(true),
        },
        {
          text: 'Start Now',
          onPress: async () => {
            try {
              const response = await conversationAPI.create({
                title: template.title,
                context: template.context,
              });
              if (response.success) {
                router.push(`/conversation/${response.data._id}`);
              }
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to create scenario');
            }
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleScenarioPress = (scenario) => {
    router.push(`/conversation/${scenario._id}`);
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading scenarios...</Text>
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
            <Text style={styles.title}>Practice Scenarios</Text>
            <Text style={styles.subtitle}>Build confidence through practice</Text>
          </View>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.createButtonText}>+ New</Text>
          </TouchableOpacity>
        </View>

        {/* Temporary Debug Tools - Remove after fixing auth
        <DebugAuthButtons /> */}

        {/* Templates Section */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="flag" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Quick Start Templates</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Choose from common workplace scenarios
          </Text>
          <View style={styles.templatesGrid}>
            {templates.map((template, index) => (
              <TouchableOpacity
                key={index}
                style={styles.templateCard}
                onPress={() => handleTemplateSelect(template)}
                activeOpacity={0.7}
              >
                <Ionicons name={template.icon} size={32} color={COLORS.primary} style={styles.templateIcon} />
                <Text style={styles.templateTitle}>{template.title}</Text>
                <Text style={styles.templateDescription} numberOfLines={2}>
                  {template.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* My Scenarios Section */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="document-text" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>My Scenarios</Text>
          </View>
          {scenarios.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubbles-outline" size={64} color={COLORS.text.light} />
              <Text style={styles.emptyStateTitle}>No scenarios yet</Text>
              <Text style={styles.emptyStateText}>
                Create your first practice scenario or choose from a template above
              </Text>
              <TouchableOpacity
                style={styles.emptyStateButton}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.emptyStateButtonText}>Create Scenario</Text>
              </TouchableOpacity>
            </View>
          ) : (
            scenarios.map((scenario) => (
              <TouchableOpacity
                key={scenario._id}
                style={styles.scenarioCard}
                onPress={() => handleScenarioPress(scenario)}
                activeOpacity={0.7}
              >
                <View style={styles.scenarioHeader}>
                  <Text style={styles.scenarioTitle}>{scenario.title}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(scenario.status) + '20' },
                    ]}
                  >
                    <Ionicons 
                      name={getStatusIconName(scenario.status)} 
                      size={12} 
                      color={getStatusColor(scenario.status)} 
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: getStatusColor(scenario.status) },
                      ]}
                    >
                      {getStatusText(scenario.status)}
                    </Text>
                  </View>
                </View>
                <View style={styles.scenarioDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="person-outline" size={16} color={COLORS.text.secondary} />
                    <Text style={styles.scenarioDetail}>
                      {scenario.context.person || 'N/A'}
                      {scenario.context.personRole ? ` (${scenario.context.personRole})` : ''}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={16} color={COLORS.text.secondary} />
                    <Text style={styles.scenarioDetail}>
                      {scenario.context.place || 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="chatbubble-outline" size={16} color={COLORS.text.secondary} />
                    <Text style={styles.scenarioDetail}>
                      {scenario.messages?.length || 0} messages
                    </Text>
                  </View>
                </View>
                <Text style={styles.scenarioDate}>
                  {new Date(scenario.updatedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Creation Modal */}
      <ScenarioCreationModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onCreate={handleCreateScenario}
      />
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
    marginBottom: SPACING.xl,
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
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
  },
  sectionDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.md,
  },
  templatesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  templateCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.light,
    ...SHADOWS.small,
  },
  templateIcon: {
    marginBottom: SPACING.xs,
  },
  templateTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  templateDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 18,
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
  scenarioCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.light,
    ...SHADOWS.small,
  },
  scenarioHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  scenarioTitle: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginRight: SPACING.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  scenarioDetails: {
    marginBottom: SPACING.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: SPACING.xs,
  },
  scenarioDetail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    flex: 1,
  },
  scenarioDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    marginTop: SPACING.xs,
  },
});
