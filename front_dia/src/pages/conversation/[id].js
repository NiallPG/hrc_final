import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  // True while POST /next-suggestions is in-flight — only fired on explicit "Need ideas?" tap.
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  // Whether the suggestion carousel tray is expanded (user tapped "Need ideas?")
  const [showSuggestions, setShowSuggestions] = useState(false);
  // Visible error state. { message, retry, dismissable } | null. Replaces silent mock fallbacks.
  const [errorBanner, setErrorBanner] = useState(null);
  const [customMessage, setCustomMessage] = useState('');
  const inputRef = useRef(null);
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

  // Fetch the next-turn suggestions for the current conversation state.
  // Fired in the background after /start and /respond so the AI message
  // can render immediately and suggestions catch up a beat later.
  const fetchSuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const response = await conversationAPI.nextSuggestions(id);
      if (response.success) {
        setSuggestions(response.data.suggestions || []);
      } else {
        setSuggestions([]);
        setErrorBanner({
          message: response.message || "Couldn't load suggestions.",
          retry: () => fetchSuggestions(),
          dismissable: true,
        });
      }
    } catch (error) {
      setSuggestions([]);
      setErrorBanner({
        message:
          error.message ||
          'Suggestions are offline. You can still write your own message.',
        retry: () => fetchSuggestions(),
        dismissable: true,
      });
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const loadConversation = async () => {
    try {
      setLoading(true);
      setErrorBanner(null);
      const response = await conversationAPI.getById(id);
      if (response.success) {
        setConversation(response.data);
        if (response.data.status === 'draft') {
          await startConversation();
        }
        // No auto-fetch of suggestions — user asks for them via "Need ideas?"
      }
    } catch (error) {
      console.error('Failed to load conversation:', error);
      setErrorBanner({
        message:
          error.message ||
          "Couldn't load this conversation. Check that the backend is running.",
        retry: () => loadConversation(),
        dismissable: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const startConversation = async () => {
    try {
      setErrorBanner(null);
      const response = await conversationAPI.start(id);
      if (response.success) {
        setConversation(response.data.conversation);
        // No auto-fetch — suggestions are on demand only
      }
    } catch (error) {
      console.error('Failed to start conversation:', error);
      setErrorBanner({
        message:
          error.message ||
          "Couldn't start the conversation. The AI service may be offline.",
        retry: () => startConversation(),
        dismissable: false,
      });
    }
  };

  const handleSuggestionSelect = async (suggestion) => {
    const messageText = typeof suggestion === 'object' ? suggestion.text : suggestion;
    // Populate the input with the suggestion text, then send it as custom (typed)
    setCustomMessage(messageText);
    await sendMessage(messageText, false);
  };

  const handleCustomMessageSend = async () => {
    if (!customMessage.trim()) {
      Alert.alert('Empty Message', 'Please enter a message');
      return;
    }
    await sendMessage(customMessage, true);
    // sendMessage clears customMessage on success
  };

  // "Need ideas?" handler — fetch suggestions lazily and show the tray
  const handleNeedIdeas = useCallback(async () => {
    setShowSuggestions(true);
    if (suggestions.length === 0 && !loadingSuggestions) {
      await fetchSuggestions();
    }
  }, [suggestions.length, loadingSuggestions]);

  const handleGetFeedback = async () => {
    if (!customMessage.trim()) {
      Alert.alert('Empty Message', 'Please enter a message to get feedback');
      return;
    }
    const messageForFeedback = customMessage;
    try {
      setSending(true);
      setErrorBanner(null);
      const response = await conversationAPI.getFeedback(id, messageForFeedback);
      if (response.success) {
        setFeedbackModal({
          visible: true,
          feedback: response.data.feedback,
          improvedSuggestions: response.data.improvedSuggestions || [],
        });
      } else {
        setErrorBanner({
          message: response.message || "Couldn't generate feedback right now.",
          retry: () => handleGetFeedback(),
          dismissable: true,
        });
      }
    } catch (error) {
      console.error('Failed to get feedback:', error);
      setErrorBanner({
        message:
          error.message ||
          "Couldn't generate feedback. AI service may be offline.",
        retry: () => handleGetFeedback(),
        dismissable: true,
      });
    } finally {
      setSending(false);
    }
  };

  // Returns true on success, false on failure so callers can decide whether
  // to clear the input field.
  const sendMessage = async (message, isCustom) => {
    setSending(true);
    setErrorBanner(null);
    // Collapse suggestion tray and clear stale suggestions after every send.
    setSuggestions([]);
    setShowSuggestions(false);
    try {
      const response = await conversationAPI.respond(id, message, isCustom);
      if (response.success) {
        setConversation(response.data.conversation);
        setCustomMessage('');
        // Suggestions are on-demand only — user taps "Need ideas?" to fetch them.
        return true;
      }
      // Preserve typed text on failure so user doesn't have to retype.
      setErrorBanner({
        message: response.message || "Couldn't send your message.",
        retry: () => sendMessage(message, isCustom),
        dismissable: true,
      });
      return false;
    } catch (error) {
      console.error('Failed to send message:', error);
      setErrorBanner({
        message:
          error.message ||
          "AI service is offline — your message wasn't sent. Try again?",
        retry: () => sendMessage(message, isCustom),
        dismissable: true,
      });
      return false;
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

      {/* ── Error banner (visible only when AI/network failed) ── */}
      {errorBanner && (
        <View style={styles.errorBanner}>
          <Ionicons
            name="cloud-offline-outline"
            size={16}
            color={COLORS.error}
            style={{ marginRight: SPACING.xs }}
          />
          <Text style={styles.errorBannerText} numberOfLines={2}>
            {errorBanner.message}
          </Text>
          {errorBanner.retry && (
            <TouchableOpacity
              onPress={() => {
                const fn = errorBanner.retry;
                setErrorBanner(null);
                fn();
              }}
              style={styles.errorBannerBtn}
            >
              <Text style={styles.errorBannerBtnText}>Retry</Text>
            </TouchableOpacity>
          )}
          {errorBanner.dismissable && (
            <TouchableOpacity
              onPress={() => setErrorBanner(null)}
              style={styles.errorBannerDismiss}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={16} color={COLORS.error} />
            </TouchableOpacity>
          )}
        </View>
      )}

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
              Type your opening line below and hit Send — or tap{' '}
              <Text style={{ fontStyle: 'italic' }}>Need ideas?</Text>
              {' '}if you'd like AI-suggested approaches first.
            </Text>
          </View>
        ) : (
          conversation.messages.map((message, index) => (
            <MessageBubble key={index} message={message} isUser={message.role === 'user'} />
          ))
        )}
        {sending && renderTypingIndicator()}
      </ScrollView>

      {/* ── Bottom bar ── */}
      {isCompleted ? (
        <View style={styles.completedBanner}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
          <Text style={styles.completedText}>
            Session complete — head to Reflect for your full analysis.
          </Text>
        </View>
      ) : (
        <View style={styles.bottomBar}>
          {/* Primary: text input + Send */}
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Type your message…"
              value={customMessage}
              onChangeText={setCustomMessage}
              placeholderTextColor={COLORS.text.light}
              multiline
              maxLength={500}
              editable={!sending}
            />
            <TouchableOpacity
              onPress={handleCustomMessageSend}
              style={[styles.sendIconBtn, (!customMessage.trim() || sending) && styles.sendIconBtnDisabled]}
              disabled={sending || !customMessage.trim()}
              activeOpacity={0.75}
            >
              {sending ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Ionicons name="send" size={18} color={COLORS.white} />
              )}
            </TouchableOpacity>
          </View>

          {/* Secondary row: Feedback + Need ideas */}
          <View style={styles.secondaryRow}>
            <TouchableOpacity
              onPress={handleGetFeedback}
              style={styles.secondaryBtn}
              disabled={sending || !customMessage.trim()}
            >
              <Ionicons name="sparkles-outline" size={14} color={customMessage.trim() ? COLORS.secondary : COLORS.text.light} />
              <Text style={[styles.secondaryBtnText, !customMessage.trim() && styles.secondaryBtnDisabled]}>
                Feedback
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={showSuggestions ? () => setShowSuggestions(false) : handleNeedIdeas}
              style={styles.secondaryBtn}
              disabled={sending}
            >
              <Ionicons
                name={showSuggestions ? 'chevron-down' : 'bulb-outline'}
                size={14}
                color={COLORS.primary}
              />
              <Text style={styles.needIdeasText}>
                {showSuggestions ? 'Hide ideas' : 'Need ideas?'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Lazy suggestion carousel — only shown when user asks */}
          {showSuggestions && (
            <View style={styles.suggestionsDrawer}>
              {loadingSuggestions && suggestions.length === 0 ? (
                <View style={styles.suggestionsLoading}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.suggestionsLoadingText}>Generating ideas…</Text>
                </View>
              ) : suggestions.length === 0 ? (
                <View style={styles.suggestionsLoading}>
                  <Ionicons name="alert-circle-outline" size={16} color={COLORS.text.light} />
                  <Text style={styles.suggestionsLoadingText}>
                    No suggestions available — try writing your own above.
                  </Text>
                </View>
              ) : (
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
              )}
            </View>
          )}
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
              Your practice session is complete. Head to Reflect for your full analysis and insights.
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => {
                  setSuccessModal({ visible: false });
                  router.push('/(tabs)/reflect');
                }}
              >
                <Text style={styles.modalBtnCancelText}>Full Insights</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => setSuccessModal({ visible: false })}
              >
                <Text style={styles.modalBtnPrimaryText}>Close</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.modalLink}
              onPress={() => {
                setSuccessModal({ visible: false });
                router.push('/(tabs)/conversations');
              }}
            >
              <Text style={styles.modalLinkText}>View History</Text>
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

  // ── Primary input row ──
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
  },
  textInput: {
    flex: 1,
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
  sendIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  sendIconBtnDisabled: {
    backgroundColor: COLORS.primary + '55',
  },

  // ── Secondary action row ──
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.xs,
    gap: SPACING.md,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: SPACING.xs,
  },
  secondaryBtnText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  secondaryBtnDisabled: {
    color: COLORS.text.light,
  },
  needIdeasText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },

  // ── Suggestion drawer (shown on demand) ──
  suggestionsDrawer: {
    marginTop: SPACING.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e4e6eb',
    paddingTop: SPACING.sm,
  },
  carouselContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },

  // ── Error banner (visible offline / failure state) ──
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.error + '12',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.error + '30',
  },
  errorBannerText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.error,
    fontWeight: '600',
    lineHeight: 16,
  },
  errorBannerBtn: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.error,
    marginLeft: SPACING.xs,
  },
  errorBannerBtnText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: '700',
  },
  errorBannerDismiss: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
    marginLeft: 4,
  },

  // ── Suggestions loading / empty ──
  suggestionsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  suggestionsLoadingText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    fontStyle: 'italic',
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
