import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../config';

const DIMENSION_ORDER = ['assertiveness', 'empathy', 'directness', 'conflictStyle'];

const DIMENSION_LABELS = {
  assertiveness: 'Assertiveness',
  empathy: 'Empathy',
  directness: 'Directness',
  conflictStyle: 'Conflict Style',
};

const formatDimensions = (dimensions) => {
  if (!dimensions) return [];
  return DIMENSION_ORDER
    .filter((k) => dimensions[k])
    .map((k) => ({ key: k, label: DIMENSION_LABELS[k], ...dimensions[k] }));
};

const scoreToColor = (score) => {
  if (score >= 8) return COLORS.success;
  if (score >= 5) return COLORS.primary;
  if (score >= 3) return '#e09a2a';
  return COLORS.text.secondary;
};

// ─── Dimension bar ────────────────────────────────────────────────
const DimensionBar = ({ dim, index }) => {
  const hasScore = typeof dim.score === 'number';
  const pct = hasScore ? Math.max(0, Math.min(10, dim.score)) * 10 : 0;
  const color = hasScore ? scoreToColor(dim.score) : COLORS.primary;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60).duration(300)}
      style={styles.dimensionRow}
      accessibilityRole="text"
      accessibilityLabel={
        hasScore
          ? `${dim.label}: ${dim.score} of 10, ${dim.label_}. ${dim.description || ''}`
          : `${dim.label}: ${dim.value || 'unknown'}. ${dim.description || ''}`
      }
    >
      <View style={styles.dimensionHeader}>
        <Text style={styles.dimensionName}>{dim.label}</Text>
        <Text style={[styles.dimensionScore, { color }]}>
          {hasScore ? `${dim.score}/10` : dim.value || '—'}
        </Text>
      </View>
      {hasScore && (
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
        </View>
      )}
      {dim.description ? (
        <Text style={styles.dimensionDesc}>{dim.description}</Text>
      ) : null}
    </Animated.View>
  );
};

