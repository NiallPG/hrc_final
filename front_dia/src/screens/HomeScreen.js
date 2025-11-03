import React from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { Button, Logo } from "../components";
import { useAuth } from "../context";
import { COLORS, SPACING, FONTS } from "../config";

const HomeScreen = () => {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          const result = await logout();
          if (result.success) {
            // Navigate to login screen after successful logout
            router.replace("/login");
          } else {
            Alert.alert("Error", "Failed to logout. Please try again.");
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Decorative yellow elements - various sizes */}
      <View style={styles.yellowCircle1} />
      <View style={styles.yellowCircle2} />
      <View style={styles.yellowCircle3} />
      <View style={styles.yellowCircle4} />
      <View style={styles.yellowDot1} />
      <View style={styles.yellowDot2} />
      <View style={styles.yellowDot3} />
      <View style={styles.yellowDot4} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
      >
        <Logo size={100} style={styles.logo} />

        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>Welcome!</Text>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>You&apos;re all set! 🎉</Text>
          <Text style={styles.infoText}>
            Your authentication is working perfectly. This is your home screen
            where you can build amazing features.
          </Text>
        </View>

        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✓</Text>
            <Text style={styles.featureText}>JWT Authentication Enabled</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✓</Text>
            <Text style={styles.featureText}>Secure Token Storage</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✓</Text>
            <Text style={styles.featureText}>Protected Routes Active</Text>
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureBullet}>✓</Text>
            <Text style={styles.featureText}>Session Management Ready</Text>
          </View>
        </View>

        <Button
          title="Logout"
          onPress={handleLogout}
          variant="outline"
          style={styles.logoutButton}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  logo: {
    marginBottom: SPACING.lg,
  },
  welcomeCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: "center",
  },
  welcomeTitle: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.white,
    fontWeight: "600",
    marginBottom: SPACING.xs,
  },
  userName: {
    fontSize: FONTS.sizes.xxl,
    color: COLORS.white,
    fontWeight: "bold",
    marginBottom: SPACING.xs,
  },
  userEmail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    opacity: 0.9,
  },
  infoCard: {
    backgroundColor: COLORS.light,
    borderRadius: 12,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  infoTitle: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.text.primary,
    fontWeight: "600",
    marginBottom: SPACING.sm,
  },
  infoText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    lineHeight: 22,
  },
  featureList: {
    marginBottom: SPACING.xl,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.light,
  },
  featureBullet: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
    marginRight: SPACING.md,
    fontWeight: "bold",
  },
  featureText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    flex: 1,
  },
  logoutButton: {
    marginTop: SPACING.lg,
  },
  yellowCircle1: {
    position: "absolute",
    top: -95,
    right: -65,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: COLORS.secondary,
    opacity: 0.11,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowCircle2: {
    position: "absolute",
    bottom: -85,
    left: -110,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: COLORS.secondary,
    opacity: 0.08,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowCircle3: {
    position: "absolute",
    top: "32%",
    left: -65,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: COLORS.secondary,
    opacity: 0.1,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowCircle4: {
    position: "absolute",
    bottom: "22%",
    right: -75,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.secondary,
    opacity: 0.09,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowDot1: {
    position: "absolute",
    top: "45%",
    right: 18,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.secondary,
    opacity: 0.14,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowDot2: {
    position: "absolute",
    top: "15%",
    left: 28,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.secondary,
    opacity: 0.18,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowDot3: {
    position: "absolute",
    bottom: "38%",
    left: 22,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.secondary,
    opacity: 0.15,
    zIndex: 0,
    overflow: "hidden",
  },
  yellowDot4: {
    position: "absolute",
    top: "68%",
    right: 32,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.secondary,
    opacity: 0.2,
    zIndex: 0,
    overflow: "hidden",
  },
});

export default HomeScreen;
