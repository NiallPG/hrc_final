import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../config';
import { metricsAPI } from '../services/api';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_PADDING = SPACING.lg * 2 + SPACING.md * 2; // container + card padding

// ─── Mini Bar Chart ─────────────────────────────────────────────────────────────
function BarChart({ data, dataKey, color = COLORS.primary, height = 120 }) {
  if (!data || data.length === 0) return null;

  const maxValue = Math.max(...data.map((d) => d[dataKey]), 1);
  const barWidth = Math.max(
    12,
    Math.min(32, (SCREEN_WIDTH - CHART_PADDING - data.length * 4) / data.length)
  );

  return (
    <View style={barStyles.container}>
      <View style={[barStyles.chartArea, { height }]}>
        {data.map((item, index) => {
          const barHeight = (item[dataKey] / maxValue) * (height - 20);
          return (
            <View key={index} style={barStyles.barColumn}>
              <Text style={barStyles.barValue}>
                {item[dataKey] > 0 ? item[dataKey] : ''}
              </Text>
              <View
                style={[
                  barStyles.bar,
                  {
                    height: Math.max(barHeight, 2),
                    width: barWidth,
                    backgroundColor: item[dataKey] > 0 ? color : COLORS.light,
                    borderRadius: barWidth / 4,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={barStyles.labelsRow}>
        {data.map((item, index) => (
          <View key={index} style={[barStyles.labelColumn, { width: barWidth + 4 }]}>
            <Text style={barStyles.label} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const barStyles = StyleSheet.create({
  container: {
    marginTop: SPACING.sm,
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.xs,
  },
  barColumn: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: {
    minWidth: 12,
  },
  barValue: {
    fontSize: 9,
    color: COLORS.text.secondary,
    marginBottom: 2,
    fontWeight: '600',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.xs,
    marginTop: SPACING.xs,
  },
  labelColumn: {
    alignItems: 'center',
  },
  label: {
    fontSize: 8,
    color: COLORS.text.light,
    textAlign: 'center',
  },
});

// ─── Rating Distribution Horizontal Bars ────────────────────────────────────────
function RatingBars({ distribution }) {
  if (!distribution || distribution.length === 0) return null;

  const maxCount = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <View style={ratingStyles.container}>
      {distribution
        .slice()
        .reverse()
        .map((item) => (
          <View key={item.rating} style={ratingStyles.row}>
            <View style={ratingStyles.labelContainer}>
              <Ionicons name="star" size={12} color="#FACC15" />
              <Text style={ratingStyles.ratingLabel}>{item.rating}</Text>
            </View>
            <View style={ratingStyles.barBackground}>
              <View
                style={[
                  ratingStyles.barFill,
                  {
                    width: `${(item.count / maxCount) * 100}%`,
                    backgroundColor: getRatingColor(item.rating),
                  },
                ]}
              />
            </View>
            <Text style={ratingStyles.countLabel}>{item.count}</Text>
          </View>
        ))}
    </View>
  );
}

function getRatingColor(rating) {
  const colors = {
    1: '#EF4444',
    2: '#F97316',
    3: '#FACC15',
    4: '#84CC16',
    5: '#22C55E',
  };
  return colors[rating] || COLORS.primary;
}

const ratingStyles = StyleSheet.create({
  container: {
    marginTop: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs + 2,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 36,
    gap: 2,
  },
  ratingLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  barBackground: {
    flex: 1,
    height: 14,
    backgroundColor: '#F3F4F6',
    borderRadius: 7,
    overflow: 'hidden',
    marginHorizontal: SPACING.sm,
  },
  barFill: {
    height: '100%',
    borderRadius: 7,
    minWidth: 4,
  },
  countLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: '600',
    width: 24,
    textAlign: 'right',
  },
});

// ─── Status Donut (simple visual) ───────────────────────────────────────────────
function StatusBreakdown({ statusData }) {
  if (!statusData) return null;

  const total =
    statusData.draft +
    statusData.active +
    statusData.inactive +
    statusData.completed +
    statusData.archived;

  if (total === 0) return null;

  const items = [
    { label: 'Completed', value: statusData.completed, color: '#22C55E' },
    { label: 'Active', value: statusData.active, color: COLORS.primary },
    { label: 'Draft', value: statusData.draft, color: '#94A3B8' },
    { label: 'Inactive', value: statusData.inactive, color: '#F59E0B' },
    { label: 'Archived', value: statusData.archived, color: '#6B7280' },
  ].filter((item) => item.value > 0);

  return (
    <View style={statusStyles.container}>
      {/* Stacked bar */}
      <View style={statusStyles.stackedBar}>
        {items.map((item, index) => (
          <View
            key={item.label}
            style={[
              statusStyles.segment,
              {
                flex: item.value,
                backgroundColor: item.color,
                borderTopLeftRadius: index === 0 ? 8 : 0,
                borderBottomLeftRadius: index === 0 ? 8 : 0,
                borderTopRightRadius: index === items.length - 1 ? 8 : 0,
                borderBottomRightRadius: index === items.length - 1 ? 8 : 0,
              },
            ]}
          />
        ))}
      </View>
      {/* Legend */}
      <View style={statusStyles.legend}>
        {items.map((item) => (
          <View key={item.label} style={statusStyles.legendItem}>
            <View
              style={[statusStyles.legendDot, { backgroundColor: item.color }]}
            />
            <Text style={statusStyles.legendText}>
              {item.label} ({item.value})
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const statusStyles = StyleSheet.create({
  container: {
    marginTop: SPACING.sm,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  segment: {
    minWidth: 4,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
});

// ─── Messages Per Conversation Trend Line (simple dots + line) ──────────────────
function MessagesTrend({ data, height = 100 }) {
  if (!data || data.length === 0) return null;

  const displayData = data.slice(-15); // Show last 15 conversations
  const maxMessages = Math.max(...displayData.map((d) => d.messageCount), 1);
  const POINT_RADIUS = 4;
  // Account for point radius on both sides to prevent overflow
  const chartWidth = SCREEN_WIDTH - CHART_PADDING - 40 - SPACING.sm - (POINT_RADIUS * 2);
  const pointSpacing = displayData.length > 1 ? chartWidth / (displayData.length - 1) : 0;

  return (
    <View style={trendStyles.container}>
      <View style={[trendStyles.chartArea, { height }]}>
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <View
            key={ratio}
            style={[
              trendStyles.gridLine,
              { bottom: ratio * (height - 20) + 10 },
            ]}
          />
        ))}
        {/* Data points */}
        {displayData.map((item, index) => {
          // Add POINT_RADIUS offset so points don't extend beyond container edges
          const x = displayData.length === 1 ? (chartWidth / 2) + POINT_RADIUS : (index * pointSpacing) + POINT_RADIUS;
          const y = (item.messageCount / maxMessages) * (height - 30) + 10;
          return (
            <View
              key={index}
              style={[
                trendStyles.point,
                {
                  left: x - POINT_RADIUS,
                  bottom: y - POINT_RADIUS,
                  backgroundColor:
                    item.status === 'completed' ? '#22C55E' : COLORS.primary,
                },
              ]}
            />
          );
        })}
      </View>
      {/* X-axis labels */}
      <View style={trendStyles.xLabels}>
        <Text style={trendStyles.xLabel}>Oldest</Text>
        <Text style={trendStyles.xLabelCenter}>
          {displayData.length} conversations
        </Text>
        <Text style={trendStyles.xLabel}>Latest</Text>
      </View>
      {/* Y-axis legend */}
      <View style={trendStyles.yLegend}>
        <Text style={trendStyles.yLabel}>{maxMessages} msgs</Text>
        <Text style={trendStyles.yLabel}>0</Text>
      </View>
    </View>
  );
}

const trendStyles = StyleSheet.create({
  container: {
    marginTop: SPACING.sm,
    position: 'relative',
  },
  chartArea: {
    position: 'relative',
    marginLeft: 40,
    marginRight: SPACING.sm,
    overflow: 'hidden',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  point: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  xLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginLeft: 40,
    marginRight: SPACING.sm,
    marginTop: SPACING.xs,
  },
  xLabel: {
    fontSize: 9,
    color: COLORS.text.light,
  },
  xLabelCenter: {
    fontSize: 9,
    color: COLORS.text.secondary,
  },
  yLegend: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 20,
    justifyContent: 'space-between',
    width: 36,
  },
  yLabel: {
    fontSize: 9,
    color: COLORS.text.light,
    textAlign: 'right',
  },
});

// ─── Rating Trend (mini line chart with dots) ───────────────────────────────────
function RatingTrend({ data, height = 90 }) {
  if (!data || data.length === 0) return null;

  const POINT_RADIUS = 5;
  // Account for point radius on both sides to prevent overflow
  const chartWidth = SCREEN_WIDTH - CHART_PADDING - 24 - SPACING.sm - (POINT_RADIUS * 2);
  const pointSpacing = data.length > 1 ? chartWidth / (data.length - 1) : 0;

  return (
    <View style={ratingTrendStyles.container}>
      <View style={[ratingTrendStyles.chartArea, { height }]}>
        {/* Rating grid lines (1-5) */}
        {[1, 2, 3, 4, 5].map((rating) => (
          <View
            key={rating}
            style={[
              ratingTrendStyles.gridLine,
              { bottom: ((rating - 1) / 4) * (height - 20) + 5 },
            ]}
          >
            <Text style={ratingTrendStyles.gridLabel}>{rating}</Text>
          </View>
        ))}
        {/* Data points */}
        {data.map((item, index) => {
          // Add POINT_RADIUS offset so points don't extend beyond container edges
          const x = data.length === 1 ? (chartWidth / 2) + POINT_RADIUS : (index * pointSpacing) + POINT_RADIUS;
          const y = ((item.rating - 1) / 4) * (height - 20) + 5;
          return (
            <View
              key={index}
              style={[
                ratingTrendStyles.point,
                {
                  left: x - POINT_RADIUS + 24,
                  bottom: y - POINT_RADIUS,
                  backgroundColor: getRatingColor(item.rating),
                },
              ]}
            />
          );
        })}
      </View>
      <View style={ratingTrendStyles.xLabels}>
        <Text style={ratingTrendStyles.xLabel}>First rated</Text>
        <Text style={ratingTrendStyles.xLabel}>Latest rated</Text>
      </View>
    </View>
  );
}

const ratingTrendStyles = StyleSheet.create({
  container: {
    marginTop: SPACING.sm,
  },
  chartArea: {
    position: 'relative',
    marginLeft: 24,
    marginRight: SPACING.sm,
    overflow: 'hidden',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridLabel: {
    position: 'absolute',
    left: -20,
    fontSize: 9,
    color: COLORS.text.light,
    width: 16,
    textAlign: 'right',
  },
  point: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  xLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginLeft: 24,
    marginRight: SPACING.sm,
    marginTop: SPACING.xs,
  },
  xLabel: {
    fontSize: 9,
    color: COLORS.text.light,
  },
});

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function PerformanceMetrics() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [activity, setActivity] = useState(null);
  const [ratings, setRatings] = useState(null);
  const [progress, setProgress] = useState(null);
  const [activityPeriod, setActivityPeriod] = useState('weekly');
  const [error, setError] = useState(null);

  const loadMetrics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [overviewRes, activityRes, ratingsRes, progressRes] =
        await Promise.all([
          metricsAPI.getOverview(),
          metricsAPI.getActivity(activityPeriod, 8),
          metricsAPI.getRatings(),
          metricsAPI.getProgress(),
        ]);

      if (overviewRes.success) setOverview(overviewRes.data);
      if (activityRes.success) setActivity(activityRes.data);
      if (ratingsRes.success) setRatings(ratingsRes.data);
      if (progressRes.success) setProgress(progressRes.data);
    } catch (err) {
      console.error('Error loading metrics:', err);
      setError('Failed to load performance data');
    } finally {
      setLoading(false);
    }
  }, [activityPeriod]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  // Reload activity when period changes
  const handlePeriodChange = async (newPeriod) => {
    setActivityPeriod(newPeriod);
    try {
      const res = await metricsAPI.getActivity(newPeriod, 8);
      if (res.success) setActivity(res.data);
    } catch (err) {
      console.error('Error loading activity:', err);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading performance data...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={24} color={COLORS.error} />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadMetrics}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!overview || overview.totalConversations === 0) {
    return null; // Don't show metrics section if no data
  }

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Ionicons
          name="bar-chart-outline"
          size={20}
          color={COLORS.primary}
        />
        <Text style={styles.sectionTitle}>Performance Metrics</Text>
      </View>

      {/* Overview Stat Cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.overviewScrollContent}
      >
        <View style={styles.overviewCard}>
          <Text style={styles.overviewValue}>{overview.completionRate}%</Text>
          <Text style={styles.overviewLabel}>Completion Rate</Text>
        </View>
        <View style={styles.overviewCard}>
          <Text style={styles.overviewValue}>
            {overview.avgRating !== null ? overview.avgRating : '-'}
          </Text>
          <Text style={styles.overviewLabel}>Avg Rating</Text>
        </View>
        <View style={styles.overviewCard}>
          <Text style={styles.overviewValue}>
            {overview.avgMessagesPerConversation}
          </Text>
          <Text style={styles.overviewLabel}>Avg Messages</Text>
        </View>
        <View style={styles.overviewCard}>
          <Text style={styles.overviewValue}>{overview.totalMessages}</Text>
          <Text style={styles.overviewLabel}>Total Messages</Text>
        </View>
      </ScrollView>

      {/* Activity Chart */}
      {activity && activity.activity && activity.activity.length > 0 && (
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Practice Activity</Text>
            <View style={styles.periodToggle}>
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  activityPeriod === 'weekly' && styles.periodButtonActive,
                ]}
                onPress={() => handlePeriodChange('weekly')}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    activityPeriod === 'weekly' && styles.periodButtonTextActive,
                  ]}
                >
                  Week
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  activityPeriod === 'monthly' && styles.periodButtonActive,
                ]}
                onPress={() => handlePeriodChange('monthly')}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    activityPeriod === 'monthly' && styles.periodButtonTextActive,
                  ]}
                >
                  Month
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <BarChart
            data={activity.activity}
            dataKey="conversationsStarted"
            color={COLORS.primary}
          />
          <View style={styles.chartLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.legendText}>Conversations started</Text>
            </View>
          </View>
        </View>
      )}

      {/* Messages Per Conversation Trend */}
      {progress &&
        progress.messagesPerConversation &&
        progress.messagesPerConversation.length > 1 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Messages Per Session</Text>
            <Text style={styles.chartSubtitle}>
              How engaged you are in each conversation
            </Text>
            <MessagesTrend data={progress.messagesPerConversation} />
            <View style={styles.chartLegend}>
              <View style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: '#22C55E' }]}
                />
                <Text style={styles.legendText}>Completed</Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: COLORS.primary },
                  ]}
                />
                <Text style={styles.legendText}>Other</Text>
              </View>
            </View>
          </View>
        )}

      {/* Rating Distribution */}
      {ratings && ratings.totalRated > 0 && (
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartTitle}>Rating Distribution</Text>
              <Text style={styles.chartSubtitle}>
                {ratings.totalRated} rated session
                {ratings.totalRated !== 1 ? 's' : ''} | Avg:{' '}
                {ratings.avgRating}
              </Text>
            </View>
          </View>
          <RatingBars distribution={ratings.distribution} />
        </View>
      )}

      {/* Rating Trend */}
      {ratings && ratings.trend && ratings.trend.length > 1 && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Rating Trend</Text>
          <Text style={styles.chartSubtitle}>
            How your self-ratings evolve over time
          </Text>
          <RatingTrend data={ratings.trend} />
        </View>
      )}

      {/* Status Breakdown */}
      {progress && progress.statusBreakdown && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Session Status</Text>
          <Text style={styles.chartSubtitle}>
            Breakdown of all your practice sessions
          </Text>
          <StatusBreakdown statusData={progress.statusBreakdown} />
        </View>
      )}

      {/* Practice Summary */}
      {progress && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons
                name="calendar-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.summaryValue}>
                {progress.totalPracticeDays}
              </Text>
              <Text style={styles.summaryLabel}>Practice Days</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Ionicons
                name="checkmark-done-outline"
                size={20}
                color="#22C55E"
              />
              <Text style={styles.summaryValue}>
                {progress.totalCompletedDays}
              </Text>
              <Text style={styles.summaryLabel}>Days Completed</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Ionicons name="chatbubbles-outline" size={20} color="#6366F1" />
              <Text style={styles.summaryValue}>
                {overview.totalConversations}
              </Text>
              <Text style={styles.summaryLabel}>Total Sessions</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.xl,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  loadingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  errorContainer: {
    alignItems: 'center',
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  errorText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
  },
  retryButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  retryText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
  },

  // Overview cards (horizontal scroll)
  overviewScrollContent: {
    paddingRight: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  overviewCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    minWidth: 100,
    ...SHADOWS.small,
  },
  overviewValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  overviewLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },

  // Chart cards
  chartCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs,
  },
  chartTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  chartSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    marginTop: 2,
    marginBottom: SPACING.xs,
  },
  chartLegend: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },

  // Period toggle
  periodToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: BORDER_RADIUS.md,
    padding: 2,
  },
  periodButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: BORDER_RADIUS.md - 2,
  },
  periodButtonActive: {
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  periodButtonText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  periodButtonTextActive: {
    color: COLORS.text.primary,
    fontWeight: '600',
  },

  // Summary card
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.small,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  summaryValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
  },
  summaryLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 48,
    backgroundColor: '#F3F4F6',
  },
});
