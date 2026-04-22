import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';
import Button from './Button';
import { conversationAPI } from '../services/api';

// ─── Quick Setup ─────────────────────────────────────────────────────────────
// User types a plain-language description → backend extracts structured fields
// → user reviews / edits each field → confirms

function QuickSetup({ onExtracted, onSwitchToAdvanced, onClose }) {
  const [description, setDescription] = useState('');
  const [extracting, setExtracting] = useState(false);

  const handleExtract = async () => {
    if (!description.trim()) {
      Alert.alert('Empty description', 'Please describe your situation first.');
      return;
    }
    setExtracting(true);
    try {
      const response = await conversationAPI.extractContext(description.trim());
      if (response.success) {
        onExtracted(response.data);
      } else {
        Alert.alert('Error', response.message || 'Could not extract scenario details. Please try again.');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not extract scenario details. Check your connection.');
    } finally {
      setExtracting(false);
    }
  };

  return (
    <View style={styles.quickWrap}>
      <Text style={styles.stepTitle}>Describe your situation</Text>
      <Text style={styles.stepDescription}>
        Write naturally — who you're talking to, what you want to accomplish, and any context
        that matters. We'll pull out the details for you.
      </Text>

      <TextInput
        style={[styles.input, styles.textAreaLarge]}
        placeholder={
          'e.g. "I want to ask my manager Sarah for a 15% raise — she\'s been ' +
          'distant lately and I\'m nervous about it. We meet tomorrow in her office."'
        }
        value={description}
        onChangeText={setDescription}
        placeholderTextColor={COLORS.text.light}
        multiline
        maxLength={2000}
        autoFocus
      />
      <Text style={styles.charCount}>{description.length} / 2000</Text>

      <Button
        title={extracting ? 'Analysing…' : 'Continue →'}
        onPress={handleExtract}
        disabled={extracting || !description.trim()}
        loading={extracting}
        style={styles.primaryBtn}
      />

      <TouchableOpacity onPress={onSwitchToAdvanced} style={styles.advancedLink}>
        <Text style={styles.advancedLinkText}>Prefer to fill in fields manually? Advanced setup →</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Review Screen ────────────────────────────────────────────────────────────
// Editable chips/fields after extraction. User confirms or tweaks before creating.

function ReviewExtracted({ extracted, onConfirm, onBack, loading }) {
  const [fields, setFields] = useState({
    title: extracted.title || '',
    place: extracted.place || '',
    person: extracted.person || '',
    personRole: extracted.personRole || '',
    reason: extracted.reason || '',
    goal: extracted.goal || '',
    additionalInfo: extracted.additionalInfo || '',
  });

  const set = (key, value) => setFields((prev) => ({ ...prev, [key]: value }));

  const handleConfirm = () => {
    if (!fields.title.trim()) {
      Alert.alert('Required', 'Please enter a title for this scenario.');
      return;
    }
    if (!fields.reason.trim() && !fields.goal.trim()) {
      Alert.alert('Required', 'Please fill in at least a Reason or Goal.');
      return;
    }
    onConfirm(fields);
  };

  return (
    <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.stepContent}>
        <View style={styles.reviewHeader}>
          <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
          <Text style={styles.reviewHeaderText}>Review your scenario</Text>
        </View>
        <Text style={styles.stepDescription}>
          We pulled these details from your description. Tap any field to edit.
        </Text>

        <ReviewField
          label="Scenario title"
          icon="bookmark-outline"
          value={fields.title}
          onChangeText={(v) => set('title', v)}
          placeholder="e.g. Asking Manager Sarah for a Raise"
          required
        />
        <ReviewField
          label="Location"
          icon="location-outline"
          value={fields.place}
          onChangeText={(v) => set('place', v)}
          placeholder="e.g. Manager's office"
        />
        <ReviewField
          label="Person"
          icon="person-outline"
          value={fields.person}
          onChangeText={(v) => set('person', v)}
          placeholder="e.g. Sarah"
        />
        <ReviewField
          label="Their role"
          icon="briefcase-outline"
          value={fields.personRole}
          onChangeText={(v) => set('personRole', v)}
          placeholder="e.g. Direct manager"
        />
        <ReviewField
          label="Reason"
          icon="help-circle-outline"
          value={fields.reason}
          onChangeText={(v) => set('reason', v)}
          placeholder="Why do you want to have this conversation?"
          multiline
          required
          hint="Background / motivation"
        />
        <ReviewField
          label="Goal"
          icon="flag-outline"
          value={fields.goal}
          onChangeText={(v) => set('goal', v)}
          placeholder="What do you hope to achieve?"
          multiline
          required
          hint="Desired outcome"
        />
        <ReviewField
          label="Extra context"
          icon="information-circle-outline"
          value={fields.additionalInfo}
          onChangeText={(v) => set('additionalInfo', v)}
          placeholder="Relationship dynamics, past conversations, constraints…"
          multiline
        />

        <View style={styles.reviewActions}>
          <Button title="Back" onPress={onBack} variant="outline" style={styles.reviewBackBtn} />
          <Button
            title="Create & Start"
            onPress={handleConfirm}
            loading={loading}
            disabled={loading}
            style={styles.reviewConfirmBtn}
          />
        </View>
      </View>
    </ScrollView>
  );
}

function ReviewField({ label, icon, value, onChangeText, placeholder, multiline, required, hint }) {
  return (
    <View style={styles.reviewFieldWrap}>
      <View style={styles.reviewFieldHeader}>
        <Ionicons name={icon} size={14} color={COLORS.text.secondary} />
        <Text style={styles.reviewFieldLabel}>
          {label}
          {required && <Text style={styles.requiredStar}> *</Text>}
        </Text>
        {hint && <Text style={styles.reviewFieldHint}>{hint}</Text>}
      </View>
      <TextInput
        style={[styles.input, multiline && styles.textAreaSmall, !value && styles.inputEmpty]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.text.light}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
    </View>
  );
}

// ─── Advanced Setup (original 4-step wizard) ──────────────────────────────────

function AdvancedSetup({ onClose, onCreate, onSwitchToQuick }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    place: '',
    person: '',
    personRole: '',
    reason: '',
    goal: '',
    additionalInfo: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step === 1 && !formData.title.trim()) {
      Alert.alert('Required', 'Please enter a conversation title');
      return;
    }
    if (step === 2 && (!formData.place.trim() || !formData.person.trim())) {
      Alert.alert('Required', 'Please enter the place and person details');
      return;
    }
    if (step === 3 && (!formData.reason.trim() || !formData.goal.trim())) {
      Alert.alert('Required', 'Please enter the reason and goal');
      return;
    }
    if (step < 4) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const context = {
        place: formData.place,
        person: formData.person,
        personRole: formData.personRole,
        reason: formData.reason,
        goal: formData.goal,
        additionalInfo: formData.additionalInfo,
      };
      await onCreate({ title: formData.title, context });
      setFormData({ title: '', place: '', person: '', personRole: '', reason: '', goal: '', additionalInfo: '' });
      setStep(1);
      onClose();
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to create scenario');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Name Your Scenario</Text>
            <Text style={styles.stepDescription}>Give this practice scenario a memorable name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Requesting a Raise from Manager"
              value={formData.title}
              onChangeText={(v) => handleChange('title', v)}
              placeholderTextColor={COLORS.text.light}
            />
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Set the Scene</Text>
            <Text style={styles.stepDescription}>
              Where is this conversation happening and who are you talking to?
            </Text>
            <Text style={styles.label}>Location / Place</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Manager's office, Conference room"
              value={formData.place}
              onChangeText={(v) => handleChange('place', v)}
              placeholderTextColor={COLORS.text.light}
            />
            <Text style={styles.label}>Person's Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Sarah Johnson"
              value={formData.person}
              onChangeText={(v) => handleChange('person', v)}
              placeholderTextColor={COLORS.text.light}
            />
            <Text style={styles.label}>Their Role (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Team Lead, HR Manager"
              value={formData.personRole}
              onChangeText={(v) => handleChange('personRole', v)}
              placeholderTextColor={COLORS.text.light}
            />
          </View>
        );
      case 3:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Define Your Purpose</Text>
            <Text style={styles.stepDescription}>
              What's the reason for this conversation and what do you hope to achieve?
            </Text>
            <Text style={styles.label}>Reason for Conversation</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g., I've been exceeding my targets for 6 months…"
              value={formData.reason}
              onChangeText={(v) => handleChange('reason', v)}
              placeholderTextColor={COLORS.text.light}
              multiline
              numberOfLines={3}
            />
            <Text style={styles.label}>Your Goal</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g., Get a 15% salary increase or promotion…"
              value={formData.goal}
              onChangeText={(v) => handleChange('goal', v)}
              placeholderTextColor={COLORS.text.light}
              multiline
              numberOfLines={3}
            />
          </View>
        );
      case 4:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Additional Context (Optional)</Text>
            <Text style={styles.stepDescription}>
              Any other details that might help the AI understand your situation better
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g., Company policy, past conversations, relationship dynamics…"
              value={formData.additionalInfo}
              onChangeText={(v) => handleChange('additionalInfo', v)}
              placeholderTextColor={COLORS.text.light}
              multiline
              numberOfLines={4}
            />
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>Summary</Text>
              <Text style={styles.summaryText}><Text style={styles.summaryLabel}>Title: </Text>{formData.title}</Text>
              <Text style={styles.summaryText}><Text style={styles.summaryLabel}>With: </Text>{formData.person}{formData.personRole ? ` (${formData.personRole})` : ''}</Text>
              <Text style={styles.summaryText}><Text style={styles.summaryLabel}>At: </Text>{formData.place}</Text>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Progress */}
      <View style={styles.progressContainer}>
        {[1, 2, 3, 4].map((s) => (
          <View key={s} style={[styles.progressDot, step >= s && styles.progressDotActive]} />
        ))}
      </View>
      <Text style={styles.progressText}>Step {step} of 4</Text>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {renderStep()}
        <TouchableOpacity onPress={onSwitchToQuick} style={styles.advancedLink}>
          <Text style={styles.advancedLinkText}>← Try Quick Setup instead</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        {step > 1 && (
          <Button title="Back" onPress={handleBack} variant="outline" style={styles.footerButton} />
        )}
        {step < 4 ? (
          <Button title="Next" onPress={handleNext} style={[styles.footerButton, step === 1 && styles.fullWidthButton]} />
        ) : (
          <Button title="Create & Start" onPress={handleSubmit} loading={loading} style={[styles.footerButton, styles.fullWidthButton]} />
        )}
      </View>
    </>
  );
}

