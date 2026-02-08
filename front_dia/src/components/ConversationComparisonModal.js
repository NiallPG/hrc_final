import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from "../config";

// ---------- Utility Functions ----------
function getScoreColor(score) {
  if (score >= 8) return "#4CAF50";
  if (score >= 6) return "#FF9800";
  if (score >= 4) return "#FFC107";
  return COLORS.primary;
}

function getDeltaColor(delta) {
  if (delta > 0) return "#4CAF50";
  if (delta < 0) return COLORS.primary;
  return COLORS.text.secondary;
}

function getDeltaIcon(delta) {
  if (delta > 0) return "arrow-up";
  if (delta < 0) return "arrow-down";
  return "remove";
}

function getDirectionColor(direction) {
  switch (direction) {
    case "improved":
      return "#4CAF50";
    case "regressed":
      return COLORS.primary;
    case "mixed":
      return "#FF9800";
    default:
      return COLORS.text.secondary;
  }
}

function getDirectionIcon(direction) {
  switch (direction) {
    case "improved":
      return "trending-up";
    case "regressed":
      return "trending-down";
    case "mixed":
      return "swap-horizontal";
    default:
      return "remove";
  }
}

function getDirectionLabel(direction) {
  switch (direction) {
    case "improved":
      return "Improved";
    case "regressed":
      return "Regressed";
    case "mixed":
      return "Mixed Progress";
    default:
      return "Maintained";
  }
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ---------- Score Ring Component ----------
function ScoreRing({ score, size = 60, strokeWidth = 5, color, label, maxScore = 10 }) {
  const percentage = (score / maxScore) * 100;
  const displayColor = color || getScoreColor(score);

  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: size, height: size, position: "relative" }}>
        <View
          style={{
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: "#f0f0f0",
          }}
        />
        <View
          style={{
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: displayColor,
            borderRightColor: percentage < 75 ? "transparent" : displayColor,
            borderBottomColor: percentage < 50 ? "transparent" : displayColor,
            borderLeftColor: percentage < 25 ? "transparent" : displayColor,
            transform: [{ rotate: "-90deg" }],
          }}
        />
        <View
          style={{
            position: "absolute",
            width: size,
            height: size,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: size * 0.3,
              fontWeight: "bold",
              color: displayColor,
            }}
          >
            {score}
          </Text>
        </View>
      </View>
      {label && (
        <Text
          style={{
            fontSize: FONTS.sizes.xs,
            color: COLORS.text.secondary,
            marginTop: SPACING.xs,
            textAlign: "center",
            maxWidth: size + 20,
          }}
        >
          {label}
        </Text>
      )}
    </View>
  );
}

// ---------- Delta Badge Component ----------
function DeltaBadge({ delta, size = "normal" }) {
  const color = getDeltaColor(delta);
  const icon = getDeltaIcon(delta);
  const isSmall = size === "small";

  return (
    <View
      style={[
        styles.deltaBadge,
        { backgroundColor: color + "15" },
        isSmall && styles.deltaBadgeSmall,
      ]}
    >
      <Ionicons name={icon} size={isSmall ? 10 : 14} color={color} />
      <Text
        style={[
          styles.deltaBadgeText,
          { color },
          isSmall && styles.deltaBadgeTextSmall,
        ]}
      >
        {delta > 0 ? "+" : ""}
        {delta}
      </Text>
    </View>
  );
}

// ---------- Comparison Bar Component ----------
function ComparisonBar({ label, scoreA, scoreB, insight }) {
  const delta = scoreB - scoreA;
  const percentA = (scoreA / 10) * 100;
  const percentB = (scoreB / 10) * 100;

  return (
    <View style={styles.compBarContainer}>
      <View style={styles.compBarHeader}>
        <Text style={styles.compBarLabel}>{label}</Text>
        <DeltaBadge delta={delta} size="small" />
      </View>
      <View style={styles.compBarRow}>
        <Text style={styles.compBarScoreLabel}>A</Text>
        <View style={styles.compBarTrack}>
          <View
            style={[
              styles.compBarFill,
              {
                width: `${percentA}%`,
                backgroundColor: "#94A3B8",
              },
            ]}
          />
        </View>
        <Text style={[styles.compBarScore, { color: "#94A3B8" }]}>
          {scoreA}
        </Text>
      </View>
      <View style={styles.compBarRow}>
        <Text style={styles.compBarScoreLabel}>B</Text>
        <View style={styles.compBarTrack}>
          <View
            style={[
              styles.compBarFill,
              {
                width: `${percentB}%`,
                backgroundColor: getScoreColor(scoreB),
              },
            ]}
          />
        </View>
        <Text style={[styles.compBarScore, { color: getScoreColor(scoreB) }]}>
          {scoreB}
        </Text>
      </View>
      {insight && <Text style={styles.compBarInsight}>{insight}</Text>}
    </View>
  );
}

