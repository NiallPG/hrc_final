import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from "../config";

// ---------- Score Ring Component ----------
function ScoreRing({ score, size = 80, strokeWidth = 6, color, label, maxScore = 10 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = (score / maxScore) * 100;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;
  const displayColor = color || getScoreColor(score);

  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: size, height: size, position: "relative" }}>
        {/* Background circle */}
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
        {/* Progress circle using border trick */}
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
        {/* Score text */}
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
          <Text
            style={{
              fontSize: size * 0.12,
              color: COLORS.text.light,
            }}
          >
            /{maxScore}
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

// ---------- Score Bar Component ----------
function ScoreBar({ score, label, analysis, maxScore = 10 }) {
  const percentage = (score / maxScore) * 100;
  const color = getScoreColor(score);

  return (
    <View style={styles.scoreBarContainer}>
      <View style={styles.scoreBarHeader}>
        <Text style={styles.scoreBarLabel}>{label}</Text>
        <Text style={[styles.scoreBarValue, { color }]}>{score}/{maxScore}</Text>
      </View>
      <View style={styles.scoreBarTrack}>
        <View
          style={[
            styles.scoreBarFill,
            { width: `${percentage}%`, backgroundColor: color },
          ]}
        />
      </View>
      {analysis && (
        <Text style={styles.scoreBarAnalysis}>{analysis}</Text>
      )}
    </View>
  );
}

