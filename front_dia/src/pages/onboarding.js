import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  SlideInLeft,
  FadeInDown,
  FadeInUp,
  Layout,
  Easing,
  runOnJS,
  interpolate,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context';
import { userAPI } from '../services';
import { Logo } from '../components';
import PersonalityProfileCard from '../components/PersonalityProfileCard';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TOTAL_STEPS = 7;

// ─── Data Constants ────────────────────────────────────────────────

const INDUSTRIES = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'Retail',
  'Manufacturing', 'Media', 'Legal', 'Government', 'Non-profit', 'Other',
];

const ROLE_LEVELS = [
  'Individual Contributor', 'Team Lead', 'Manager', 'Director', 'VP/Executive',
];

const EXPERIENCE_RANGES = ['0-2', '3-5', '6-10', '11-20', '20+'];

const PRIMARY_GOALS = [
  { id: 'confidence', label: 'Improve confidence', icon: 'flash-outline' },
  { id: 'conflict', label: 'Better conflict resolution', icon: 'handshake-outline' },
  { id: 'leadership', label: 'Stronger leadership presence', icon: 'star-outline' },
  { id: 'communication', label: 'Clearer communication', icon: 'chatbubbles-outline' },
  { id: 'empathy', label: 'Build empathy', icon: 'heart-outline' },
  { id: 'networking', label: 'Networking skills', icon: 'people-outline' },
];

const SITUATIONS = [
  'Giving feedback', 'Receiving criticism', 'Public speaking',
  'Difficult conversations', 'Negotiation', 'Team conflicts',
  'Job interviews', 'Asking for a raise',
];

const COMFORT_LABELS = [
  'Very uncomfortable — I avoid them',
  'Somewhat uncomfortable — I get through them',
  'Neutral — Depends on the situation',
  'Comfortable — I handle most well',
  'Very comfortable — I seek them out',
];

const COMFORT_SHORT = ['Avoid', 'Uneasy', 'Neutral', 'Comfy', 'Seek'];

const COMFORT_COLORS = [
  { base: '#f8d7d7', active: '#d14a4a', text: '#7a1a1a' }, // soft red
  { base: '#fae3cc', active: '#d98a3d', text: '#7a3a10' }, // orange
  { base: '#eeeeee', active: '#888888', text: '#333333' }, // neutral
  { base: '#d9ecd3', active: '#5ea04a', text: '#1f4d16' }, // light green
  { base: '#c2e7bd', active: '#3a8a35', text: '#0f3b0c' }, // green
];

const PRIOR_EXPERIENCE_OPTIONS = [
  { value: 'none', label: 'No prior training', icon: 'document-outline' },
  { value: 'some_reading', label: 'Self-taught (books, articles)', icon: 'book-outline' },
  { value: 'workshops', label: 'Attended workshops', icon: 'easel-outline' },
  { value: 'coaching', label: 'Had professional coaching', icon: 'person-outline' },
  { value: 'extensive', label: 'Extensive training', icon: 'school-outline' },
];

const NARRATIVE_COMPETENCIES = [
  {
    key: 'choiceAgency',
    title: 'Choice & Agency',
    prompt: 'I believe I can choose how to respond and shape my work and life.',
    icon: 'compass-outline',
  },
  {
    key: 'socialContext',
    title: 'Social Context',
    prompt: 'I understand how the context and people around me shape my interactions.',
    icon: 'people-circle-outline',
  },
  {
    key: 'selfEventConnections',
    title: 'Self–Event Connections',
    prompt: 'I reflect on moments in my life to uncover my values and motivations.',
    icon: 'git-network-outline',
  },
  {
    key: 'nonLinearPathways',
    title: 'Non-Linear Pathways',
    prompt: 'I connect lessons from different areas of my life — work, personal, family.',
    icon: 'shuffle-outline',
  },
  {
    key: 'narrativeDevelopment',
    title: 'Narrative Development',
    prompt: 'I can tell a coherent story about who I am and where I am going.',
    icon: 'book-outline',
  },
];

const NARRATIVE_RATING_LABELS = [
  'Strongly disagree',
  'Disagree',
  'Neutral',
  'Agree',
  'Strongly agree',
];

// ─── Progress Bar ──────────────────────────────────────────────────

const ProgressBar = ({ currentStep, totalSteps }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    // Step 1 is welcome (no progress shown), steps 2-6 map to progress 1-5
    const stepProgress = currentStep <= 1 ? 0 : (currentStep - 1) / (totalSteps - 1);
    progress.value = withTiming(stepProgress, { duration: 400, easing: Easing.out(Easing.cubic) });
  }, [currentStep]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (currentStep <= 1) return null;

  return (
    <View style={progressStyles.container}>
      <View style={progressStyles.labels}>
        <Text style={progressStyles.stepText}>Step {currentStep - 1} of {totalSteps - 1}</Text>
      </View>
      <View style={progressStyles.track}>
        <Animated.View style={[progressStyles.fill, fillStyle]} />
      </View>
    </View>
  );
};

const progressStyles = StyleSheet.create({
  container: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.sm },
  labels: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: SPACING.xs },
  stepText: { fontSize: FONTS.sizes.sm, color: COLORS.text.light },
  track: {
    height: 4,
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.full,
  },
});

// ─── Chip Component ────────────────────────────────────────────────