// ─── Pill list ────────────────────────────────────────────────────
const PillList = ({ title, items, tint }) => {
  if (!items || items.length === 0) return null;
  return (
    <View style={styles.pillSection}>
      <Text style={styles.pillSectionTitle}>{title}</Text>
      <View style={styles.pillWrap}>
        {items.map((item, i) => (
          <View
            key={`${item}-${i}`}
            style={[styles.pill, { backgroundColor: tint.bg, borderColor: tint.border }]}
          >
            <Text style={[styles.pillText, { color: tint.fg }]}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// ─── Skeleton ─────────────────────────────────────────────────────
const SkeletonBar = ({ delay = 0 }) => (
  <Animated.View entering={FadeIn.delay(delay).duration(250)} style={styles.skeletonRow}>
    <View style={styles.skeletonLabel} />
    <View style={styles.skeletonTrack} />
  </Animated.View>
);

const LoadingState = () => (
  <View style={styles.inner}>
    <SkeletonBar delay={0} />
    <SkeletonBar delay={60} />
    <SkeletonBar delay={120} />
    <SkeletonBar delay={180} />
  </View>
);

// ─── Empty / error states ────────────────────────────────────────
const EmptyState = ({ onRetry }) => (
  <View style={styles.stateBox}>
    <Ionicons name="sparkles-outline" size={28} color={COLORS.primary} />
    <Text style={styles.stateTitle}>Your profile will appear here</Text>
    <Text style={styles.stateText}>
      Complete a few practice conversations to unlock your communication profile.
    </Text>
    {onRetry ? (
      <TouchableOpacity
        onPress={onRetry}
        style={styles.stateBtn}
        accessibilityRole="button"
        accessibilityLabel="Refresh personality profile"
      >
        <Ionicons name="refresh" size={16} color={COLORS.primary} />
        <Text style={styles.stateBtnText}>Refresh</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const ErrorState = ({ onRetry }) => (
  <View style={styles.stateBox}>
    <Ionicons name="alert-circle-outline" size={28} color={COLORS.error} />
    <Text style={styles.stateTitle}>Couldn't load your profile</Text>
    <Text style={styles.stateText}>
      Something went wrong. Try again in a moment.
    </Text>
    {onRetry ? (
      <TouchableOpacity
        onPress={onRetry}
        style={styles.stateBtn}
        accessibilityRole="button"
        accessibilityLabel="Retry loading personality profile"
      >
        <Ionicons name="refresh" size={16} color={COLORS.primary} />
        <Text style={styles.stateBtnText}>Retry</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

// ─── Main component ──────────────────────────────────────────────
const PersonalityProfileCard = ({
  profile,
  loading = false,
  refreshing = false,
  error = null,
  onRefresh,
  variant = 'full', // 'full' | 'preview' | 'compact'
  onSeeFullProfile,
  previewCopy,
  hideHeaderRefresh = false,
}) => {
  const showHeaderRefresh = !hideHeaderRefresh && !!onRefresh && variant !== 'compact';

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <Ionicons name="sparkles" size={18} color={COLORS.primary} />
        <Text style={styles.headerTitle}>
          {variant === 'compact' ? 'Your Profile' : 'Communication Profile'}
        </Text>
      </View>
      {showHeaderRefresh ? (
        <TouchableOpacity
          onPress={onRefresh}
          disabled={refreshing}
          accessibilityRole="button"
          accessibilityLabel="Refresh personality profile"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="refresh" size={20} color={COLORS.primary} />
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );

  // Loading
  if (loading) {
    return (
      <View style={[styles.card, variant === 'preview' && styles.cardPreview]}>
        {renderHeader()}
        <LoadingState />
      </View>
    );
  }

  // Error
  if (error) {
    return (
      <View style={[styles.card, variant === 'preview' && styles.cardPreview]}>
        {renderHeader()}
        <ErrorState onRetry={onRefresh} />
      </View>
    );
  }

  // Empty
  if (!profile) {
    return (
      <View style={[styles.card, variant === 'preview' && styles.cardPreview]}>
        {renderHeader()}
        <EmptyState onRetry={onRefresh} />
      </View>
    );
  }

  const dims = formatDimensions(profile.dimensions);

  // Compact: top 2 dims + top growth area + link
  if (variant === 'compact') {
    const topDims = dims
      .filter((d) => typeof d.score === 'number')
      .slice()
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, 2);
    const topGrowth = profile.growthAreas?.[0];

    return (
      <TouchableOpacity
        style={[styles.card, styles.cardCompact]}
        onPress={onSeeFullProfile}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="See full communication profile"
      >
        {renderHeader()}
        <View style={styles.inner}>
          {topDims.map((d, i) => (
            <DimensionBar key={d.key} dim={d} index={i} />
          ))}
          {topGrowth ? (
            <View style={styles.compactGrowth}>
              <Ionicons name="trending-up-outline" size={14} color={COLORS.text.secondary} />
              <Text style={styles.compactGrowthText} numberOfLines={1}>
                Growth: {topGrowth}
              </Text>
            </View>
          ) : null}
          <View style={styles.compactLinkRow}>
            <Text style={styles.compactLink}>See full profile</Text>
            <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  // Preview: show dims but no refresh button, with optional preview copy
  const isPreview = variant === 'preview';

  return (
    <View style={[styles.card, isPreview && styles.cardPreview]}>
      {renderHeader()}
      <View style={styles.inner}>
        {isPreview && previewCopy ? (
          <Text style={styles.previewCopy}>{previewCopy}</Text>
        ) : null}

        {dims.map((d, i) => (
          <DimensionBar key={d.key} dim={d} index={i} />
        ))}

        <PillList
          title="Strengths"
          items={profile.strengths}
          tint={{ bg: '#e8f5ea', border: '#bde3c2', fg: '#2a7a38' }}
        />
        <PillList
          title="Growth areas"
          items={profile.growthAreas}
          tint={{ bg: '#fff3e0', border: '#ffd9a8', fg: '#a0540b' }}
        />

        {typeof profile.confidence === 'number' ? (
          <Text style={styles.footer}>
            Confidence {Math.round(profile.confidence * 100)}%
            {profile.evidenceCount != null
              ? ` — based on ${profile.evidenceCount} messages`
              : ''}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardPreview: {
    backgroundColor: '#fef2f2',
    borderColor: '#fde2e2',
  },
  cardCompact: {
    padding: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  inner: {
    gap: SPACING.md,
  },
  previewCopy: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },

  // Dimension row
  dimensionRow: {
    gap: SPACING.xs,
  },
  dimensionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dimensionName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  dimensionScore: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
  },
  barTrack: {
    height: 8,
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  dimensionDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 16,
  },

  // Pills
  pillSection: {
    gap: SPACING.xs,
  },
  pillSectionTitle: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '700',
    color: COLORS.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  pill: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
  },
  pillText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },

  // Footer
  footer: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },

  // States
  stateBox: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.xs,
  },
  stateTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginTop: SPACING.xs,
  },
  stateText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: SPACING.sm,
  },
  stateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginTop: SPACING.sm,
  },
  stateBtnText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },

  // Skeleton
  skeletonRow: {
    gap: SPACING.xs,
  },
  skeletonLabel: {
    height: 12,
    width: '40%',
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.sm,
    opacity: 0.6,
  },
  skeletonTrack: {
    height: 8,
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.full,
    opacity: 0.4,
  },

  // Compact
  compactGrowth: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  compactGrowthText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  compactLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  compactLink: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default PersonalityProfileCard;
