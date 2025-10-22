import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  FlatList,
  Image
} from 'react-native';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../../config';

// Mock data for scenarios
const scenarioCategories = [
  {
    id: '1',
    title: 'Salary & Benefits',
    icon: '💰',
    description: 'Negotiate raises, discuss benefits, and handle compensation conversations',
    color: '#4CAF50',
    scenarios: 8
  },
  {
    id: '2',
    title: 'Performance Issues',
    icon: '📊',
    description: 'Address missed deadlines, quality concerns, and performance feedback',
    color: '#FF9800',
    scenarios: 6
  },
  {
    id: '3',
    title: 'Team Conflicts',
    icon: '🤝',
    description: 'Resolve disagreements, mediate disputes, and build team harmony',
    color: '#2196F3',
    scenarios: 10
  },
  {
    id: '4',
    title: 'Career Development',
    icon: '🚀',
    description: 'Discuss promotions, career paths, and professional growth',
    color: '#9C27B0',
    scenarios: 5
  }
];

const featuredScenarios = [
  {
    id: '1',
    title: 'Requesting a Raise',
    difficulty: 'Medium',
    duration: '15-20 min',
    description: 'Practice asking for a salary increase with confidence and data-driven arguments',
    category: 'Salary & Benefits',
    completed: false
  },
  {
    id: '2',
    title: 'Addressing Missed Deadlines',
    difficulty: 'Easy',
    duration: '10-15 min',
    description: 'Learn to discuss performance issues with empathy and constructive feedback',
    category: 'Performance Issues',
    completed: true
  },
  {
    id: '3',
    title: 'Mediating Team Disputes',
    difficulty: 'Hard',
    duration: '25-30 min',
    description: 'Navigate complex team conflicts and find win-win solutions',
    category: 'Team Conflicts',
    completed: false
  }
];

export default function ScenariosScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);

  const renderCategoryCard = ({ item }) => (
    <TouchableOpacity 
      style={[styles.categoryCard, { borderLeftColor: item.color }]}
      onPress={() => setSelectedCategory(selectedCategory === item.id ? null : item.id)}
    >
      <View style={styles.categoryHeader}>
        <Text style={styles.categoryIcon}>{item.icon}</Text>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryTitle}>{item.title}</Text>
          <Text style={styles.categoryCount}>{item.scenarios} scenarios</Text>
        </View>
        <View style={[styles.difficultyBadge, { backgroundColor: item.color }]}>
          <Text style={styles.difficultyText}>Active</Text>
        </View>
      </View>
      <Text style={styles.categoryDescription}>{item.description}</Text>
    </TouchableOpacity>
  );

  const renderScenarioCard = ({ item }) => (
    <TouchableOpacity style={styles.scenarioCard}>
      <View style={styles.scenarioHeader}>
        <View style={styles.scenarioTitleContainer}>
          <Text style={styles.scenarioTitle}>{item.title}</Text>
          <Text style={styles.scenarioCategory}>{item.category}</Text>
        </View>
        {item.completed && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedText}>✓</Text>
          </View>
        )}
      </View>
      
      <Text style={styles.scenarioDescription}>{item.description}</Text>
      
      <View style={styles.scenarioFooter}>
        <View style={styles.difficultyContainer}>
          <View style={[styles.difficultyDot, { 
            backgroundColor: item.difficulty === 'Easy' ? '#4CAF50' : 
                           item.difficulty === 'Medium' ? '#FF9800' : '#F44336' 
          }]} />
          <Text style={styles.difficultyLabel}>{item.difficulty}</Text>
        </View>
        <Text style={styles.durationText}>{item.duration}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Practice Scenarios</Text>
          <Text style={styles.subtitle}>Choose a workplace conversation to practice</Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search scenarios..."
            placeholderTextColor={COLORS.text.light}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Featured Scenarios */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Featured Scenarios</Text>
          <FlatList
            data={featuredScenarios}
            renderItem={renderScenarioCard}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Browse by Category</Text>
          <FlatList
            data={scenarioCategories}
            renderItem={renderCategoryCard}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.quickActionButton}>
            <Text style={styles.quickActionIcon}>🎯</Text>
            <Text style={styles.quickActionText}>Quick Practice</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickActionButton}>
            <Text style={styles.quickActionIcon}>📈</Text>
            <Text style={styles.quickActionText}>My Progress</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickActionButton}>
            <Text style={styles.quickActionIcon}>⭐</Text>
            <Text style={styles.quickActionText}>Favorites</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + 20,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.secondary,
  },
  searchContainer: {
    marginBottom: SPACING.xl,
  },
  searchInput: {
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  horizontalList: {
    paddingRight: SPACING.lg,
  },
  scenarioCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.md,
    width: 280,
    ...SHADOWS.medium,
  },
  scenarioHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  scenarioTitleContainer: {
    flex: 1,
  },
  scenarioTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  scenarioCategory: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  completedBadge: {
    backgroundColor: COLORS.success,
    borderRadius: BORDER_RADIUS.full,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: 'bold',
  },
  scenarioDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  scenarioFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  difficultyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  difficultyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.xs,
  },
  difficultyLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  durationText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
  },
  categoryCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: SPACING.md,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  categoryCount: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  difficultyBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  difficultyText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.xs,
    fontWeight: 'bold',
  },
  categoryDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
  },
  quickActionButton: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    marginHorizontal: SPACING.xs,
  },
  quickActionIcon: {
    fontSize: 24,
    marginBottom: SPACING.xs,
  },
  quickActionText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    fontWeight: '500',
    textAlign: 'center',
  },
});