const Chip = ({ label, selected, onPress, delay = 0 }) => {
  const scale = useSharedValue(1);

  const handlePress = () => {
    scale.value = withSequence(
      withTiming(0.92, { duration: 80 }),
      withSpring(1, { damping: 12, stiffness: 200 })
    );
    onPress();
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(300)}
      style={animStyle}
    >
      <TouchableOpacity
        style={[chipStyles.chip, selected && chipStyles.chipSelected]}
        onPress={handlePress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ selected: !!selected }}
        accessibilityLabel={`${label}${selected ? ', selected' : ''}`}
      >
        <Text style={[chipStyles.chipText, selected && chipStyles.chipTextSelected]}>
          {label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const chipStyles = StyleSheet.create({
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.light,
    backgroundColor: COLORS.white,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    fontWeight: '500',
  },
  chipTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
});

// ─── Screen 1: Welcome ────────────────────────────────────────────

const WelcomeScreen = ({ onNext, onSkip }) => {
  const VALUE_PROPS = [
    { icon: 'crosshair-outline', title: 'Practice real scenarios', desc: 'Rehearse tough workplace conversations safely' },
    { icon: 'bulb-outline', title: 'AI-powered coaching', desc: 'Get personalized feedback and strategies' },
    { icon: 'trending-up-outline', title: 'Track your growth', desc: 'See your communication skills improve over time' },
  ];

  return (
    <View style={welcomeStyles.container}>
      <View style={welcomeStyles.yellowCircle1} />
      <View style={welcomeStyles.yellowCircle2} />
      <View style={welcomeStyles.yellowDot1} />
      <View style={welcomeStyles.yellowDot2} />

      <ScrollView contentContainerStyle={welcomeStyles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn.delay(100).duration(600)}>
          <Logo size={100} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(500)}>
          <Text style={welcomeStyles.headline}>Practice Makes Perfect</Text>
          <Text style={welcomeStyles.subtext}>
            Master difficult workplace conversations in a safe, AI-powered environment
          </Text>
        </Animated.View>

        <View style={welcomeStyles.cards}>
          {VALUE_PROPS.map((prop, i) => (
            <Animated.View
              key={prop.title}
              entering={FadeInDown.delay(500 + i * 150).duration(400).springify()}
              style={welcomeStyles.card}
            >
              <View style={welcomeStyles.cardIcon}>
                <Ionicons name={prop.icon} size={28} color={COLORS.primary} />
              </View>
              <View style={welcomeStyles.cardContent}>
                <Text style={welcomeStyles.cardTitle}>{prop.title}</Text>
                <Text style={welcomeStyles.cardDesc}>{prop.desc}</Text>
              </View>
            </Animated.View>
          ))}
        </View>

        <Animated.View entering={FadeInUp.delay(1000).duration(400)} style={welcomeStyles.actions}>
          <TouchableOpacity
            style={welcomeStyles.primaryBtn}
            onPress={onNext}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Get started with onboarding"
          >
            <Text style={welcomeStyles.primaryBtnText}>Get Started</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onSkip}
            style={welcomeStyles.skipBtn}
            accessibilityRole="button"
            accessibilityLabel="Skip setup"
          >
            <Text style={welcomeStyles.skipText}>Skip Setup</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const welcomeStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  scrollContent: { flexGrow: 1, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  headline: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.text.primary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtext: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xl,
  },
  cards: { gap: SPACING.md, marginBottom: SPACING.xl },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  cardIcon: {
    width: 52,
    height: 52,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.text.primary, marginBottom: 2 },
  cardDesc: { fontSize: FONTS.sizes.sm, color: COLORS.text.secondary, lineHeight: 18 },
  actions: { marginTop: 'auto', paddingTop: SPACING.lg },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  primaryBtnText: { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
  skipBtn: { alignItems: 'center', marginTop: SPACING.md, paddingVertical: SPACING.sm },
  skipText: { color: COLORS.text.light, fontSize: FONTS.sizes.sm },
  yellowCircle1: {
    position: 'absolute', top: -60, right: -40, width: 180, height: 180,
    borderRadius: 90, backgroundColor: COLORS.secondary, opacity: 0.12,
  },
  yellowCircle2: {
    position: 'absolute', bottom: -80, left: -70, width: 280, height: 280,
    borderRadius: 140, backgroundColor: COLORS.secondary, opacity: 0.08,
  },
  yellowDot1: {
    position: 'absolute', top: '15%', right: 40, width: 30, height: 30,
    borderRadius: 15, backgroundColor: COLORS.secondary, opacity: 0.2,
  },
  yellowDot2: {
    position: 'absolute', bottom: '35%', left: 30, width: 46, height: 46,
    borderRadius: 23, backgroundColor: COLORS.secondary, opacity: 0.15,
  },
});

// ─── Screen 2: Professional Background ─────────────────────────────

