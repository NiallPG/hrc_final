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
} from 'react-native';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';
import Button from './Button';

const ScenarioCreationModal = ({ visible, onClose, onCreate }) => {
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
    // Validate current step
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
    
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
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
      // Reset form
      setFormData({
        title: '',
        place: '',
        person: '',
        personRole: '',
        reason: '',
        goal: '',
        additionalInfo: '',
      });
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
            <Text style={styles.stepDescription}>
              Give this practice scenario a memorable name
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Requesting a Raise from Manager"
              value={formData.title}
              onChangeText={(value) => handleChange('title', value)}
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
            
            <Text style={styles.label}>Location/Place</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Manager's office, Conference room"
              value={formData.place}
              onChangeText={(value) => handleChange('place', value)}
              placeholderTextColor={COLORS.text.light}
            />

            <Text style={styles.label}>Person's Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Sarah Johnson"
              value={formData.person}
              onChangeText={(value) => handleChange('person', value)}
              placeholderTextColor={COLORS.text.light}
            />

            <Text style={styles.label}>Their Role (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Team Lead, HR Manager"
              value={formData.personRole}
              onChangeText={(value) => handleChange('personRole', value)}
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
              placeholder="e.g., I've been exceeding my targets for 6 months..."
              value={formData.reason}
              onChangeText={(value) => handleChange('reason', value)}
              placeholderTextColor={COLORS.text.light}
              multiline
              numberOfLines={3}
            />

            <Text style={styles.label}>Your Goal</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g., Get a 15% salary increase or promotion..."
              value={formData.goal}
              onChangeText={(value) => handleChange('goal', value)}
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
              placeholder="e.g., Company policy, past conversations, relationship dynamics..."
              value={formData.additionalInfo}
              onChangeText={(value) => handleChange('additionalInfo', value)}
              placeholderTextColor={COLORS.text.light}
              multiline
              numberOfLines={4}
            />

            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>📋 Summary</Text>
              <Text style={styles.summaryText}><Text style={styles.summaryLabel}>Title:</Text> {formData.title}</Text>
              <Text style={styles.summaryText}><Text style={styles.summaryLabel}>With:</Text> {formData.person} {formData.personRole ? `(${formData.personRole})` : ''}</Text>
              <Text style={styles.summaryText}><Text style={styles.summaryLabel}>At:</Text> {formData.place}</Text>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Create Practice Scenario</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            {[1, 2, 3, 4].map((s) => (
              <View
                key={s}
                style={[
                  styles.progressDot,
                  step >= s && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
          <Text style={styles.progressText}>Step {step} of 4</Text>

          {/* Content */}
          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {renderStep()}
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.footer}>
            {step > 1 && (
              <Button
                title="Back"
                onPress={handleBack}
                variant="outline"
                style={styles.footerButton}
              />
            )}
            {step < 4 ? (
              <Button
                title="Next"
                onPress={handleNext}
                style={[styles.footerButton, step === 1 && styles.fullWidthButton]}
              />
            ) : (
              <Button
                title="Create & Start"
                onPress={handleSubmit}
                loading={loading}
                style={[styles.footerButton, styles.fullWidthButton]}
              />
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.primary,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
  },
  placeholder: {
    width: 32,
  },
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
    backgroundColor: COLORS.light,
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
  scrollContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  stepContent: {
    paddingBottom: SPACING.xl,
  },
  stepTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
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
    borderColor: COLORS.light,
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
    backgroundColor: '#f8f9fa',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
  },
  summaryTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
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
    borderTopColor: COLORS.light,
    gap: SPACING.md,
  },
  footerButton: {
    flex: 1,
  },
  fullWidthButton: {
    flex: 1,
  },
});

export default ScenarioCreationModal;