// ─── Root Modal ───────────────────────────────────────────────────────────────

const ScenarioCreationModal = ({ visible, onClose, onCreate }) => {
  // 'quick' | 'review' | 'advanced'
  const [mode, setMode] = useState('quick');
  const [extracted, setExtracted] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setMode('quick');
    setExtracted(null);
    onClose();
  };

  const handleExtracted = (data) => {
    setExtracted(data);
    setMode('review');
  };

  const handleConfirmReview = async (fields) => {
    setSubmitting(true);
    try {
      const context = {
        place: fields.place,
        person: fields.person,
        personRole: fields.personRole,
        reason: fields.reason,
        goal: fields.goal,
        additionalInfo: fields.additionalInfo,
      };
      await onCreate({ title: fields.title, context });
      setMode('quick');
      setExtracted(null);
      onClose();
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to create scenario');
    } finally {
      setSubmitting(false);
    }
  };

  const modeTitle =
    mode === 'quick' ? 'New Practice Scenario' :
    mode === 'review' ? 'Review Details' :
    'Manual Setup';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text.primary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{modeTitle}</Text>
            <View style={styles.placeholder} />
          </View>

          {mode === 'quick' && (
            <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
              <QuickSetup
                onExtracted={handleExtracted}
                onSwitchToAdvanced={() => setMode('advanced')}
                onClose={handleClose}
              />
            </ScrollView>
          )}

          {mode === 'review' && extracted && (
            <ReviewExtracted
              extracted={extracted}
              onConfirm={handleConfirmReview}
              onBack={() => setMode('quick')}
              loading={submitting}
            />
          )}

          {mode === 'advanced' && (
            <AdvancedSetup
              onClose={handleClose}
              onCreate={async (data) => {
                await onCreate(data);
              }}
              onSwitchToQuick={() => setMode('quick')}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    height: '90%',
    paddingTop: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e4e6eb',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  placeholder: { width: 32 },

  scrollContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },

  // ── Quick Setup ──
  quickWrap: {
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  textAreaLarge: {
    minHeight: 140,
    textAlignVertical: 'top',
  },
  charCount: {
    alignSelf: 'flex-end',
    fontSize: 11,
    color: COLORS.text.light,
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  primaryBtn: {
    marginTop: SPACING.xs,
  },
  advancedLink: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  advancedLinkText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
  },

  // ── Review Screen ──
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  reviewHeaderText: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  reviewFieldWrap: {
    marginTop: SPACING.md,
  },
  reviewFieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  reviewFieldLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
    flex: 1,
  },
  reviewFieldHint: {
    fontSize: 11,
    color: COLORS.text.light,
    fontStyle: 'italic',
  },
  requiredStar: {
    color: COLORS.error,
  },
  inputEmpty: {
    borderColor: '#d0d3db',
    backgroundColor: '#fafafa',
  },
  textAreaSmall: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  reviewActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  reviewBackBtn: { flex: 1 },
  reviewConfirmBtn: { flex: 2 },

  // ── Advanced Setup shared ──
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#e4e6eb',
    marginHorizontal: 4,
  },
  progressDotActive: {
    backgroundColor: COLORS.primary,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  progressText: {
    textAlign: 'center',
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.md,
  },
  stepContent: {
    paddingBottom: SPACING.xl,
    paddingTop: SPACING.md,
  },
  stepTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  stepDescription: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  label: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e4e6eb',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    backgroundColor: COLORS.white,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  summaryBox: {
    backgroundColor: '#f8f9fb',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.lg,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  summaryTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  summaryText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: '#e4e6eb',
    gap: SPACING.md,
  },
  footerButton: { flex: 1 },
  fullWidthButton: { flex: 1 },
});

export default ScenarioCreationModal;
