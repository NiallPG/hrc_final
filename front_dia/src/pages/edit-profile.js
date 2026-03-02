import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../services/api';
import { Input } from '../components';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../config';

const GOAL_OPTIONS = [
  'Improve confidence',
  'Better conflict resolution',
  'Stronger leadership presence',
  'Clearer communication',
  'Build empathy',
  'Networking skills',
];

const SITUATION_OPTIONS = [
  'Giving feedback',
  'Receiving criticism',
  'Public speaking',
  'Difficult conversations',
  'Negotiation',
  'Team conflicts',
  'Job interviews',
  'Asking for a raise',
];

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [primaryGoal, setPrimaryGoal] = useState('');
  const [communicationGoals, setCommunicationGoals] = useState([]);
  const [challengingSituations, setChallengingSituations] = useState([]);
  const [comfortLevel, setComfortLevel] = useState(3);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await userAPI.getProfile();
      if (response.success) {
        const { data } = response;
        setName(data.name || '');
        setDisplayName(data.profile?.displayName || '');
        setBio(data.profile?.bio || '');
        setPrimaryGoal(data.onboarding?.primaryGoal || '');
        setCommunicationGoals(data.onboarding?.communicationGoals || []);
        setChallengingSituations(data.onboarding?.challengingSituations || []);
        setComfortLevel(data.onboarding?.comfortLevel || 3);
      }
    } catch (error) {
      console.warn('Failed to load profile:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleArrayItem = (arr, setArr, item) => {
    if (arr.includes(item)) {
      setArr(arr.filter(i => i !== item));
    } else {
      setArr([...arr, item]);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name is required.');
      return;
    }

    setSaving(true);
    try {
      const response = await userAPI.updateProfile({
        name: name.trim(),
        displayName: displayName.trim(),
        bio: bio.trim(),
        primaryGoal,
        communicationGoals,
        challengingSituations,
        comfortLevel,
      });

      if (response.success) {
        await updateUser({ name: name.trim() });
        Alert.alert('Success', 'Profile updated successfully.');
        router.back();
      } else {
        Alert.alert('Error', response.message || 'Failed to update profile.');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {/* Basic Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          <Input
            label="Name"
            placeholder="Your full name"
            value={name}
            onChangeText={setName}
            accessibilityLabel="Full name"
          />
          <Input
            label="Display Name"
            placeholder="How you'd like to be called"
            value={displayName}
            onChangeText={setDisplayName}
            accessibilityLabel="Display name"
          />
          <Input
            label="Bio"
            placeholder="Tell us a little about yourself"
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
            accessibilityLabel="Bio"
          />
        </View>

        {/* Communication Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Communication Preferences</Text>
          <Text style={styles.sectionDescription}>
            These preferences help personalize your practice scenarios.
          </Text>

          <Text style={styles.fieldLabel}>Primary Goal</Text>
          <View style={styles.chipContainer}>
            {GOAL_OPTIONS.map((goal) => (
              <TouchableOpacity
                key={goal}
                style={[styles.chip, primaryGoal === goal && styles.chipActive]}
                onPress={() => setPrimaryGoal(primaryGoal === goal ? '' : goal)}
                accessibilityLabel={`Primary goal: ${goal}`}
                accessibilityRole="button"
                accessibilityState={{ selected: primaryGoal === goal }}
              >
                <Text style={[styles.chipText, primaryGoal === goal && styles.chipTextActive]}>
                  {goal}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Communication Goals</Text>
          <View style={styles.chipContainer}>
            {GOAL_OPTIONS.map((goal) => (
              <TouchableOpacity
                key={goal}
                style={[styles.chip, communicationGoals.includes(goal) && styles.chipActive]}
                onPress={() => toggleArrayItem(communicationGoals, setCommunicationGoals, goal)}
                accessibilityLabel={`Communication goal: ${goal}`}
                accessibilityRole="button"
                accessibilityState={{ selected: communicationGoals.includes(goal) }}
              >
                <Text
                  style={[
                    styles.chipText,
                    communicationGoals.includes(goal) && styles.chipTextActive,
                  ]}
                >
                  {goal}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Challenging Situations</Text>
          <View style={styles.chipContainer}>
            {SITUATION_OPTIONS.map((situation) => (
              <TouchableOpacity
                key={situation}
                style={[
                  styles.chip,
                  challengingSituations.includes(situation) && styles.chipActive,
                ]}
                onPress={() =>
                  toggleArrayItem(challengingSituations, setChallengingSituations, situation)
                }
                accessibilityLabel={`Challenging situation: ${situation}`}
                accessibilityRole="button"
                accessibilityState={{ selected: challengingSituations.includes(situation) }}
              >
                <Text
                  style={[
                    styles.chipText,
                    challengingSituations.includes(situation) && styles.chipTextActive,
                  ]}
                >
                  {situation}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Comfort Level</Text>
          <View style={styles.comfortRow}>
            {[1, 2, 3, 4, 5].map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.comfortButton,
                  comfortLevel === level && styles.comfortButtonActive,
                ]}
                onPress={() => setComfortLevel(level)}
                accessibilityLabel={`Comfort level ${level} of 5`}
                accessibilityRole="button"
                accessibilityState={{ selected: comfortLevel === level }}
              >
                <Text
                  style={[
                    styles.comfortText,
                    comfortLevel === level && styles.comfortTextActive,
                  ]}
                >
                  {level}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.comfortLabels}>
            <Text style={styles.comfortLabelText}>Beginner</Text>
            <Text style={styles.comfortLabelText}>Expert</Text>
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel="Save profile changes"
          accessibilityRole="button"
        >
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.saveButtonText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl + 10,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  content: {
    padding: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  sectionDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  fieldLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.light,
    backgroundColor: '#f8f9fa',
  },
  chipActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#fef2f2',
  },
  chipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  comfortRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  comfortButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.light,
    backgroundColor: '#f8f9fa',
  },
  comfortButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  comfortText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text.secondary,
  },
  comfortTextActive: {
    color: COLORS.white,
  },
  comfortLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  comfortLabelText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
  },
});