// ---------- Stage Progress Comparison ----------
function StageComparison({ stageA, stageB, progression }) {
  const stages = [
    { num: 1, short: "Intention" },
    { num: 2, short: "Openness" },
    { num: 3, short: "Synthesizing" },
    { num: 4, short: "Dialogical" },
    { num: 5, short: "Consciousness" },
  ];

  return (
    <View style={styles.stageCompContainer}>
      <View style={styles.stageCompRow}>
        <Text style={styles.stageCompLabel}>Earlier (A)</Text>
        <View style={styles.stageCompTrack}>
          {stages.map((stage) => {
            const isActive = stage.num <= stageA.stage;
            const isCurrent = stage.num === stageA.stage;
            return (
              <View key={stage.num} style={styles.stageCompDotWrapper}>
                <View
                  style={[
                    styles.stageCompDot,
                    isActive && { backgroundColor: "#94A3B8" },
                    isCurrent && {
                      backgroundColor: "#94A3B8",
                      borderWidth: 2,
                      borderColor: "#CBD5E1",
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
        <Text style={styles.stageCompName}>{stageA.name}</Text>
      </View>
      <View style={styles.stageCompRow}>
        <Text style={styles.stageCompLabel}>Later (B)</Text>
        <View style={styles.stageCompTrack}>
          {stages.map((stage) => {
            const isActive = stage.num <= stageB.stage;
            const isCurrent = stage.num === stageB.stage;
            return (
              <View key={stage.num} style={styles.stageCompDotWrapper}>
                <View
                  style={[
                    styles.stageCompDot,
                    isActive && { backgroundColor: "#6366F1" },
                    isCurrent && {
                      backgroundColor: "#6366F1",
                      borderWidth: 2,
                      borderColor: "#C7D2FE",
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
        <Text style={[styles.stageCompName, { color: "#6366F1" }]}>
          {stageB.name}
        </Text>
      </View>
      {progression && (
        <Text style={styles.stageCompProgression}>{progression}</Text>
      )}
    </View>
  );
}

// ---------- Main Modal Component ----------
export default function ConversationComparisonModal({
  visible,
  onClose,
  comparison,
  loading,
  conversationA,
  conversationB,
}) {
  const [expandedSections, setExpandedSections] = useState({});

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const renderCollapsibleSection = (id, title, iconName, iconColor, children) => {
    const isExpanded = expandedSections[id] !== false;
    return (
      <View style={styles.collapsibleSection}>
        <TouchableOpacity
          style={styles.collapsibleHeader}
          onPress={() => toggleSection(id)}
          activeOpacity={0.7}
        >
          <View style={styles.collapsibleHeaderLeft}>
            <Ionicons
              name={iconName}
              size={20}
              color={iconColor}
              style={styles.sectionIcon}
            />
            <Text style={styles.sectionTitle}>{title}</Text>
          </View>
          <Ionicons
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={COLORS.text.light}
          />
        </TouchableOpacity>
        {isExpanded && <View style={styles.collapsibleBody}>{children}</View>}
      </View>
    );
  };

  // ---------- Header with conversation info ----------
  const renderConversationInfo = () => {
    if (!comparison) return null;
    const { conversationA: cA, conversationB: cB } = comparison;

    return (
      <View style={styles.convInfoContainer}>
        <View style={styles.convInfoCard}>
          <View style={styles.convInfoBadge}>
            <Text style={styles.convInfoBadgeText}>A - Earlier</Text>
          </View>
          <Text style={styles.convInfoTitle} numberOfLines={2}>
            {cA.title}
          </Text>
          <Text style={styles.convInfoDate}>{formatDate(cA.date)}</Text>
          <Text style={styles.convInfoMeta}>
            {cA.messageCount} messages
          </Text>
        </View>
        <View style={styles.convInfoArrow}>
          <Ionicons name="arrow-forward" size={24} color={COLORS.text.light} />
        </View>
        <View style={[styles.convInfoCard, styles.convInfoCardB]}>
          <View style={[styles.convInfoBadge, styles.convInfoBadgeB]}>
            <Text style={[styles.convInfoBadgeText, { color: "#6366F1" }]}>
              B - Later
            </Text>
          </View>
          <Text style={styles.convInfoTitle} numberOfLines={2}>
            {cB.title}
          </Text>
          <Text style={styles.convInfoDate}>{formatDate(cB.date)}</Text>
          <Text style={styles.convInfoMeta}>
            {cB.messageCount} messages
          </Text>
        </View>
      </View>
    );
  };

  // ---------- Overall Progress ----------
  const renderOverallProgress = () => {
    const progress = comparison?.comparison?.overallProgress;
    if (!progress) return null;

    const dirColor = getDirectionColor(progress.direction);
    const dirIcon = getDirectionIcon(progress.direction);
    const dirLabel = getDirectionLabel(progress.direction);
    const sc = progress.scoreChange;

    return (
      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <View style={[styles.progressBadge, { backgroundColor: dirColor + "15" }]}>
            <Ionicons name={dirIcon} size={20} color={dirColor} />
            <Text style={[styles.progressBadgeText, { color: dirColor }]}>
              {dirLabel}
            </Text>
          </View>
        </View>
        <Text style={styles.progressSummary}>{progress.summary}</Text>
        {sc && (
          <View style={styles.scoreChangeRow}>
            <View style={styles.scoreChangeItem}>
              <ScoreRing score={sc.conversationA} size={56} color="#94A3B8" label="Earlier" />
            </View>
            <View style={styles.scoreChangeArrow}>
              <Ionicons name="arrow-forward" size={20} color={COLORS.text.light} />
              <DeltaBadge delta={sc.delta} />
            </View>
            <View style={styles.scoreChangeItem}>
              <ScoreRing score={sc.conversationB} size={56} label="Later" />
            </View>
          </View>
        )}
      </View>
    );
  };

  // ---------- Framework Comparison ----------
  const renderFrameworkComparison = () => {
    const fc = comparison?.comparison?.frameworkComparison;
    if (!fc) return null;

    const frameworks = [
      { key: "peakStorytelling", label: "Peak Storytelling (What)", color: "#6366F1" },
      { key: "flowProcess", label: "Flow Process (How)", color: "#EC4899" },
      { key: "behaviorOverTime", label: "Growth (When)", color: "#14B8A6" },
    ];

    return renderCollapsibleSection(
      "framework",
      "Framework Comparison",
      "git-compare-outline",
      "#6366F1",
      <View>
        {frameworks.map((fw) => {
          const data = fc[fw.key];
          if (!data) return null;
          return (
            <View key={fw.key} style={styles.fwCompItem}>
              <View style={styles.fwCompHeader}>
                <Text style={[styles.fwCompLabel, { color: fw.color }]}>
                  {fw.label}
                </Text>
                <DeltaBadge delta={data.delta} size="small" />
              </View>
              <View style={styles.fwCompScores}>
                <View style={styles.fwCompScoreBox}>
                  <Text style={styles.fwCompScoreLabel}>A</Text>
                  <Text style={[styles.fwCompScore, { color: "#94A3B8" }]}>
                    {data.scoreA}/10
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={14} color={COLORS.text.light} />
                <View style={styles.fwCompScoreBox}>
                  <Text style={styles.fwCompScoreLabel}>B</Text>
                  <Text style={[styles.fwCompScore, { color: fw.color }]}>
                    {data.scoreB}/10
                  </Text>
                </View>
              </View>
              <Text style={styles.fwCompAnalysis}>{data.analysis}</Text>
            </View>
          );
        })}
      </View>
    );
  };

  // ---------- Dimensional Progress ----------
  const renderDimensionalProgress = () => {
    const dp = comparison?.comparison?.dimensionalProgress;
    if (!dp) return null;

    const dimensions = [
      { key: "temporalIntegration", label: "Temporal Integration (P-C-F)" },
      { key: "archetypeUsage", label: "Archetype Usage" },
      { key: "audienceAwareness", label: "Audience Awareness" },
      { key: "dialogicalQuality", label: "Dialogical Quality" },
    ];

    return renderCollapsibleSection(
      "dimensional",
      "Dimensional Progress",
      "bar-chart-outline",
      "#EC4899",
      <View>
        {dimensions.map((dim) => {
          const data = dp[dim.key];
          if (!data) return null;
          return (
            <ComparisonBar
              key={dim.key}
              label={dim.label}
              scoreA={data.scoreA}
              scoreB={data.scoreB}
              insight={data.insight}
            />
          );
        })}
      </View>
    );
  };

  // ---------- Developmental Stages ----------
  const renderDevStages = () => {
    const ds = comparison?.comparison?.developmentalStages;
    if (!ds) return null;

    return renderCollapsibleSection(
      "stages",
      "Developmental Stages",
      "trending-up",
      "#6366F1",
      <StageComparison
        stageA={ds.stageA}
        stageB={ds.stageB}
        progression={ds.progression}
      />
    );
  };

  // ---------- Key Improvements ----------
  const renderKeyImprovements = () => {
    const items = comparison?.comparison?.keyImprovements;
    if (!items || items.length === 0) return null;

    return renderCollapsibleSection(
      "improvements",
      "Key Improvements",
      "checkmark-circle-outline",
      "#4CAF50",
      <View>
        {items.map((item, index) => (
          <View key={index} style={styles.bulletItem}>
            <Text style={[styles.bullet, { color: "#4CAF50" }]}>+</Text>
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))}
      </View>
    );
  };

  // ---------- Persistent Challenges ----------
  const renderPersistentChallenges = () => {
    const items = comparison?.comparison?.persistentChallenges;
    if (!items || items.length === 0) return null;

    return renderCollapsibleSection(
      "challenges",
      "Persistent Challenges",
      "alert-circle-outline",
      "#FF9800",
      <View>
        {items.map((item, index) => (
          <View key={index} style={styles.bulletItem}>
            <Text style={[styles.bullet, { color: "#FF9800" }]}>!</Text>
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))}
      </View>
    );
  };

  // ---------- New Capabilities ----------
  const renderNewCapabilities = () => {
    const items = comparison?.comparison?.newCapabilities;
    if (!items || items.length === 0) return null;

    return renderCollapsibleSection(
      "capabilities",
      "New Capabilities",
      "star-outline",
      "#14B8A6",
      <View>
        {items.map((item, index) => (
          <View key={index} style={styles.bulletItem}>
            <Ionicons name="sparkles" size={14} color="#14B8A6" />
            <Text style={[styles.bulletText, { marginLeft: SPACING.sm }]}>
              {item}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  // ---------- Notable Shifts ----------
  const renderNotableShifts = () => {
    const shifts = comparison?.comparison?.notableShifts;
    if (!shifts || shifts.length === 0) return null;

    return renderCollapsibleSection(
      "shifts",
      "Notable Shifts",
      "swap-horizontal-outline",
      "#8B5CF6",
      <View>
        {shifts.map((shift, index) => (
          <View key={index} style={styles.shiftCard}>
            <Text style={styles.shiftArea}>{shift.area}</Text>
            <View style={styles.shiftFlow}>
              <View style={styles.shiftBox}>
                <Text style={styles.shiftBoxLabel}>Before</Text>
                <Text style={styles.shiftBoxText}>{shift.from}</Text>
              </View>
              <Ionicons
                name="arrow-forward"
                size={16}
                color="#8B5CF6"
                style={{ marginHorizontal: SPACING.xs }}
              />
              <View style={[styles.shiftBox, styles.shiftBoxAfter]}>
                <Text style={[styles.shiftBoxLabel, { color: "#8B5CF6" }]}>
                  After
                </Text>
                <Text style={styles.shiftBoxText}>{shift.to}</Text>
              </View>
            </View>
            <Text style={styles.shiftSignificance}>{shift.significance}</Text>
          </View>
        ))}
      </View>
    );
  };

  // ---------- Recommendations ----------
  const renderRecommendations = () => {
    const recs = comparison?.comparison?.recommendations;
    if (!recs) return null;

    return renderCollapsibleSection(
      "recommendations",
      "Recommendations",
      "map-outline",
      "#6366F1",
      <View>
        {recs.immediateActions && recs.immediateActions.length > 0 && (
          <View style={styles.recBlock}>
            <View style={styles.recBlockHeader}>
              <Ionicons name="flash-outline" size={16} color="#EC4899" />
              <Text style={styles.recBlockTitle}>Immediate Actions</Text>
            </View>
            {recs.immediateActions.map((action, index) => (
              <View key={index} style={styles.recItem}>
                <View style={styles.recNumber}>
                  <Text style={styles.recNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.recText}>{action}</Text>
              </View>
            ))}
          </View>
        )}

        {recs.longerTermGoals && recs.longerTermGoals.length > 0 && (
          <View style={styles.recBlock}>
            <View style={styles.recBlockHeader}>
              <Ionicons name="telescope-outline" size={16} color="#14B8A6" />
              <Text style={styles.recBlockTitle}>Longer-Term Goals</Text>
            </View>
            {recs.longerTermGoals.map((goal, index) => (
              <View key={index} style={styles.recItem}>
                <View style={[styles.recNumber, { backgroundColor: "#14B8A6" }]}>
                  <Text style={styles.recNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.recText}>{goal}</Text>
              </View>
            ))}
          </View>
        )}

        {recs.suggestedScenario && (
          <View style={styles.suggestedScenario}>
            <View style={styles.recBlockHeader}>
              <Ionicons name="bulb-outline" size={16} color="#F59E0B" />
              <Text style={styles.recBlockTitle}>Suggested Next Scenario</Text>
            </View>
            <Text style={styles.suggestedScenarioText}>
              {recs.suggestedScenario}
            </Text>
          </View>
        )}
      </View>
    );
  };

  // ---------- Main Render ----------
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
            <View style={styles.headerTitleRow}>
              <Ionicons name="git-compare-outline" size={24} color="#6366F1" />
              <Text style={styles.modalTitle}>Progress Comparison</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={styles.loadingText}>
                  Comparing your conversations...
                </Text>
                <Text style={styles.loadingSubtext}>
                  Analyzing progress across all three Leadership Storytelling
                  Frameworks
                </Text>
              </View>
            )}

            {comparison && !loading && (
              <View style={styles.comparisonContainer}>
                {/* Conversation Info */}
                {renderConversationInfo()}

                {/* Overall Progress */}
                {renderOverallProgress()}

                {/* Framework Comparison */}
                {renderFrameworkComparison()}

                {/* Dimensional Progress */}
                {renderDimensionalProgress()}

                {/* Developmental Stages */}
                {renderDevStages()}

                {/* Key Improvements */}
                {renderKeyImprovements()}

                {/* New Capabilities */}
                {renderNewCapabilities()}

                {/* Persistent Challenges */}
                {renderPersistentChallenges()}

                {/* Notable Shifts */}
                {renderNotableShifts()}

                {/* Recommendations */}
                {renderRecommendations()}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- Styles ----------
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    minHeight: "70%",
    maxHeight: "92%",
    paddingBottom: SPACING.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    flex: 1,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "bold",
    color: COLORS.text.primary,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    padding: SPACING.xl,
    alignItems: "center",
    marginTop: SPACING.xxl,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    textAlign: "center",
  },
  loadingSubtext: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
    textAlign: "center",
  },
  comparisonContainer: {
    padding: SPACING.lg,
  },

  // Conversation Info
  convInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  convInfoCard: {
    flex: 1,
    backgroundColor: "#F8F9FA",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  convInfoCardB: {
    borderColor: "#C7D2FE",
    backgroundColor: "#F5F3FF",
  },
  convInfoBadge: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: "flex-start",
    marginBottom: SPACING.xs,
  },
  convInfoBadgeB: {
    backgroundColor: "#EEF2FF",
  },
  convInfoBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.text.secondary,
  },
  convInfoTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  convInfoDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
  },
  convInfoMeta: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    marginTop: 2,
  },
  convInfoArrow: {
    paddingHorizontal: SPACING.sm,
  },

  // Progress Card
  progressCard: {
    backgroundColor: "#FAFBFC",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  progressHeader: {
    marginBottom: SPACING.md,
  },
  progressBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: "flex-start",
  },
  progressBadgeText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
  },
  progressSummary: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 24,
    marginBottom: SPACING.lg,
  },
  scoreChangeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreChangeItem: {
    alignItems: "center",
  },
  scoreChangeArrow: {
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xs,
  },

  // Delta Badge
  deltaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  deltaBadgeSmall: {
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: 1,
  },
  deltaBadgeText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
  },
  deltaBadgeTextSmall: {
    fontSize: FONTS.sizes.xs,
  },

  // Collapsible
  collapsibleSection: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: "#EAEEF2",
    overflow: "hidden",
  },
  collapsibleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: SPACING.md,
  },
  collapsibleHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  collapsibleBody: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  sectionIcon: {
    marginRight: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.text.primary,
  },

  // Framework Comparison
  fwCompItem: {
    marginBottom: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  fwCompHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  fwCompLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
  },
  fwCompScores: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  fwCompScoreBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  fwCompScoreLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    fontWeight: "600",
  },
  fwCompScore: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
  },
  fwCompAnalysis: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
  },

  // Comparison Bar
  compBarContainer: {
    marginBottom: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  compBarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  compBarLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
  },
  compBarRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    gap: SPACING.xs,
  },
  compBarScoreLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    fontWeight: "600",
    width: 14,
  },
  compBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: "#F0F0F0",
    borderRadius: 3,
    overflow: "hidden",
  },
  compBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  compBarScore: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    width: 18,
    textAlign: "right",
  },
  compBarInsight: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
    marginTop: 4,
  },

  // Stage Comparison
  stageCompContainer: {
    gap: SPACING.md,
  },
  stageCompRow: {
    gap: SPACING.xs,
  },
  stageCompLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.text.secondary,
  },
  stageCompTrack: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  stageCompDotWrapper: {
    alignItems: "center",
  },
  stageCompDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#E0E0E0",
  },
  stageCompName: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    fontWeight: "500",
  },
  stageCompProgression: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 20,
    marginTop: SPACING.xs,
    backgroundColor: "#F8F9FA",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },

  // Bullets
  bulletItem: {
    flexDirection: "row",
    marginBottom: SPACING.sm,
    paddingLeft: SPACING.xs,
    alignItems: "flex-start",
  },
  bullet: {
    fontSize: FONTS.sizes.md,
    marginRight: SPACING.sm,
    fontWeight: "bold",
  },
  bulletText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 22,
  },

  // Notable Shifts
  shiftCard: {
    backgroundColor: "#FAFBFC",
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 3,
    borderLeftColor: "#8B5CF6",
  },
  shiftArea: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  shiftFlow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  shiftBox: {
    flex: 1,
    backgroundColor: "#F0F0F0",
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  shiftBoxAfter: {
    backgroundColor: "#EEF2FF",
  },
  shiftBoxLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.text.light,
    marginBottom: 2,
  },
  shiftBoxText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.primary,
    lineHeight: 16,
  },
  shiftSignificance: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
    fontStyle: "italic",
  },

  // Recommendations
  recBlock: {
    marginBottom: SPACING.md,
  },
  recBlockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  recBlockTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
  },
  recItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  recNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#EC4899",
    justifyContent: "center",
    alignItems: "center",
  },
  recNumberText: {
    fontSize: 11,
    fontWeight: "bold",
    color: COLORS.white,
  },
  recText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  suggestedScenario: {
    backgroundColor: "#FFFBEB",
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: "#F59E0B",
  },
  suggestedScenarioText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    lineHeight: 20,
  },
});