// ---------- Stage Progress Component ----------
function StageProgress({ currentStage }) {
  const stages = [
    { num: 1, short: "Intention" },
    { num: 2, short: "Openness" },
    { num: 3, short: "Synthesizing" },
    { num: 4, short: "Dialogical" },
    { num: 5, short: "Consciousness" },
  ];

  return (
    <View style={styles.stageProgressContainer}>
      <View style={styles.stageProgressTrack}>
        {stages.map((stage, index) => {
          const isActive = stage.num <= currentStage;
          const isCurrent = stage.num === currentStage;
          return (
            <View key={stage.num} style={styles.stageItem}>
              {/* Connector line (not for first) */}
              {index > 0 && (
                <View
                  style={[
                    styles.stageConnector,
                    isActive && styles.stageConnectorActive,
                  ]}
                />
              )}
              {/* Stage dot */}
              <View
                style={[
                  styles.stageDot,
                  isActive && styles.stageDotActive,
                  isCurrent && styles.stageDotCurrent,
                ]}
              >
                {isActive && (
                  <Ionicons
                    name={isCurrent ? "radio-button-on" : "checkmark"}
                    size={isCurrent ? 12 : 10}
                    color={COLORS.white}
                  />
                )}
              </View>
              {/* Stage label */}
              <Text
                style={[
                  styles.stageLabel,
                  isActive && styles.stageLabelActive,
                  isCurrent && styles.stageLabelCurrent,
                ]}
                numberOfLines={1}
              >
                {stage.short}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Utility Functions ----------
function getScoreColor(score) {
  if (score >= 8) return "#4CAF50";
  if (score >= 6) return "#FF9800";
  if (score >= 4) return "#FFC107";
  return COLORS.primary;
}

function getScoreLabel(score) {
  if (score >= 9) return "Exceptional";
  if (score >= 8) return "Excellent";
  if (score >= 7) return "Very Good";
  if (score >= 6) return "Good";
  if (score >= 5) return "Developing";
  if (score >= 4) return "Fair";
  if (score >= 3) return "Needs Work";
  return "Beginning";
}

// ---------- Main Modal Component ----------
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
  const [notes, setNotes] = useState(conversation?.notes || "");
  const [rating, setRating] = useState(conversation?.rating || 0);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [expandedSections, setExpandedSections] = useState({});

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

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

  // ---------- Section Renderers ----------

  const renderCollapsibleSection = (id, title, iconName, iconColor, children) => {
    const isExpanded = expandedSections[id] !== false; // default expanded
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

  const renderBulletList = (items, iconColor = COLORS.primary) => {
    if (!items || items.length === 0) return null;
    return items.map((item, index) => (
      <View key={index} style={styles.bulletItem}>
        <Text style={[styles.bullet, { color: iconColor }]}>•</Text>
        <Text style={styles.bulletText}>{item}</Text>
      </View>
    ));
  };

  // ---------- Score Dashboard ----------
  const renderScoreDashboard = () => {
    if (!analysis) return null;

    const frameworkScores = analysis.frameworkScores;

    return (
      <View style={styles.scoreDashboard}>
        {/* Overall Score */}
        <View style={styles.overallScoreRow}>
          <ScoreRing
            score={analysis.overallScore || 0}
            size={100}
            strokeWidth={8}
            label="Overall"
          />
          <View style={styles.overallScoreDetails}>
            <Text style={styles.overallScoreLabel}>
              {getScoreLabel(analysis.overallScore)}
            </Text>
            <Text style={styles.overallScoreDescription}>
              Leadership Storytelling Score
            </Text>
          </View>
        </View>

        {/* Framework Scores Row */}
        {frameworkScores && (
          <View style={styles.frameworkScoresRow}>
            <ScoreRing
              score={frameworkScores.peakStorytelling || 0}
              size={60}
              strokeWidth={5}
              label="Peak (What)"
              color="#6366F1"
            />
            <ScoreRing
              score={frameworkScores.flowProcess || 0}
              size={60}
              strokeWidth={5}
              label="Flow (How)"
              color="#EC4899"
            />
            <ScoreRing
              score={frameworkScores.behaviorOverTime || 0}
              size={60}
              strokeWidth={5}
              label="Growth (When)"
              color="#14B8A6"
            />
          </View>
        )}
      </View>
    );
  };

  // ---------- Developmental Stage ----------
  const renderDevelopmentalStage = () => {
    const devStage = analysis?.developmentalStage;
    if (!devStage) return null;

    // Support both old (string) and new (object) format
    const stageNum = typeof devStage === "object" ? devStage.stage : null;
    const stageName = typeof devStage === "object" ? devStage.name : devStage;
    const stageDesc =
      typeof devStage === "object" ? devStage.description : null;

    return (
      <View style={styles.developmentalStageCard}>
        <View style={styles.devStageHeader}>
          <Ionicons name="trending-up" size={18} color="#6366F1" />
          <Text style={styles.devStageTitle}>Developmental Stage</Text>
        </View>
        {stageNum && <StageProgress currentStage={stageNum} />}
        <Text style={styles.devStageName}>{stageName}</Text>
        {stageDesc && (
          <Text style={styles.devStageDescription}>{stageDesc}</Text>
        )}
      </View>
    );
  };

  // ---------- Summary ----------
  const renderSummary = () => {
    if (!analysis?.summary) return null;
    return (
      <View style={styles.summaryCard}>
        <Text style={styles.summaryText}>{analysis.summary}</Text>
      </View>
    );
  };

  // ---------- Storytelling Effectiveness ----------
  const renderStorytellingEffectiveness = () => {
    const eff = analysis?.storytellingEffectiveness;
    if (!eff) return null;

    const metrics = [
      {
        key: "temporalIntegration",
        label: "Temporal Integration (P-C-F)",
        icon: "time-outline",
      },
      {
        key: "archetypeAlignment",
        label: "Archetype Alignment",
        icon: "people-outline",
      },
      {
        key: "narrativeClarity",
        label: "Narrative Clarity",
        icon: "eye-outline",
      },
      {
        key: "audienceAdaptation",
        label: "Audience Adaptation",
        icon: "ear-outline",
      },
    ];

    return renderCollapsibleSection(
      "effectiveness",
      "Storytelling Effectiveness",
      "analytics-outline",
      "#6366F1",
      <View>
        {metrics.map((metric) => {
          const data = eff[metric.key];
          if (!data) return null;

          // Support both old (string) and new (object) format
          const score = typeof data === "object" ? data.score : null;
          const analysisText =
            typeof data === "object" ? data.analysis : data;
          const label = typeof data === "object" ? data.label : null;

          return (
            <View key={metric.key} style={styles.effectivenessMetric}>
              {score != null ? (
                <ScoreBar
                  score={score}
                  label={metric.label}
                  analysis={analysisText}
                />
              ) : (
                <View>
                  <View style={styles.metricLabelRow}>
                    <Ionicons
                      name={metric.icon}
                      size={16}
                      color={COLORS.text.secondary}
                    />
                    <Text style={styles.metricLabel}>{metric.label}</Text>
                  </View>
                  <Text style={styles.metricAnalysis}>{analysisText}</Text>
                </View>
              )}
              {typeof data === "object" && data.primaryArchetype && (
                <View style={styles.archetypeBadge}>
                  <Ionicons name="shield-outline" size={12} color="#6366F1" />
                  <Text style={styles.archetypeBadgeText}>
                    {data.primaryArchetype}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  // ---------- Communication Patterns ----------
  const renderCommunicationPatterns = () => {
    const patterns = analysis?.communicationPatterns;
    if (!patterns) return null;

    const metrics = [
      { key: "narrativeArchetype", label: "Narrative Archetype" },
      { key: "temporalBalance", label: "Temporal Balance" },
      { key: "dialogicalQuality", label: "Dialogical Quality" },
      { key: "intentionalityLevel", label: "Intentionality Level" },
    ];

    return renderCollapsibleSection(
      "patterns",
      "Communication Patterns",
      "pulse-outline",
      "#EC4899",
      <View>
        {metrics.map((metric) => {
          const data = patterns[metric.key];
          if (!data) return null;

          // Support both old (string) and new (object) format
          const score = typeof data === "object" ? data.score : null;
          const analysisText =
            typeof data === "object" ? data.analysis : data;

          return (
            <View key={metric.key} style={styles.patternMetric}>
              {score != null ? (
                <ScoreBar
                  score={score}
                  label={metric.label}
                  analysis={analysisText}
                />
              ) : (
                <View>
                  <Text style={styles.patternLabel}>{metric.label}</Text>
                  <Text style={styles.patternAnalysis}>{analysisText}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  // ---------- Goal Achievement ----------
  const renderGoalAchievement = () => {
    const goal = analysis?.goalAchievement;
    if (!goal) return null;

    return renderCollapsibleSection(
      "goal",
      "Goal Achievement",
      "flag-outline",
      "#14B8A6",
      <View style={styles.goalContainer}>
        <View style={styles.goalScoreRow}>
          <ScoreRing
            score={goal.rating || 0}
            size={64}
            strokeWidth={5}
            color="#14B8A6"
          />
          <Text style={styles.goalAnalysis}>{goal.analysis}</Text>
        </View>
      </View>
    );
  };

  // ---------- Key Moments ----------
  const renderKeyMoments = () => {
    const moments = analysis?.keyMoments;
    if (!moments || moments.length === 0) return null;

    return renderCollapsibleSection(
      "moments",
      "Key Moments",
      "bookmark-outline",
      "#F59E0B",
      <View>
        {moments.map((moment, index) => (
          <View
            key={index}
            style={[
              styles.momentCard,
              moment.impact === "positive"
                ? styles.momentPositive
                : styles.momentNegative,
            ]}
          >
            <View style={styles.momentHeader}>
              <Ionicons
                name={
                  moment.impact === "positive"
                    ? "arrow-up-circle"
                    : "arrow-down-circle"
                }
                size={18}
                color={
                  moment.impact === "positive" ? COLORS.success : COLORS.primary
                }
              />
              <Text style={styles.momentQuote} numberOfLines={2}>
                "{moment.moment}"
              </Text>
            </View>
            <Text style={styles.momentAnalysis}>{moment.analysis}</Text>
            {moment.frameworkInsight && (
              <View style={styles.frameworkInsightBadge}>
                <Ionicons name="bulb-outline" size={12} color="#6366F1" />
                <Text style={styles.frameworkInsightText}>
                  {moment.frameworkInsight}
                </Text>
              </View>
            )}
          </View>
        ))}
      </View>
    );
  };

  // ---------- Strengths & Improvements ----------
  const renderStrengthsAndImprovements = () => {
    return (
      <View>
        {analysis?.strengths &&
          analysis.strengths.length > 0 &&
          renderCollapsibleSection(
            "strengths",
            "Strengths",
            "checkmark-circle-outline",
            COLORS.success,
            <View>{renderBulletList(analysis.strengths, COLORS.success)}</View>
          )}

        {analysis?.areasForImprovement &&
          analysis.areasForImprovement.length > 0 &&
          renderCollapsibleSection(
            "improvements",
            "Areas for Growth",
            "trending-up-outline",
            "#F59E0B",
            <View>
              {renderBulletList(analysis.areasForImprovement, "#F59E0B")}
            </View>
          )}
      </View>
    );
  };

  // ---------- Development Pathway ----------
  const renderDevelopmentPathway = () => {
    const pathway = analysis?.developmentPathway;
    if (!pathway) return null;

    return renderCollapsibleSection(
      "pathway",
      "Your Development Pathway",
      "map-outline",
      "#8B5CF6",
      <View>
        {pathway.currentCapabilities && (
          <View style={styles.pathwayBlock}>
            <View style={styles.pathwayBlockHeader}>
              <Ionicons name="locate-outline" size={16} color="#6366F1" />
              <Text style={styles.pathwayBlockTitle}>Where You Are Now</Text>
            </View>
            <Text style={styles.pathwayBlockText}>
              {pathway.currentCapabilities}
            </Text>
          </View>
        )}

        {pathway.nextStageGoals && (
          <View style={styles.pathwayBlock}>
            <View style={styles.pathwayBlockHeader}>
              <Ionicons name="rocket-outline" size={16} color="#EC4899" />
              <Text style={styles.pathwayBlockTitle}>Next Stage Goals</Text>
            </View>
            <Text style={styles.pathwayBlockText}>
              {pathway.nextStageGoals}
            </Text>
          </View>
        )}

        {pathway.practiceRecommendations &&
          pathway.practiceRecommendations.length > 0 && (
            <View style={styles.pathwayBlock}>
              <View style={styles.pathwayBlockHeader}>
                <Ionicons name="fitness-outline" size={16} color="#14B8A6" />
                <Text style={styles.pathwayBlockTitle}>
                  Practice Recommendations
                </Text>
              </View>
              {pathway.practiceRecommendations.map((rec, index) => (
                <View key={index} style={styles.recommendationItem}>
                  <View style={styles.recommendationNumber}>
                    <Text style={styles.recommendationNumberText}>
                      {index + 1}
                    </Text>
                  </View>
                  <Text style={styles.recommendationText}>{rec}</Text>
                </View>
              ))}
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
            <Text style={styles.modalTitle} numberOfLines={2}>
              {conversation?.title}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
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
                      name={star <= rating ? "star" : "star-outline"}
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
                        setNotes(conversation?.notes || "");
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
                  <Text
                    style={[
                      styles.notesDisplay,
                      !conversation?.notes && styles.notesPlaceholder,
                    ]}
                  >
                    {conversation?.notes || "Tap to add notes..."}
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
                  Analyzing your conversation through the Leadership Storytelling Framework...
                </Text>
                <Text style={styles.loadingSubtext}>
                  Evaluating Peak Structure, Flow Process, and Developmental Stage
                </Text>
              </View>
            )}

            {analysis && !loading && (
              <View style={styles.analysisContainer}>
                <Text style={styles.analysisTitle}>
                  Framework Analysis
                </Text>

                {/* Score Dashboard */}
                {renderScoreDashboard()}

                {/* Developmental Stage */}
                {renderDevelopmentalStage()}

                {/* Summary */}
                {renderSummary()}

                {/* Storytelling Effectiveness */}
                {renderStorytellingEffectiveness()}

                {/* Communication Patterns */}
                {renderCommunicationPatterns()}

                {/* Goal Achievement */}
                {renderGoalAchievement()}

                {/* Key Moments */}
                {renderKeyMoments()}

                {/* Strengths & Improvements */}
                {renderStrengthsAndImprovements()}

                {/* Development Pathway */}
                {renderDevelopmentPathway()}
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
    maxHeight: "90%",
    paddingBottom: SPACING.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "bold",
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

  // Rating
  ratingSection: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  ratingLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  starsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  starButton: {
    padding: SPACING.xs,
  },

  // Notes
  notesSection: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light,
  },
  notesSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  notesLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.text.primary,
  },
  editButton: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.light,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    minHeight: 100,
    textAlignVertical: "top",
  },
  notesActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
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
    fontWeight: "600",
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
    fontWeight: "600",
  },
  notesDisplay: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 22,
  },
  notesPlaceholder: {
    color: COLORS.text.light,
    fontStyle: "italic",
  },

  // Analyze button
  analyzeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    margin: SPACING.lg,
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.medium,
  },
  analyzeButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.white,
  },

  // Loading
  loadingContainer: {
    padding: SPACING.xl,
    alignItems: "center",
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

  // Analysis container
  analysisContainer: {
    padding: SPACING.lg,
  },
  analysisTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "bold",
    color: COLORS.text.primary,
    marginBottom: SPACING.lg,
  },

  // Score Dashboard
  scoreDashboard: {
    backgroundColor: "#FAFBFC",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  overallScoreRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  overallScoreDetails: {
    flex: 1,
    marginLeft: SPACING.lg,
  },
  overallScoreLabel: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "bold",
    color: COLORS.text.primary,
  },
  overallScoreDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  frameworkScoresRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: "#EAEEF2",
  },

  // Developmental Stage
  developmentalStageCard: {
    backgroundColor: "#F5F3FF",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderLeftWidth: 4,
    borderLeftColor: "#6366F1",
  },
  devStageHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  devStageTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: "#6366F1",
    marginLeft: SPACING.sm,
  },
  devStageName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.text.primary,
    marginTop: SPACING.sm,
  },
  devStageDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginTop: SPACING.xs,
  },

  // Stage Progress
  stageProgressContainer: {
    marginVertical: SPACING.md,
  },
  stageProgressTrack: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  stageItem: {
    alignItems: "center",
    flex: 1,
    position: "relative",
  },
  stageConnector: {
    position: "absolute",
    top: 10,
    left: -25,
    width: 25,
    height: 2,
    backgroundColor: "#E0E0E0",
  },
  stageConnectorActive: {
    backgroundColor: "#6366F1",
  },
  stageDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#E0E0E0",
    justifyContent: "center",
    alignItems: "center",
  },
  stageDotActive: {
    backgroundColor: "#6366F1",
  },
  stageDotCurrent: {
    backgroundColor: "#6366F1",
    borderWidth: 2,
    borderColor: "#C7D2FE",
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  stageLabel: {
    fontSize: 9,
    color: COLORS.text.light,
    marginTop: 4,
    textAlign: "center",
  },
  stageLabelActive: {
    color: COLORS.text.secondary,
  },
  stageLabelCurrent: {
    color: "#6366F1",
    fontWeight: "600",
  },

  // Summary
  summaryCard: {
    backgroundColor: "#F8F9FA",
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  summaryText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    lineHeight: 24,
  },

  // Collapsible Section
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
    paddingVertical: SPACING.md,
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

  // Score Bar
  scoreBarContainer: {
    marginBottom: SPACING.md,
  },
  scoreBarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  scoreBarLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
  },
  scoreBarValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "bold",
  },
  scoreBarTrack: {
    height: 6,
    backgroundColor: "#F0F0F0",
    borderRadius: 3,
    overflow: "hidden",
  },
  scoreBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  scoreBarAnalysis: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
    marginTop: 4,
  },

  // Effectiveness Metrics
  effectivenessMetric: {
    marginBottom: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  metricLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
  },
  metricAnalysis: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  archetypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: "flex-start",
    marginTop: 4,
    gap: 4,
  },
  archetypeBadgeText: {
    fontSize: FONTS.sizes.xs,
    color: "#6366F1",
    fontWeight: "600",
  },

  // Communication Patterns
  patternMetric: {
    marginBottom: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  patternLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  patternAnalysis: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },

  // Goal Achievement
  goalContainer: {
    paddingTop: SPACING.xs,
  },
  goalScoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  goalAnalysis: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },

  // Key Moments
  momentCard: {
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderLeftWidth: 3,
  },
  momentPositive: {
    backgroundColor: "#F0FFF4",
    borderLeftColor: COLORS.success,
  },
  momentNegative: {
    backgroundColor: "#FFF5F5",
    borderLeftColor: COLORS.primary,
  },
  momentHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  momentQuote: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
    fontStyle: "italic",
  },
  momentAnalysis: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
    marginLeft: 26,
  },
  frameworkInsightBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.xs,
    marginLeft: 26,
    gap: 4,
  },
  frameworkInsightText: {
    fontSize: FONTS.sizes.xs,
    color: "#6366F1",
    fontStyle: "italic",
  },

  // Bullet list
  bulletItem: {
    flexDirection: "row",
    marginBottom: SPACING.sm,
    paddingLeft: SPACING.xs,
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

  // Development Pathway
  pathwayBlock: {
    marginBottom: SPACING.md,
    backgroundColor: "#FAFBFC",
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  pathwayBlockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  pathwayBlockTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.text.primary,
  },
  pathwayBlockText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  recommendationItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  recommendationNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#14B8A6",
    justifyContent: "center",
    alignItems: "center",
  },
  recommendationNumberText: {
    fontSize: 11,
    fontWeight: "bold",
    color: COLORS.white,
  },
  recommendationText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
});
