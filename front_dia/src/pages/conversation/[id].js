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
  Modal,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';
import { MessageBubble, SuggestionCard, FeedbackModal } from '../../components';
import { conversationAPI } from '../../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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
  const [confirmModal, setConfirmModal] = useState({
    visible: false,
  });
  const [successModal, setSuccessModal] = useState({
    visible: false,
  });

  // Animated dots for typing indicator
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (sending) {
      const animate = (dot, delay) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
          ])
        );
      const a1 = animate(dot1, 0);
      const a2 = animate(dot2, 150);
      const a3 = animate(dot3, 300);
      a1.start();
      a2.start();
      a3.start();
      return () => { a1.stop(); a2.stop(); a3.stop(); };
    }
  }, [sending]);

  useEffect(() => {
    loadConversation();
  }, [id]);

  useEffect(() => {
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
        if (response.data.status === 'draft') {
          await startConversation();
        } else if (response.data.status === 'active') {
          await loadSuggestions();
        }
      }
    } catch (error) {
      console.log('Failed to load conversation, using mock data:', error.message);
      const mockConversation = {
        _id: id,
        title: 'Practice Scenario (Mock)',
        status: 'active',
        context: {
          place: "Manager's office",
          person: 'Your Manager',
          personRole: 'Direct Supervisor',
          goal: 'Request a salary increase',
          reason: 'You have been exceeding targets',
        },
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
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
      console.log('Using mock suggestions due to API error:', error.message);
      setSuggestions(getMockSuggestions());
    }
  };

  const loadSuggestions = async () => {
    setSuggestions(getMockSuggestions());
  };

  const getMockSuggestions = () => {
    return [
      {
        text: "I'd like to discuss my performance and compensation. Do you have time for a quick conversation?",
        tone: 'Professional',
        description: 'Formal and structured',
      },
      {
        text: 'Hey, I was hoping we could chat about how things have been going and maybe talk about my role.',
        tone: 'Friendly',
        description: 'Warm and approachable',
      },
      {
        text: "I want to talk about a raise. Based on my recent contributions, I believe I've earned it.",
        tone: 'Direct',
        description: 'Clear and to the point',
      },
      {
        text: "I appreciate all the opportunities here. I'd like to explore if there's room to discuss my compensation given my expanded responsibilities.",
        tone: 'Diplomatic',
        description: 'Tactful and considerate',
      },
      {
        text: "I've exceeded my targets consistently this year. I'm here to discuss fair compensation for my contributions.",
        tone: 'Assertive',
        description: 'Confident and evidence-based',
      },
    ];
  };

  const handleSuggestionSelect = async (suggestion) => {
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
      setFeedbackModal({
        visible: true,
        feedback:
          "Good start! Your message is clear, but it could be more specific. Consider adding concrete examples of your achievements and the value you've brought to the team. Also, timing is important - choose a moment when your manager isn't rushed.",
        improvedSuggestions: [
          {
            text: "I'd like to schedule a time to discuss my compensation. I've consistently exceeded my targets by 20% and taken on the Smith account successfully.",
            tone: 'Professional',
            description: 'Data-driven and formal',
          },
          {
            text: "Can we chat about my role? I'm proud of what I've accomplished lately and wanted to talk about next steps, including compensation.",
            tone: 'Friendly',
            description: 'Warm with achievements',
          },
          {
            text: "I've delivered strong results this quarter. Let's discuss fair compensation for my contributions.",
            tone: 'Direct',
            description: 'Brief and confident',
          },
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
      const newUserMessage = {
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      };
      const newOtherMessage = {
        role: 'other',
        content: "That's interesting. Tell me more about what you're thinking.",
        timestamp: new Date().toISOString(),
      };
      setConversation((prev) => ({
        ...prev,
        messages: [...(prev?.messages || []), newUserMessage, newOtherMessage],
      }));
      setSuggestions(getMockSuggestions());
    } finally {
      setSending(false);
    }
  };

  const performComplete = async () => {
    try {
      setSending(true);
      const response = await conversationAPI.complete(id);
      if (response && response.success) {
        const updatedConversation = response.data;
        setConversation(updatedConversation);
        try {
          const refreshedResponse = await conversationAPI.getById(id);
          if (refreshedResponse.success) {
            setConversation(refreshedResponse.data);
          }
        } catch (reloadError) {
          console.log('Could not reload conversation, using response data:', reloadError);
        }
        setSuccessModal({ visible: true });
      } else {
        const errorMsg = response?.message || 'Failed to complete conversation. Please try again.';
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error completing conversation:', error);
      const errorMsg =
        error.message ||
        error.data?.message ||
        'Failed to complete conversation. Please check your connection and try again.';
      Alert.alert('Error', errorMsg);
    } finally {
      setSending(false);
    }
  };

  const handleCompleteConversation = () => {
    setConfirmModal({ visible: true });
  };

  const handleUseFeedbackSuggestion = (suggestion) => {
    setCustomMessage(suggestion);
    setFeedbackModal({ ...feedbackModal, visible: false });
  };

  // ─── Loading state ───
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Preparing your conversation...</Text>
      </View>
    );
  }

  if (!conversation) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={COLORS.error} />
        <Text style={styles.errorText}>Conversation not found</Text>
      </View>
    );
  }

  const isCompleted = conversation.status === 'completed';
  const hasMessages = conversation.messages && conversation.messages.length > 0;

  // ─── Typing indicator dots ───
  const renderTypingIndicator = () => {
    const dotStyle = (anim) => ({
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: COLORS.text.light,
      marginHorizontal: 2,
      transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }],
    });
    return (
      <View style={styles.typingRow}>
        <View style={styles.typingAvatarPlaceholder}>
          <Ionicons name="person" size={14} color={COLORS.white} />
        </View>
        <View style={styles.typingBubble}>
          <Animated.View style={dotStyle(dot1)} />
          <Animated.View style={dotStyle(dot2)} />
          <Animated.View style={dotStyle(dot3)} />
        </View>
      </View>
    );
  };

  // ─── Render ───
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={COLORS.text.primary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {conversation.title}
          </Text>
          <View style={styles.headerMeta}>
            <Ionicons name="person-circle-outline" size={13} color={COLORS.text.light} />
            <Text style={styles.headerSubtitle}>
              {conversation.context.person}
              {isCompleted && '  ·  Completed'}
            </Text>
          </View>
        </View>

        {!isCompleted ? (
          <TouchableOpacity
            onPress={handleCompleteConversation}
            style={styles.doneBtn}
            disabled={sending}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        ) : (
          <View style={[styles.doneBtn, styles.doneBtnDisabled]}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.white} />
            <Text style={styles.doneBtnText}>Done</Text>
          </View>
        )}
      </View>

      {/* ── Compact context pill ── */}
      <View style={styles.contextBar}>
        <View style={styles.contextPill}>
          <Ionicons name="location-outline" size={12} color={COLORS.text.secondary} />
          <Text style={styles.contextPillText}>{conversation.context.place}</Text>
        </View>
        <View style={styles.contextDivider} />
        <View style={styles.contextPill}>
          <Ionicons name="flag-outline" size={12} color={COLORS.text.secondary} />
          <Text style={styles.contextPillText} numberOfLines={1}>
            {conversation.context.goal}
          </Text>
        </View>
      </View>

      {/* ── Messages area  (takes ALL available space) ── */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesArea}
        contentContainerStyle={[
          styles.messagesContent,
          !hasMessages && styles.messagesContentCentered,
        ]}
      >
        {!hasMessages ? (
          <View style={styles.welcome}>
            <View style={styles.welcomeIconRing}>
              <Ionicons name="chatbubbles-outline" size={40} color={COLORS.primary} />
            </View>
            <Text style={styles.welcomeTitle}>Ready to Practice!</Text>
            <Text style={styles.welcomeSubtitle}>
              Swipe through the suggested approaches below and tap one to start the conversation —
              or write your own message.
            </Text>
          </View>
        ) : (
          conversation.messages.map((message, index) => (
            <MessageBubble key={index} message={message} isUser={message.role === 'user'} />
          ))
        )}
        {sending && renderTypingIndicator()}
      </ScrollView>

      {/* ── Bottom bar: suggestions / custom input ── */}
      {isCompleted ? (
        <View style={styles.completedBanner}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          <Text style={styles.completedText}>
            Session complete — check Reflect for insights!
          </Text>
        </View>
      ) : showCustomInput ? (
        /* Custom input mode */
        <View style={styles.bottomBar}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Type your message..."
              value={customMessage}
              onChangeText={setCustomMessage}
              placeholderTextColor={COLORS.text.light}
              multiline
              maxLength={500}
            />
          </View>
          <View style={styles.inputActions}>
            <TouchableOpacity
              onPress={() => {
                setShowCustomInput(false);
                setCustomMessage('');
              }}
              style={styles.inputActionBtn}
            >
              <Ionicons name="close-circle-outline" size={18} color={COLORS.text.secondary} />
              <Text style={styles.inputActionLabel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleGetFeedback}
              style={[styles.inputActionBtn, styles.feedbackBtn]}
              disabled={sending || !customMessage.trim()}
            >
              <Ionicons name="sparkles-outline" size={16} color={COLORS.dark} />
              <Text style={[styles.inputActionLabel, { color: COLORS.dark, fontWeight: '700' }]}>
                Feedback
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleCustomMessageSend}
              style={[styles.inputActionBtn, styles.sendBtn]}
              disabled={sending || !customMessage.trim()}
            >
              <Ionicons name="send" size={16} color={COLORS.white} />
              <Text style={[styles.inputActionLabel, { color: COLORS.white, fontWeight: '700' }]}>
                Send
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Suggestion carousel mode */
        <View style={styles.bottomBar}>
          <View style={styles.suggestionsHeader}>
            <View style={styles.suggestionsLabelRow}>
              <Ionicons name="bulb-outline" size={16} color={COLORS.secondary} />
              <Text style={styles.suggestionsLabel}>
                {hasMessages ? 'Your Next Move' : 'Choose Your Approach'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.writeOwnBtn}
              onPress={() => setShowCustomInput(true)}
              disabled={sending}
            >
              <Ionicons name="create-outline" size={16} color={COLORS.primary} />
              <Text style={styles.writeOwnText}>Write own</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContent}
            decelerationRate="fast"
            snapToInterval={SCREEN_WIDTH * 0.72 + SPACING.sm}
            snapToAlignment="start"
          >
            {suggestions.map((suggestion, index) => (
              <SuggestionCard
                key={index}
                suggestion={suggestion}
                onPress={() => handleSuggestionSelect(suggestion)}
                disabled={sending}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Feedback Modal ── */}
      <FeedbackModal
        visible={feedbackModal.visible}
        onClose={() => setFeedbackModal({ ...feedbackModal, visible: false })}
        feedback={feedbackModal.feedback}
        improvedSuggestions={feedbackModal.improvedSuggestions}
        onUseSuggestion={handleUseFeedbackSuggestion}
      />

      {/* ── Confirmation Modal ── */}
      <Modal
        visible={confirmModal.visible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setConfirmModal({ visible: false })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="flag" size={28} color={COLORS.primary} />
            </View>
            <Text style={styles.modalTitle}>Complete Scenario</Text>
            <Text style={styles.modalMessage}>
              Ready to finish? Once completed, you can view reflective insights in the Reflect tab.
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => setConfirmModal({ visible: false })}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => {
                  setConfirmModal({ visible: false });
                  performComplete();
                }}
                disabled={sending}
              >
                {sending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.modalBtnPrimaryText}>Complete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Success Modal ── */}
      <Modal
        visible={successModal.visible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setSuccessModal({ visible: false })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={[styles.modalIconCircle, { backgroundColor: COLORS.success + '15' }]}>
              <Ionicons name="trophy" size={32} color={COLORS.success} />
            </View>
            <Text style={[styles.modalTitle, { color: COLORS.success }]}>Great Job!</Text>
            <Text style={styles.modalMessage}>
              Your practice session is complete. Check out your reflective insights!
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => {
                  setSuccessModal({ visible: false });
                  router.push('/(tabs)/conversations');
                }}
              >
                <Text style={styles.modalBtnCancelText}>View History</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => {
                  setSuccessModal({ visible: false });
                  router.push('/(tabs)/reflect');
                }}
              >
                <Text style={styles.modalBtnPrimaryText}>View Insights</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.modalLink}
              onPress={() => {
                setSuccessModal({ visible: false });
                router.back();
              }}
            >
              <Text style={styles.modalLinkText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// ──────────────────────────────────────
//  Styles
// ──────────────────────────────────────
const styles = StyleSheet.create({
  // ── Container ──
  container: {
    flex: 1,
    backgroundColor: '#f8f9fb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fb',
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  errorText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.error,
    marginTop: SPACING.sm,
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xxl + 10,
    paddingBottom: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e4e6eb',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.success,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.xs + 2,
    borderRadius: BORDER_RADIUS.full,
  },
  doneBtnDisabled: {
    backgroundColor: COLORS.text.light,
    opacity: 0.5,
  },
  doneBtnText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: '700',
  },

  // ── Context bar ──
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    backgroundColor: COLORS.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e4e6eb',
  },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  contextPillText: {
    fontSize: 11,
    color: COLORS.text.secondary,
    flex: 1,
  },
  contextDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#e4e6eb',
    marginHorizontal: SPACING.sm,
  },

  // ── Messages ──
  messagesArea: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  messagesContentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  // ── Welcome ──
  welcome: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  welcomeIconRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  welcomeTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  welcomeSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // ── Typing indicator ──
  typingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  typingAvatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.text.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.xs,
  },
  typingBubble: {
    flexDirection: 'row',
    backgroundColor: '#f0f2f5',
    borderRadius: 18,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    alignItems: 'center',
  },

  // ── Bottom bar ──
  bottomBar: {
    backgroundColor: COLORS.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e4e6eb',
    paddingTop: SPACING.sm,
    paddingBottom: Platform.OS === 'ios' ? SPACING.lg : SPACING.sm,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
  },
  suggestionsLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  suggestionsLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  writeOwnBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  writeOwnText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
  carouselContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },

  // ── Custom input ──
  inputRow: {
    paddingHorizontal: SPACING.md,
  },
  textInput: {
    backgroundColor: '#f0f2f5',
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    minHeight: 50,
    maxHeight: 100,
    textAlignVertical: 'top',
  },
  inputActions: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.xs,
    gap: SPACING.xs,
  },
  inputActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flex: 1,
    paddingVertical: SPACING.xs + 4,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: '#f0f2f5',
  },
  inputActionLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  feedbackBtn: {
    backgroundColor: COLORS.secondary,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
  },

  // ── Completed banner ──
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.success + '12',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.success + '40',
  },
  completedText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.success,
    fontWeight: '600',
  },

  // ── Modals ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary + '12',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  modalBtns: {
    flexDirection: 'row',
    gap: SPACING.sm,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    paddingVertical: SPACING.sm + 4,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  modalBtnCancel: {
    backgroundColor: '#f0f2f5',
  },
  modalBtnPrimary: {
    backgroundColor: COLORS.primary,
  },
  modalBtnCancelText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    fontWeight: '600',
  },
  modalBtnPrimaryText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: '700',
  },
  modalLink: {
    paddingVertical: SPACING.sm,
    marginTop: SPACING.xs,
  },
  modalLinkText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
    fontWeight: '500',
  },
});
