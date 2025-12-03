import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

export default function ConversationAnalysisModal({
  visible,
  onClose,
  conversation,
  analysis,
  loading,
  onAnalyze,
  onAddNotes,
  onAddRating,
}) {
  const [notes, setNotes] = useState(conversation?.notes || '');
  const [rating, setRating] = useState(conversation?.rating || 0);
  const [isEditingNotes, setIsEditingNotes] = useState(false);

  const handleSaveNotes = async () => {
    if (notes.trim() && onAddNotes) {
      await onAddNotes(notes);
      setIsEditingNotes(false);
    }
  };

  const handleRating = async (newRating) => {
    setRating(newRating);
    if (onAddRating) {
      await onAddRating(newRating);
    }
  };

  const renderSection = (title, items, iconName, iconColor = COLORS.primary) => {
    if (!items || items.length === 0) return null;
    
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name={iconName} size={20} color={iconColor} style={styles.sectionIcon} />
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        {items.map((item, index) => (
          <View key={index} style={styles.bulletItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.modalTitle} numberOfLines={2}>
              {conversation?.title}
            </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Rating Section */}
            <View style={styles.ratingSection}>
              <Text style={styles.ratingLabel}>Rate this conversation:</Text>
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => handleRating(star)}
                    style={styles.starButton}
                  >
                    <Ionicons 
                      name={star <= rating ? 'star' : 'star-outline'}
                      size={32}
                      color={star <= rating ? COLORS.secondary : COLORS.light}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Notes Section */}
            <View style={styles.notesSection}>
              <View style={styles.notesSectionHeader}>
                <Text style={styles.notesLabel}>Personal Notes:</Text>
                {!isEditingNotes && conversation?.notes && (
                  <TouchableOpacity onPress={() => setIsEditingNotes(true)}>
                    <Text style={styles.editButton}>Edit</Text>
                  </TouchableOpacity>
                )}
              </View>
              {isEditingNotes ? (
                <View>
                  <TextInput
                    style={styles.notesInput}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Add your personal notes about this conversation..."
                    placeholderTextColor={COLORS.text.light}
                    multiline
                    numberOfLines={4}
                  />
                  <View style={styles.notesActions}>
                    <TouchableOpacity
                      onPress={() => {
                        setNotes(conversation?.notes || '');
                        setIsEditingNotes(false);
                      }}
                      style={styles.cancelButton}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleSaveNotes}
                      style={styles.saveButton}
                    >
                      <Text style={styles.saveButtonText}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity onPress={() => setIsEditingNotes(true)}>
                  <Text style={[
                    styles.notesDisplay,
                    !conversation?.notes && styles.notesPlaceholder
                  ]}>
                    {conversation?.notes || 'Tap to add notes...'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Analysis Section */}
            {!analysis && !loading && (
              <TouchableOpacity
                style={styles.analyzeButton}
                onPress={onAnalyze}
              >
                <Ionicons name="sparkles" size={20} color={COLORS.white} />
                <Text style={styles.analyzeButtonText}>
                  Generate AI Analysis
                </Text>
              </TouchableOpacity>
            )}

            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>
                  Analyzing your conversation...
                </Text>
              </View>
            )}

            {analysis && !loading && (
              <View style={styles.analysisContainer}>
                <Text style={styles.analysisTitle}>AI-Generated Insights</Text>
                
                {/* Overall Assessment */}
                {analysis.overallAssessment && (
                  <View style={[styles.section, styles.overallSection]}>
                    <Text style={styles.overallText}>
                      {analysis.overallAssessment}
                    </Text>
                  </View>
                )}

                {/* Strengths */}
                {renderSection('Strengths', analysis.strengths, 'fitness-outline', COLORS.success)}

                {/* Areas for Improvement */}
                {renderSection(
                  'Areas for Improvement',
                  analysis.areasForImprovement,
                  'trending-up-outline',
                  COLORS.primary
                )}

                {/* Key Takeaways */}
                {renderSection('Key Takeaways', analysis.keyTakeaways, 'bulb-outline', COLORS.secondary)}

                {/* Practice Recommendations */}
                {renderSection(
                  'Practice Recommendations',
                  analysis.practiceRecommendations,
                  'flag-outline',
                  COLORS.primary
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: '90%',
    paddingBottom: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    flex: 1,
    marginRight: SPACING.md,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  scrollView: {
    flex: 1,
  },
  ratingSection: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  ratingLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starButton: {
    padding: SPACING.xs,
  },
  notesSection: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  notesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  notesLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  editButton: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.light,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  notesActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  cancelButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.light,
  },
  cancelButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  saveButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  saveButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: '600',
  },
  notesDisplay: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 22,
  },
  notesPlaceholder: {
    color: COLORS.text.light,
    fontStyle: 'italic',
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    margin: SPACING.lg,
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.medium,
  },
  analyzeButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.white,
  },
  loadingContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  analysisContainer: {
    padding: SPACING.lg,
  },
  analysisTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  overallSection: {
    backgroundColor: '#f8f9fa',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  overallText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionIcon: {
    marginRight: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  bulletItem: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
    paddingLeft: SPACING.md,
  },
  bullet: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    marginRight: SPACING.sm,
    fontWeight: 'bold',
  },
  bulletText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 22,
  },
});