const ProfessionalScreen = ({ data, onChange, onNext, onBack, onSkip }) => {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={formStyles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <Text style={formStyles.headline}>Tell us about yourself</Text>
          <Text style={formStyles.subtext}>This helps us tailor coaching to your professional context</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <Text style={formStyles.label}>Your profession</Text>
          <TextInput
            style={formStyles.input}
            placeholder="e.g., Software Engineer, Marketing Manager"
            placeholderTextColor={COLORS.text.light}
            value={data.profession}
            onChangeText={(text) => onChange({ profession: text })}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250).duration(400)}>
          <Text style={formStyles.label}>Industry</Text>
          <View style={formStyles.chipGrid}>
            {INDUSTRIES.map((industry, i) => (
              <Chip
                key={industry}
                label={industry}
                selected={data.industry === industry}
                onPress={() => onChange({ industry: data.industry === industry ? '' : industry })}
                delay={i * 30}
              />
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(350).duration(400)}>
          <Text style={formStyles.label}>Role level</Text>
          <View style={formStyles.chipGrid}>
            {ROLE_LEVELS.map((role, i) => (
              <Chip
                key={role}
                label={role}
                selected={data.role === role}
                onPress={() => onChange({ role: data.role === role ? '' : role })}
                delay={i * 30}
              />
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(450).duration(400)}>
          <Text style={formStyles.label}>Years of experience</Text>
          <View style={formStyles.chipGrid}>
            {EXPERIENCE_RANGES.map((range, i) => (
              <Chip
                key={range}
                label={range}
                selected={data.yearsExperience === range}
                onPress={() => onChange({ yearsExperience: data.yearsExperience === range ? '' : range })}
                delay={i * 30}
              />
            ))}
          </View>
        </Animated.View>

        <View style={formStyles.footer}>
          <TouchableOpacity
            style={formStyles.primaryBtn}
            onPress={onNext}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Continue to next step"
          >
            <Text style={formStyles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onSkip}
            style={formStyles.skipBtn}
            accessibilityRole="button"
            accessibilityLabel="Skip this step"
          >
            <Text style={formStyles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// ─── Screen 3: Communication Goals ─────────────────────────────────

const GoalsScreen = ({ data, onChange, onNext, onBack, onSkip }) => {
  const handlePrimarySelect = (goalId) => {
    const newPrimary = data.primaryGoal === goalId ? '' : goalId;
    // Remove from secondary if being set as primary
    const newSecondary = data.communicationGoals.filter(g => g !== newPrimary);
    onChange({ primaryGoal: newPrimary, communicationGoals: newSecondary });
  };

  const handleSecondaryToggle = (goalId) => {
    const current = data.communicationGoals || [];
    const updated = current.includes(goalId)
      ? current.filter(g => g !== goalId)
      : [...current, goalId];
    onChange({ communicationGoals: updated });
  };

  return (
    <ScrollView contentContainerStyle={formStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeInDown.duration(400)}>
        <Text style={formStyles.headline}>What do you want to improve?</Text>
        <Text style={formStyles.subtext}>Select your primary focus and any other goals</Text>
      </Animated.View>

      <Text style={formStyles.label}>Primary goal</Text>
      <View style={goalStyles.goalGrid}>
        {PRIMARY_GOALS.map((goal, i) => {
          const selected = data.primaryGoal === goal.id;
          return (
            <Animated.View
              key={goal.id}
              entering={FadeInDown.delay(150 + i * 80).duration(350).springify()}
            >
              <TouchableOpacity
                style={[goalStyles.goalCard, selected && goalStyles.goalCardSelected]}
                onPress={() => handlePrimarySelect(goal.id)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={goal.icon}
                  size={24}
                  color={selected ? COLORS.primary : COLORS.text.secondary}
                />
                <Text style={[goalStyles.goalLabel, selected && goalStyles.goalLabelSelected]}>
                  {goal.label}
                </Text>
                {selected && (
                  <View style={goalStyles.checkmark}>
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                  </View>
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </View>

      {data.primaryGoal ? (
        <Animated.View entering={FadeInDown.duration(300)}>
          <Text style={[formStyles.label, { marginTop: SPACING.lg }]}>Any other areas? (optional)</Text>
          <View style={formStyles.chipGrid}>
            {PRIMARY_GOALS
              .filter(g => g.id !== data.primaryGoal)
              .map((goal, i) => (
                <Chip
                  key={goal.id}
                  label={goal.label}
                  selected={(data.communicationGoals || []).includes(goal.id)}
                  onPress={() => handleSecondaryToggle(goal.id)}
                  delay={i * 40}
                />
              ))}
          </View>
        </Animated.View>
      ) : null}

      <View style={formStyles.footer}>
        <TouchableOpacity style={formStyles.primaryBtn} onPress={onNext} activeOpacity={0.8}>
          <Text style={formStyles.primaryBtnText}>Continue</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onSkip}
          style={formStyles.skipBtn}
          accessibilityRole="button"
          accessibilityLabel="Skip this step"
        >
          <Text style={formStyles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const goalStyles = StyleSheet.create({
  goalGrid: { gap: SPACING.sm },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  goalCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#fef2f2',
  },
  goalLabel: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    marginLeft: SPACING.md,
    fontWeight: '500',
  },
  goalLabelSelected: { fontWeight: '600', color: COLORS.primary },
  checkmark: { marginLeft: SPACING.sm },
});

// ─── Screen 4: Challenging Situations ──────────────────────────────

const SituationsScreen = ({ data, onChange, onNext, onBack, onSkip }) => {
  const [showDetails, setShowDetails] = useState(!!data.challengeDescription);

  const hasSelection = (data.challengingSituations || []).length > 0;

  const handleToggleSituation = (situation) => {
    const current = data.challengingSituations || [];
    const updated = current.includes(situation)
      ? current.filter(s => s !== situation)
      : [...current, situation];
    onChange({ challengingSituations: updated });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={formStyles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <Text style={formStyles.headline}>What situations challenge you?</Text>
          <Text style={formStyles.subtext}>We'll prioritize coaching for these scenarios</Text>
        </Animated.View>

        <View style={formStyles.chipGrid}>
          {SITUATIONS.map((situation, i) => (
            <Chip
              key={situation}
              label={situation}
              selected={(data.challengingSituations || []).includes(situation)}
              onPress={() => handleToggleSituation(situation)}
              delay={i * 50}
            />
          ))}
        </View>

        {!showDetails ? (
          <Animated.View entering={FadeIn.duration(300)}>
            <TouchableOpacity
              onPress={() => setShowDetails(true)}
              style={situationStyles.addDetails}
            >
              <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
              <Text style={situationStyles.addDetailsText}>Add details</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(300).springify()}>
            <Text style={[formStyles.label, { marginTop: SPACING.md }]}>
              Anything specific you'd like to work on?
            </Text>
            <TextInput
              style={[formStyles.input, situationStyles.textArea]}
              placeholder="e.g., I freeze up when my manager gives negative feedback..."
              placeholderTextColor={COLORS.text.light}
              value={data.challengeDescription}
              onChangeText={(text) => onChange({ challengeDescription: text })}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </Animated.View>
        )}

        <View style={formStyles.footer}>
          <TouchableOpacity
            style={[formStyles.primaryBtn, !hasSelection && formStyles.primaryBtnDisabled]}
            onPress={onNext}
            disabled={!hasSelection}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Continue to next step"
            accessibilityState={{ disabled: !hasSelection }}
          >
            <Text style={formStyles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
          {!hasSelection && (
            <Text style={situationStyles.validationHint}>
              Select at least one situation to continue
            </Text>
          )}
          <TouchableOpacity
            onPress={onSkip}
            style={formStyles.skipBtn}
            accessibilityRole="button"
            accessibilityLabel="Skip this step"
          >
            <Text style={formStyles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const situationStyles = StyleSheet.create({
  addDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  addDetailsText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
  textArea: { height: 90, paddingTop: SPACING.sm },
  validationHint: {
    textAlign: 'center',
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.sm,
  },
});

// ─── Screen 5: Comfort & Experience ────────────────────────────────

const ComfortScreen = ({ data, onChange, onNext, onBack, onSkip }) => {
  const comfortLevel = data.comfortLevel || 0;

  return (
    <ScrollView contentContainerStyle={formStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeInDown.duration(400)}>
        <Text style={formStyles.headline}>How comfortable are you?</Text>
        <Text style={formStyles.subtext}>With difficult workplace conversations</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <Text style={formStyles.label}>Comfort level</Text>
        <View
          style={comfortStyles.pillsRow}
          accessibilityRole="radiogroup"
          accessibilityLabel="Comfort level with difficult workplace conversations, 1 through 5"
        >
          {[1, 2, 3, 4, 5].map((level) => {
            const isActive = comfortLevel === level;
            const palette = COMFORT_COLORS[level - 1];
            return (
              <TouchableOpacity
                key={level}
                style={[
                  comfortStyles.pill,
                  {
                    backgroundColor: isActive ? palette.active : palette.base,
                    borderColor: isActive ? palette.active : 'transparent',
                  },
                  isActive && SHADOWS.small,
                ]}
                onPress={() => onChange({ comfortLevel: level })}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Level ${level}: ${COMFORT_LABELS[level - 1]}`}
              >
                <Text
                  style={[
                    comfortStyles.pillNumber,
                    { color: isActive ? COLORS.white : palette.text },
                  ]}
                >
                  {level}
                </Text>
                <Text
                  style={[
                    comfortStyles.pillShort,
                    { color: isActive ? COLORS.white : palette.text },
                  ]}
                >
                  {COMFORT_SHORT[level - 1]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {comfortLevel > 0 && (
          <Animated.View entering={FadeIn.duration(250)}>
            <Text style={comfortStyles.comfortLabel}>
              {COMFORT_LABELS[comfortLevel - 1]}
            </Text>
          </Animated.View>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <Text style={[formStyles.label, { marginTop: SPACING.xl }]}>Prior experience</Text>
        <View style={comfortStyles.experienceList}>
          {PRIOR_EXPERIENCE_OPTIONS.map((option, i) => {
            const selected = data.priorExperience === option.value;
            return (
              <Animated.View key={option.value} entering={FadeInDown.delay(500 + i * 80).duration(300)}>
                <TouchableOpacity
                  style={[comfortStyles.experienceItem, selected && comfortStyles.experienceItemSelected]}
                  onPress={() => onChange({ priorExperience: selected ? '' : option.value })}
                  activeOpacity={0.7}
                >
                  <View style={[comfortStyles.expIcon, selected && comfortStyles.expIconSelected]}>
                    <Ionicons
                      name={option.icon}
                      size={20}
                      color={selected ? COLORS.white : COLORS.text.secondary}
                    />
                  </View>
                  <Text style={[comfortStyles.expLabel, selected && comfortStyles.expLabelSelected]}>
                    {option.label}
                  </Text>
                  {selected && (
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>

      <View style={formStyles.footer}>
        <TouchableOpacity
          style={formStyles.primaryBtn}
          onPress={onNext}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Continue to next step"
        >
          <Text style={formStyles.primaryBtnText}>Continue</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onSkip}
          style={formStyles.skipBtn}
          accessibilityRole="button"
          accessibilityLabel="Skip this step"
        >
          <Text style={formStyles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const comfortStyles = StyleSheet.create({
  pillsRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  pill: {
    flex: 1,
    minHeight: 56,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pillNumber: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '800',
  },
  pillShort: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  comfortLabel: {
    textAlign: 'center', fontSize: FONTS.sizes.sm, color: COLORS.text.secondary,
    marginTop: SPACING.md, fontStyle: 'italic',
  },
  experienceList: { gap: SPACING.sm },
  experienceItem: {
    flexDirection: 'row', alignItems: 'center', padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  experienceItemSelected: { borderColor: COLORS.primary, backgroundColor: '#fef2f2' },
  expIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center',
    marginRight: SPACING.md,
  },
  expIconSelected: { backgroundColor: COLORS.primary },
  expLabel: { flex: 1, fontSize: FONTS.sizes.md, color: COLORS.text.primary, fontWeight: '500' },
  expLabelSelected: { fontWeight: '600', color: COLORS.primary },
});

// ─── Screen 6: Narrative Self-Assessment ──────────────────────────

const NarrativeScreen = ({ data, onChange, onNext, onBack, onSkip }) => {
  const competencies = data.narrativeCompetencies || {};

  const handleRate = (key, level) => {
    onChange({
      narrativeCompetencies: {
        ...competencies,
        [key]: competencies[key] === level ? 0 : level,
      },
    });
  };

  const ratedCount = NARRATIVE_COMPETENCIES.filter(
    (c) => (competencies[c.key] || 0) > 0
  ).length;

  return (
    <ScrollView contentContainerStyle={formStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeInDown.duration(400)}>
        <Text style={formStyles.headline}>Evaluate your core competencies</Text>
        <Text style={formStyles.subtext}>
          Rate how strongly you agree with each statement. This shapes your coaching focus.
        </Text>
      </Animated.View>

      <View style={narrativeStyles.list}>
        {NARRATIVE_COMPETENCIES.map((c, i) => {
          const value = competencies[c.key] || 0;
          return (
            <Animated.View
              key={c.key}
              entering={FadeInDown.delay(150 + i * 100).duration(400).springify()}
              style={narrativeStyles.item}
            >
              <View style={narrativeStyles.itemHeader}>
                <View style={narrativeStyles.itemIcon}>
                  <Ionicons name={c.icon} size={18} color={COLORS.primary} />
                </View>
                <View style={narrativeStyles.itemTitleWrap}>
                  <Text style={narrativeStyles.itemTitle}>{c.title}</Text>
                  <Text style={narrativeStyles.itemPrompt}>{c.prompt}</Text>
                </View>
              </View>
              <View
                style={narrativeStyles.scaleRow}
                accessibilityRole="radiogroup"
                accessibilityLabel={`${c.title} agreement, 1 through 5`}
              >
                {[1, 2, 3, 4, 5].map((level) => {
                  const isActive = value === level;
                  return (
                    <TouchableOpacity
                      key={level}
                      style={[
                        narrativeStyles.scalePill,
                        isActive && narrativeStyles.scalePillActive,
                      ]}
                      onPress={() => handleRate(c.key, level)}
                      activeOpacity={0.7}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={`${level}, ${NARRATIVE_RATING_LABELS[level - 1]}`}
                    >
                      <Text
                        style={[
                          narrativeStyles.scalePillText,
                          isActive && narrativeStyles.scalePillTextActive,
                        ]}
                      >
                        {level}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {value > 0 ? (
                <Text style={narrativeStyles.scaleLabel}>
                  {NARRATIVE_RATING_LABELS[value - 1]}
                </Text>
              ) : null}
            </Animated.View>
          );
        })}
      </View>

      <View style={formStyles.footer}>
        <TouchableOpacity
          style={formStyles.primaryBtn}
          onPress={onNext}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Complete setup"
        >
          <Text style={formStyles.primaryBtnText}>Complete Setup</Text>
        </TouchableOpacity>
        {ratedCount > 0 && ratedCount < NARRATIVE_COMPETENCIES.length ? (
          <Text style={narrativeStyles.progressHint}>
            {ratedCount} of {NARRATIVE_COMPETENCIES.length} rated — you can skip the rest
          </Text>
        ) : null}
        <TouchableOpacity
          onPress={onSkip}
          style={formStyles.skipBtn}
          accessibilityRole="button"
          accessibilityLabel="Skip this step"
        >
          <Text style={formStyles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const narrativeStyles = StyleSheet.create({
  list: { gap: SPACING.md },
  item: {
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
    marginTop: 2,
  },
  itemTitleWrap: { flex: 1 },
  itemTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  itemPrompt: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 18,
  },
  scaleRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  scalePill: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.light,
    backgroundColor: COLORS.white,
    alignItems: 'center',
  },
  scalePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  scalePillText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  scalePillTextActive: { color: COLORS.white },
  scaleLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  progressHint: {
    textAlign: 'center',
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.sm,
  },
});

// ─── Screen 7: Completion ──────────────────────────────────────────

const CompletionScreen = ({ data, onFinish }) => {
  const [personalitySummary, setPersonalitySummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [displayedSummary, setDisplayedSummary] = useState('');
  const [profile, setProfile] = useState(null);
  const typewriterRef = React.useRef(null);

  const userName = data.userName || 'there';

  useEffect(() => {
    fetchSummary();
    return () => {
      if (typewriterRef.current) {
        clearInterval(typewriterRef.current);
        typewriterRef.current = null;
      }
    };
  }, []);

  const fetchSummary = async () => {
    try {
      const [summaryRes, profileRes] = await Promise.all([
        userAPI.getPersonalitySummary().catch(() => null),
        userAPI.getPersonalityProfile().catch(() => null),
      ]);
      const summary = summaryRes?.data?.summary || summaryRes?.data?.personalitySummary || '';
      setPersonalitySummary(summary);
      if (profileRes?.profile) {
        setProfile(profileRes.profile);
      }
      if (summary) {
        typewriterEffect(summary);
      }
    } catch (e) {
      // non-fatal; card has its own empty state
    } finally {
      setSummaryLoading(false);
    }
  };

  const typewriterEffect = (text) => {
    let index = 0;
    if (typewriterRef.current) clearInterval(typewriterRef.current);
    typewriterRef.current = setInterval(() => {
      index++;
      setDisplayedSummary(text.slice(0, index));
      if (index >= text.length) {
        clearInterval(typewriterRef.current);
        typewriterRef.current = null;
      }
    }, 20);
  };

  const comfortLabel = data.comfortLevel > 0
    ? COMFORT_LABELS[data.comfortLevel - 1]?.split(' — ')[0]
    : null;

  const primaryGoalLabel = PRIMARY_GOALS.find(g => g.id === data.primaryGoal)?.label;

  const topCompetency = (() => {
    const ratings = data.narrativeCompetencies || {};
    let best = null;
    for (const c of NARRATIVE_COMPETENCIES) {
      const v = ratings[c.key] || 0;
      if (v > 0 && (!best || v > best.value)) {
        best = { title: c.title, value: v };
      }
    }
    return best;
  })();

  const getSuggestedScenario = () => {
    const situations = data.challengingSituations || [];
    if (situations.includes('Asking for a raise')) return { title: 'Asking for a Raise', desc: 'Practice negotiating your compensation with your manager' };
    if (situations.includes('Giving feedback')) return { title: 'Giving Constructive Feedback', desc: 'Practice delivering tough feedback to a team member' };
    if (situations.includes('Difficult conversations')) return { title: 'Difficult Conversation', desc: 'Navigate a challenging discussion with a colleague' };
    if (situations.includes('Job interviews')) return { title: 'Job Interview Prep', desc: 'Practice responding to tough interview questions' };
    return { title: 'Asking for a Raise', desc: 'Practice negotiating your compensation with your manager' };
  };

  const suggested = getSuggestedScenario();

  return (
    <ScrollView contentContainerStyle={formStyles.scrollContent} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeIn.delay(100).duration(500)} style={completionStyles.checkmarkContainer}>
        <View style={completionStyles.checkmarkCircle}>
          <Ionicons name="checkmark" size={48} color={COLORS.white} />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <Text style={completionStyles.headline}>You're all set, {userName}!</Text>
        <Text style={completionStyles.subtext}>We've personalized your experience</Text>
      </Animated.View>

      {(data.profession || data.industry || primaryGoalLabel || comfortLabel || topCompetency) && (
        <Animated.View entering={FadeInDown.delay(600).duration(400)} style={completionStyles.summaryCard}>
          {data.profession && data.industry ? (
            <View style={completionStyles.summaryRow}>
              <Ionicons name="briefcase-outline" size={16} color={COLORS.text.secondary} />
              <Text style={completionStyles.summaryText}>{data.profession} in {data.industry}</Text>
            </View>
          ) : null}
          {primaryGoalLabel ? (
            <View style={completionStyles.summaryRow}>
              <Ionicons name="flag-outline" size={16} color={COLORS.text.secondary} />
              <Text style={completionStyles.summaryText}>Focus: {primaryGoalLabel}</Text>
            </View>
          ) : null}
          {comfortLabel ? (
            <View style={completionStyles.summaryRow}>
              <Ionicons name="speedometer-outline" size={16} color={COLORS.text.secondary} />
              <Text style={completionStyles.summaryText}>Comfort: {comfortLabel}</Text>
            </View>
          ) : null}
          {topCompetency ? (
            <View style={completionStyles.summaryRow}>
              <Ionicons name="sparkles-outline" size={16} color={COLORS.text.secondary} />
              <Text style={completionStyles.summaryText}>Strongest: {topCompetency.title}</Text>
            </View>
          ) : null}
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.delay(800).duration(400)}>
        <PersonalityProfileCard
          profile={profile}
          loading={summaryLoading}
          variant="preview"
          previewCopy="Your profile will sharpen as you practice."
          hideHeaderRefresh
        />
      </Animated.View>

      {!summaryLoading && personalitySummary ? (
        <Animated.View entering={FadeInDown.delay(900).duration(400)} style={completionStyles.aiCard}>
          <View style={completionStyles.aiHeader}>
            <Ionicons name="sparkles" size={16} color={COLORS.primary} />
            <Text style={completionStyles.aiLabel}>Your Coaching Profile</Text>
          </View>
          <Text style={completionStyles.aiText}>{displayedSummary || personalitySummary}</Text>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(1000).duration(400)} style={completionStyles.scenarioCard}>
        <Text style={completionStyles.scenarioHint}>Based on your goals, try this first:</Text>
        <View style={completionStyles.scenarioInner}>
          <Ionicons name="chatbubble-ellipses-outline" size={24} color={COLORS.primary} />
          <View style={completionStyles.scenarioContent}>
            <Text style={completionStyles.scenarioTitle}>{suggested.title}</Text>
            <Text style={completionStyles.scenarioDesc}>{suggested.desc}</Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(1200).duration(400).springify()} style={completionStyles.finishActions}>
        <TouchableOpacity style={completionStyles.finishBtn} onPress={onFinish} activeOpacity={0.8}>
          <Text style={completionStyles.finishBtnText}>Start Practicing</Text>
          <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
};

const completionStyles = StyleSheet.create({
  checkmarkContainer: { alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.lg },
  checkmarkCircle: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.success,
    alignItems: 'center', justifyContent: 'center', ...SHADOWS.medium,
  },
  headline: {
    fontSize: 28, fontWeight: '800', color: COLORS.text.primary,
    textAlign: 'center', marginBottom: SPACING.xs,
  },
  subtext: {
    fontSize: FONTS.sizes.md, color: COLORS.text.secondary,
    textAlign: 'center', marginBottom: SPACING.lg,
  },
  summaryCard: {
    backgroundColor: '#f9f9f9', borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md, gap: SPACING.sm, marginBottom: SPACING.md,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  summaryText: { fontSize: FONTS.sizes.sm, color: COLORS.text.primary, fontWeight: '500' },
  aiCard: {
    backgroundColor: '#fef2f2', borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: '#fde2e2',
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginBottom: SPACING.sm },
  aiLabel: { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.primary },
  aiText: { fontSize: FONTS.sizes.sm, color: COLORS.text.primary, lineHeight: 20 },
  loadingDots: { flexDirection: 'row', gap: 6, marginTop: SPACING.sm },
  loadingDot: {
    width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, opacity: 0.4,
  },
  scenarioCard: { marginBottom: SPACING.lg },
  scenarioHint: { fontSize: FONTS.sizes.sm, color: COLORS.text.light, marginBottom: SPACING.sm },
  scenarioInner: {
    flexDirection: 'row', alignItems: 'center', padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.primary,
    backgroundColor: COLORS.white, ...SHADOWS.small,
  },
  scenarioContent: { flex: 1, marginLeft: SPACING.md },
  scenarioTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.text.primary },
  scenarioDesc: { fontSize: FONTS.sizes.sm, color: COLORS.text.secondary, marginTop: 2 },
  finishActions: { marginTop: 'auto', paddingTop: SPACING.md },
  finishBtn: {
    backgroundColor: COLORS.primary, paddingVertical: SPACING.md + 2,
    borderRadius: BORDER_RADIUS.md, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    ...SHADOWS.medium,
  },
  finishBtnText: { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
});

// ─── Shared Form Styles ────────────────────────────────────────────

const formStyles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1, paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md, paddingBottom: SPACING.xl,
  },
  headline: {
    fontSize: 26, fontWeight: '800', color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  subtext: {
    fontSize: FONTS.sizes.md, color: COLORS.text.secondary,
    marginBottom: SPACING.lg, lineHeight: 22,
  },
  label: {
    fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.text.primary,
    marginBottom: SPACING.sm, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1.5, borderColor: COLORS.light, borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 4,
    fontSize: FONTS.sizes.md, color: COLORS.text.primary,
    backgroundColor: COLORS.white, marginBottom: SPACING.lg,
  },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: SPACING.md },
  footer: { marginTop: 'auto', paddingTop: SPACING.xl },
  primaryBtn: {
    backgroundColor: COLORS.primary, paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md, alignItems: 'center', ...SHADOWS.small,
  },
  primaryBtnDisabled: {
    backgroundColor: COLORS.light,
    opacity: 0.6,
  },
  primaryBtnText: { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
  skipBtn: { alignItems: 'center', marginTop: SPACING.md, paddingVertical: SPACING.sm },
  skipText: { color: COLORS.text.light, fontSize: FONTS.sizes.sm },
});

// ─── Main Onboarding Component ─────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isAuthenticated, markOnboardingComplete } = useAuth();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [direction, setDirection] = useState('forward');

  const [formData, setFormData] = useState({
    profession: '',
    industry: '',
    role: '',
    yearsExperience: '',
    primaryGoal: '',
    communicationGoals: [],
    challengingSituations: [],
    challengeDescription: '',
    comfortLevel: 0,
    priorExperience: '',
    narrativeCompetencies: {
      choiceAgency: 0,
      socialContext: 0,
      selfEventConnections: 0,
      nonLinearPathways: 0,
      narrativeDevelopment: 0,
    },
    userName: user?.name || '',
  });

  // Resume at the user's last step if they left mid-onboarding
  useEffect(() => {
    loadOnboardingState();
  }, []);

  const loadOnboardingState = async () => {
    try {
      const res = await userAPI.getOnboarding();
      const data = res?.data;
      if (data) {
        setFormData(prev => ({
          ...prev,
          profession: data.profession || '',
          industry: data.industry || '',
          role: data.role || '',
          yearsExperience: data.yearsExperience != null ? String(data.yearsExperience) : '',
          primaryGoal: data.primaryGoal || '',
          communicationGoals: data.communicationGoals || [],
          challengingSituations: data.challengingSituations || [],
          challengeDescription: data.challengeDescription || '',
          comfortLevel: data.comfortLevel || 0,
          priorExperience: data.priorExperience || '',
          narrativeCompetencies: {
            choiceAgency: data.narrativeCompetencies?.choiceAgency || 0,
            socialContext: data.narrativeCompetencies?.socialContext || 0,
            selfEventConnections: data.narrativeCompetencies?.selfEventConnections || 0,
            nonLinearPathways: data.narrativeCompetencies?.nonLinearPathways || 0,
            narrativeDevelopment: data.narrativeCompetencies?.narrativeDevelopment || 0,
          },
          userName: user?.name || '',
        }));
        if (data.currentStep > 1) {
          setCurrentStep(data.currentStep);
        }
      }
    } catch {
      // Start fresh if onboarding state can't be loaded
    }
  };

  const updateFormData = useCallback((updates) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  const saveStepToBackend = async (step) => {
    try {
      const payload = { currentStep: step };

      // Include relevant data based on which step just completed
      if (step >= 2) {
        payload.profession = formData.profession;
        payload.industry = formData.industry;
        payload.role = formData.role;
        payload.yearsExperience = formData.yearsExperience;
      }
      if (step >= 3) {
        payload.primaryGoal = formData.primaryGoal;
        payload.communicationGoals = formData.communicationGoals;
      }
      if (step >= 4) {
        payload.challengingSituations = formData.challengingSituations;
        payload.challengeDescription = formData.challengeDescription;
      }
      if (step >= 5) {
        payload.comfortLevel = formData.comfortLevel;
        payload.priorExperience = formData.priorExperience;
      }
      if (step >= 6) {
        payload.narrativeCompetencies = formData.narrativeCompetencies;
      }

      await userAPI.updateOnboarding(payload);
    } catch {
      // Non-fatal; step will be retried on next save
    }
  };

  const goToStep = async (step) => {
    setDirection(step > currentStep ? 'forward' : 'backward');
    await saveStepToBackend(step);
    setCurrentStep(step);
  };

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS) {
      goToStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  };

  const handleSkip = async () => {
    try {
      await userAPI.skipOnboarding();
      markOnboardingComplete();
      router.replace('/home');
    } catch {
      markOnboardingComplete();
      router.replace('/home');
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      // Save all data one final time
      await saveStepToBackend(TOTAL_STEPS);
      // Mark complete
      await userAPI.completeOnboarding();
      markOnboardingComplete();
    } catch {
      markOnboardingComplete();
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    await handleComplete();
    router.replace('/home');
  };

  // When step 6 (narrative) completes (moving to 7), mark complete
  const handleNarrativeNext = async () => {
    await handleComplete();
    setDirection('forward');
    setCurrentStep(TOTAL_STEPS);
  };

  const renderStep = () => {
    const key = `step-${currentStep}`;
    const entering = direction === 'forward'
      ? SlideInRight.duration(350).easing(Easing.out(Easing.cubic))
      : SlideInLeft.duration(350).easing(Easing.out(Easing.cubic));
    const exiting = direction === 'forward'
      ? SlideOutLeft.duration(250).easing(Easing.in(Easing.cubic))
      : FadeOut.duration(200);

    let content;
    switch (currentStep) {
      case 1:
        content = <WelcomeScreen onNext={handleNext} onSkip={handleSkip} />;
        break;
      case 2:
        content = (
          <ProfessionalScreen
            data={formData} onChange={updateFormData}
            onNext={handleNext} onBack={handleBack} onSkip={handleSkip}
          />
        );
        break;
      case 3:
        content = (
          <GoalsScreen
            data={formData} onChange={updateFormData}
            onNext={handleNext} onBack={handleBack} onSkip={handleSkip}
          />
        );
        break;
      case 4:
        content = (
          <SituationsScreen
            data={formData} onChange={updateFormData}
            onNext={handleNext} onBack={handleBack} onSkip={handleSkip}
          />
        );
        break;
      case 5:
        content = (
          <ComfortScreen
            data={formData} onChange={updateFormData}
            onNext={handleNext} onBack={handleBack} onSkip={handleSkip}
          />
        );
        break;
      case 6:
        content = (
          <NarrativeScreen
            data={formData} onChange={updateFormData}
            onNext={handleNarrativeNext} onBack={handleBack} onSkip={handleSkip}
          />
        );
        break;
      case 7:
        content = <CompletionScreen data={formData} onFinish={handleFinish} />;
        break;
      default:
        content = null;
    }

    return (
      <Animated.View key={key} entering={entering} exiting={exiting} style={{ flex: 1 }}>
        {content}
      </Animated.View>
    );
  };

  return (
    <View style={mainStyles.container}>
      <ProgressBar currentStep={currentStep} totalSteps={TOTAL_STEPS} />

      {currentStep > 1 && currentStep < TOTAL_STEPS && (
        <TouchableOpacity style={mainStyles.backBtn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text.primary} />
        </TouchableOpacity>
      )}

      <View style={mainStyles.content}>
        {renderStep()}
      </View>
    </View>
  );
}

const mainStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
  },
  backBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 34,
    left: SPACING.md,
    zIndex: 10,
    padding: SPACING.sm,
  },
  content: { flex: 1 },
});
