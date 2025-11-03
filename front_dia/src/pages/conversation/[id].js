import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';
import { MessageBubble, SuggestionCard, FeedbackModal } from '../../components';
import { conversationAPI } from '../../services/api';

export default function ConversationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const scrollViewRef = useRef();

  const [conversation, setConversation] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState({
    visible: false,
    feedback: '',
    improvedSuggestions: [],
  });

  useEffect(() => {
    loadConversation();
  }, [id]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollViewRef.current && conversation?.messages) {
      setTimeout(() => {
        scrollViewRef.current.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [conversation?.messages]);

  const loadConversation = async () => {
    try {
      setLoading(true);
      const response = await conversationAPI.getById(id);
      if (response.success) {
        setConversation(response.data);

        // If conversation is draft, start it automatically
        if (response.data.status === 'draft') {
          await startConversation();
        } else if (response.data.status === 'active') {
          // Load suggestions if conversation is already active
          await loadSuggestions();
        }
      }
    } catch (error) {
      console.log('Failed to load conversation, using mock data:', error.message);

      // Create mock conversation data
      const mockConversation = {
        _id: id,
        title: 'Practice Scenario (Mock)',
        status: 'active',
        context: {
          place: 'Manager\'s office',
          person: 'Your Manager',
          personRole: 'Direct Supervisor',
          goal: 'Request a salary increase',
          reason: 'You have been exceeding targets'
        },
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setConversation(mockConversation);
      setSuggestions(getMockSuggestions());
    } finally {
      setLoading(false);
    }
  };

  const startConversation = async () => {
    try {
      const response = await conversationAPI.start(id);
      if (response.success) {
        setConversation(response.data.conversation);
        setSuggestions(response.data.suggestions || []);
      }
    } catch (error) {
      // Fallback to mock suggestions if API fails
      console.log('Using mock suggestions due to API error:', error.message);
      setSuggestions(getMockSuggestions());
    }
  };

  const loadSuggestions = async () => {
    // In a real scenario, we'd need to regenerate suggestions
    // For now, use mock suggestions
    setSuggestions(getMockSuggestions());
  };

  const getMockSuggestions = () => {
    return [
      {
        text: "I'd like to discuss my performance and compensation. Do you have time for a quick conversation?",
        tone: "Professional",
        description: "Formal and structured"
      },
      {
        text: "Hey, I was hoping we could chat about how things have been going and maybe talk about my role.",
        tone: "Friendly",
        description: "Warm and approachable"
      },
      {
        text: "I want to talk about a raise. Based on my recent contributions, I believe I've earned it.",
        tone: "Direct",
        description: "Clear and to the point"
      },
      {
        text: "I appreciate all the opportunities here. I'd like to explore if there's room to discuss my compensation given my expanded responsibilities.",
        tone: "Diplomatic",
        description: "Tactful and considerate"
      },
      {
        text: "I've exceeded my targets consistently this year. I'm here to discuss fair compensation for my contributions.",
        tone: "Assertive",
        description: "Confident and evidence-based"
      }
    ];
  };

  const handleSuggestionSelect = async (suggestion) => {
    // Handle both object and string formats
    const messageText = typeof suggestion === 'object' ? suggestion.text : suggestion;
    await sendMessage(messageText, false);
  };

  const handleCustomMessageSend = async () => {
    if (!customMessage.trim()) {
      Alert.alert('Empty Message', 'Please enter a message');
      return;
    }
    await sendMessage(customMessage, true);
    setCustomMessage('');
    setShowCustomInput(false);
  };

  const handleGetFeedback = async () => {
    if (!customMessage.trim()) {
      Alert.alert('Empty Message', 'Please enter a message to get feedback');
      return;
    }

    try {
      setSending(true);
      const response = await conversationAPI.getFeedback(id, customMessage);
      if (response.success) {
        setFeedbackModal({
          visible: true,
          feedback: response.data.feedback,
          improvedSuggestions: response.data.improvedSuggestions || [],
        });
      }
    } catch (error) {
      console.log('API error, using mock feedback:', error.message);

      // Mock feedback data
      setFeedbackModal({
        visible: true,
        feedback: "Good start! Your message is clear, but it could be more specific. Consider adding concrete examples of your achievements and the value you've brought to the team. Also, timing is important - choose a moment when your manager isn't rushed.",
        improvedSuggestions: [
          {
            text: "I'd like to schedule a time to discuss my compensation. I've consistently exceeded my targets by 20% and taken on the Smith account successfully.",
            tone: "Professional",
            description: "Data-driven and formal"
          },
          {
            text: "Can we chat about my role? I'm proud of what I've accomplished lately and wanted to talk about next steps, including compensation.",
            tone: "Friendly",
            description: "Warm with achievements"
          },
          {
            text: "I've delivered strong results this quarter. Let's discuss fair compensation for my contributions.",
            tone: "Direct",
            description: "Brief and confident"
          }
        ],
      });
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (message, isCustom) => {
    try {
      setSending(true);
      const response = await conversationAPI.respond(id, message, isCustom);
      if (response.success) {
        setConversation(response.data.conversation);
        setSuggestions(response.data.nextSuggestions || []);
      }
    } catch (error) {
      console.log('API error, using mock flow:', error.message);

      // Mock conversation flow
      const newUserMessage = {
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
      };

      const newOtherMessage = {
        role: 'other',
        content: "That's interesting. Tell me more about what you're thinking.",
        timestamp: new Date().toISOString()
      };

      setConversation(prev => ({
        ...prev,
        messages: [...(prev?.messages || []), newUserMessage, newOtherMessage]
      }));

      // Generate new mock suggestions
      setSuggestions(getMockSuggestions());
    } finally {
      setSending(false);
    }
  };

  const handleCompleteConversation = () => {
    Alert.alert(
      'Complete Scenario',
      'Are you ready to finish this practice session?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              await conversationAPI.complete(id);
              Alert.alert(
                'Great Job! 🎉',
                'Your practice session is complete. Keep practicing to build confidence!',
                [
                  {
                    text: 'View History',
                    onPress: () => router.push('/(tabs)/conversations'),
                  },
                  {
                    text: 'Done',
                    onPress: () => router.back(),
                  },
                ]
              );
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to complete conversation');
            }
          },
        },
      ]
    );
  };

  const handleUseFeedbackSuggestion = (suggestion) => {
    setCustomMessage(suggestion);
    setFeedbackModal({ ...feedbackModal, visible: false });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading conversation...</Text>
      </View>
    );
  }

  if (!conversation) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Conversation not found</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {conversation.title}
          </Text>
          <Text style={styles.headerSubtitle}>
            with {conversation.context.person}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleCompleteConversation}
          style={styles.completeButton}
        >
          <Text style={styles.completeButtonText}>✓</Text>
        </TouchableOpacity>
      </View>

      {/* Context Info Banner */}
      <View style={styles.contextBanner}>
        <Text style={styles.contextText}>
          📍 {conversation.context.place}
        </Text>
        <Text style={styles.contextText}>
          🎯 {conversation.context.goal}
        </Text>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
      >
        {conversation.messages.length === 0 ? (
          <View style={styles.welcomeContainer}>
            <Text style={styles.welcomeEmoji}>👋</Text>
            <Text style={styles.welcomeTitle}>Ready to Practice?</Text>
            <Text style={styles.welcomeText}>
              Choose a suggested response below to start the conversation, or write your own!
            </Text>
          </View>
        ) : (
          conversation.messages.map((message, index) => (
            <MessageBubble
              key={index}
              message={message}
              isUser={message.role === 'user'}
            />
          ))
        )}
        {sending && (
          <View style={styles.typingIndicator}>
            <View style={styles.typingBubble}>
              <Text style={styles.typingText}>Typing...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Suggestions / Input Area */}
      <View style={styles.inputArea}>
        {showCustomInput ? (
          <View style={styles.customInputContainer}>
            <TextInput
              style={styles.customInput}
              placeholder="Type your message..."
              value={customMessage}
              onChangeText={setCustomMessage}
              placeholderTextColor={COLORS.text.light}
              multiline
              maxLength={500}
            />
            <View style={styles.customInputActions}>
              <TouchableOpacity
                onPress={() => {
                  setShowCustomInput(false);
                  setCustomMessage('');
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleGetFeedback}
                style={[styles.actionButton, styles.feedbackButton]}
                disabled={sending || !customMessage.trim()}
              >
                <Text style={styles.actionButtonText}>Get Feedback</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCustomMessageSend}
                style={[styles.actionButton, styles.sendButton]}
                disabled={sending || !customMessage.trim()}
              >
                <Text style={styles.actionButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <Text style={styles.suggestionsTitle}>💡 Choose Your Approach</Text>
            <Text style={styles.suggestionsSubtitle}>
              Select a response style that feels right for this situation
            </Text>
            <ScrollView
              style={styles.suggestionsScroll}
              contentContainerStyle={styles.suggestionsContent}
            >
              {suggestions.map((suggestion, index) => (
                <SuggestionCard
                  key={index}
                  suggestion={suggestion}
                  onPress={() => handleSuggestionSelect(suggestion)}
                  disabled={sending}
                />
              ))}
              <TouchableOpacity
                style={styles.customButton}
                onPress={() => setShowCustomInput(true)}
                disabled={sending}
              >
                <Text style={styles.customButtonIcon}>✏️</Text>
                <Text style={styles.customButtonText}>Write your own message</Text>
              </TouchableOpacity>
            </ScrollView>
          </>
        )}
      </View>

      {/* Feedback Modal */}
      <FeedbackModal
        visible={feedbackModal.visible}
        onClose={() => setFeedbackModal({ ...feedbackModal, visible: false })}
        feedback={feedbackModal.feedback}
        improvedSuggestions={feedbackModal.improvedSuggestions}
        onUseSuggestion={handleUseFeedbackSuggestion}
      />
    </KeyboardAvoidingView>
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
  errorText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.error,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xxl + 10,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  backButton: {
    padding: SPACING.xs,
  },
  backButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    color: COLORS.text.primary,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  completeButton: {
    backgroundColor: COLORS.success,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
  },
  contextBanner: {
    backgroundColor: '#fff9e6',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.secondary,
  },
  contextText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginBottom: 2,
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: '#fafafa',
  },
  messagesContent: {
    padding: SPACING.md,
  },
  welcomeContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.lg,
  },
  welcomeEmoji: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  welcomeTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  welcomeText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  typingIndicator: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  typingBubble: {
    backgroundColor: '#f0f0f0',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  typingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontStyle: 'italic',
  },
  inputArea: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.light,
    padding: SPACING.md,
    maxHeight: '50%',
  },
  suggestionsTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  suggestionsSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.sm,
  },
  suggestionsScroll: {
    maxHeight: 320,
  },
  suggestionsContent: {
    paddingBottom: SPACING.sm,
  },
  customButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    borderStyle: 'dashed',
  },
  customButtonIcon: {
    fontSize: FONTS.sizes.lg,
    marginRight: SPACING.sm,
  },
  customButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    fontWeight: '600',
  },
  customInputContainer: {
    backgroundColor: COLORS.white,
  },
  customInput: {
    backgroundColor: '#f8f9fa',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    minHeight: 80,
    maxHeight: 150,
    textAlignVertical: 'top',
  },
  customInputActions: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.light,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  actionButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  feedbackButton: {
    backgroundColor: COLORS.secondary,
  },
  sendButton: {
    backgroundColor: COLORS.primary,
  },
  actionButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    fontWeight: '600',
  },
});



