import { Request, Response } from "express";
import User from "../models/User";

// ========================
// PROFILE ENDPOINTS
// ========================

// @desc    Get user profile
// @route   GET /api/user/profile
// @access  Private
export const getProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user;

    res.status(200).json({
      success: true,
      data: {
        name: user.name,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error: any) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching profile",
      error: error.message,
    });
  }
};

// @desc    Update user profile
// @route   PATCH /api/user/profile
// @access  Private
export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const updates: Record<string, any> = {};

    // 'name' is a top-level User field
    if (req.body.name !== undefined) {
      updates.name = req.body.name;
    }

    // Profile sub-document fields (dot notation for partial update)
    const profileFields = ["displayName", "bio", "avatar", "timezone", "language"];
    for (const field of profileFields) {
      if (req.body[field] !== undefined) {
        updates[`profile.${field}`] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
      return;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        name: user.name,
        email: user.email,
        profile: user.profile,
      },
    });
  } catch (error: any) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating profile",
      error: error.message,
    });
  }
};

// ========================
// SETTINGS ENDPOINTS
// ========================

// @desc    Get user settings
// @route   GET /api/user/settings
// @access  Private
export const getSettings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user;

    res.status(200).json({
      success: true,
      data: user.settings,
    });
  } catch (error: any) {
    console.error("Get settings error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching settings",
      error: error.message,
    });
  }
};

// @desc    Update user settings
// @route   PATCH /api/user/settings
// @access  Private
export const updateSettings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const allowedFields = [
      "aiResponseStyle",
      "suggestionsCount",
      "practiceReminders",
      "weeklyDigest",
      "theme",
      "analyticsEnabled",
    ];

    const updates: Record<string, any> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[`settings.${field}`] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid settings provided for update",
      });
      return;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      data: user.settings,
    });
  } catch (error: any) {
    console.error("Update settings error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating settings",
      error: error.message,
    });
  }
};

// ========================
// ONBOARDING ENDPOINTS
// ========================

// @desc    Get onboarding status and data
// @route   GET /api/user/onboarding
// @access  Private
export const getOnboarding = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user;

    res.status(200).json({
      success: true,
      data: user.onboarding,
    });
  } catch (error: any) {
    console.error("Get onboarding error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching onboarding data",
      error: error.message,
    });
  }
};

// @desc    Update onboarding data (supports incremental step-by-step saves)
// @route   PATCH /api/user/onboarding
// @access  Private
export const updateOnboarding = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const allowedFields = [
      "profession",
      "role",
      "industry",
      "yearsExperience",
      "primaryGoal",
      "communicationGoals",
      "challengingSituations",
      "challengeDescription",
      "comfortLevel",
      "priorExperience",
      "currentStep",
    ];

    const updates: Record<string, any> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[`onboarding.${field}`] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid onboarding fields provided",
      });
      return;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Onboarding data updated",
      data: user.onboarding,
    });
  } catch (error: any) {
    console.error("Update onboarding error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating onboarding data",
      error: error.message,
    });
  }
};

// @desc    Mark onboarding as complete
// @route   POST /api/user/onboarding/complete
// @access  Private
export const completeOnboarding = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          "onboarding.isComplete": true,
          "onboarding.completedAt": new Date(),
        },
      },
      { new: true }
    );

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Onboarding completed",
      data: user.onboarding,
    });
  } catch (error: any) {
    console.error("Complete onboarding error:", error);
    res.status(500).json({
      success: false,
      message: "Error completing onboarding",
      error: error.message,
    });
  }
};

// @desc    Skip onboarding
// @route   POST /api/user/onboarding/skip
// @access  Private
export const skipOnboarding = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          "onboarding.isComplete": true,
          "onboarding.skippedAt": new Date(),
        },
      },
      { new: true }
    );

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Onboarding skipped",
      data: user.onboarding,
    });
  } catch (error: any) {
    console.error("Skip onboarding error:", error);
    res.status(500).json({
      success: false,
      message: "Error skipping onboarding",
      error: error.message,
    });
  }
};
