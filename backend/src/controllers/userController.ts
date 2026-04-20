import { Request, Response } from "express";
import OpenAI from "openai";
import User from "../models/User";
import Conversation from "../models/Conversation";
import { computePersonalityProfile } from "../services/psychometricService";

let openai: OpenAI | null = null;
const getOpenAIClient = (): OpenAI => {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not set in environment variables.");
    }
    openai = new OpenAI({ apiKey });
  }
  return openai;
};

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
        onboarding: {
          primaryGoal: user.onboarding?.primaryGoal,
          communicationGoals: user.onboarding?.communicationGoals,
          challengingSituations: user.onboarding?.challengingSituations,
          comfortLevel: user.onboarding?.comfortLevel,
          narrativeCompetencies: user.onboarding?.narrativeCompetencies,
        },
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

    // Onboarding personalization fields that can also be updated via profile
    const personalizationFields = [
      "primaryGoal",
      "communicationGoals",
      "challengingSituations",
      "comfortLevel",
    ];
    for (const field of personalizationFields) {
      if (req.body[field] !== undefined) {
        updates[`onboarding.${field}`] = req.body[field];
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
        onboarding: {
          primaryGoal: user.onboarding?.primaryGoal,
          communicationGoals: user.onboarding?.communicationGoals,
          challengingSituations: user.onboarding?.challengingSituations,
          comfortLevel: user.onboarding?.comfortLevel,
          narrativeCompetencies: user.onboarding?.narrativeCompetencies,
        },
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
      "fontSize",
      "highContrast",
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
      "narrativeCompetencies",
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
        $unset: {
          personalityProfileGeneratedAt: "",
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

// ========================
// PERSONALITY SUMMARY
// ========================

const SUMMARY_CACHE_DAYS = 7;

async function buildPersonalitySummary(user: any): Promise<string> {
  const conversationCount = await Conversation.countDocuments({
    userId: user._id,
  });
  const recentConversations = await Conversation.find({ userId: user._id })
    .sort({ createdAt: -1 })
    .limit(5)
    .select("context rating status")
    .lean();

  const onboarding = user.onboarding || {};
  const profile = user.profile || {};

  const prompt = `You are a communication coach. Based on the following user data, generate a concise 2-3 sentence personality and communication style summary. Be encouraging and insightful.

User profile:
- Name: ${user.name}
- Display name: ${profile.displayName || "not set"}
- Bio: ${profile.bio || "not provided"}

Onboarding data:
- Profession: ${onboarding.profession || "not specified"}
- Role: ${onboarding.role || "not specified"}
- Industry: ${onboarding.industry || "not specified"}
- Years of experience: ${onboarding.yearsExperience ?? "not specified"}
- Primary goal: ${onboarding.primaryGoal || "not specified"}
- Communication goals: ${(onboarding.communicationGoals || []).join(", ") || "none"}
- Challenging situations: ${(onboarding.challengingSituations || []).join(", ") || "none"}
- Comfort level (1-5): ${onboarding.comfortLevel ?? "not set"}
- Prior experience: ${onboarding.priorExperience || "not specified"}
- Narrative competencies self-rating (1-5, 0=unset):
  - Choice and Agency: ${onboarding.narrativeCompetencies?.choiceAgency ?? 0}
  - Social Context: ${onboarding.narrativeCompetencies?.socialContext ?? 0}
  - Self-Event Connections: ${onboarding.narrativeCompetencies?.selfEventConnections ?? 0}
  - Non-Linear Life Pathways: ${onboarding.narrativeCompetencies?.nonLinearPathways ?? 0}
  - Narrative Development: ${onboarding.narrativeCompetencies?.narrativeDevelopment ?? 0}

Activity:
- Total conversations: ${conversationCount}
- Recent conversations: ${recentConversations.map((c: any) => `${c.context?.reason || "general"} (rating: ${c.rating ?? "unrated"})`).join("; ") || "none yet"}

Return ONLY the summary text, no JSON, no markdown, no labels.`;

  const completion = await getOpenAIClient().chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
    max_tokens: 300,
  });

  return completion.choices[0].message.content?.trim() || "Unable to generate summary.";
}

// @desc    Get AI-generated personality summary (cached for 7 days)
// @route   GET /api/user/personality-summary
// @access  Private
export const getPersonalitySummary = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const cacheExpired =
      !user.personalitySummary ||
      !user.personalitySummaryGeneratedAt ||
      Date.now() - user.personalitySummaryGeneratedAt.getTime() >
        SUMMARY_CACHE_DAYS * 24 * 60 * 60 * 1000;

    if (cacheExpired) {
      const summary = await buildPersonalitySummary(user);
      user.personalitySummary = summary;
      user.personalitySummaryGeneratedAt = new Date();
      await user.save();
    }

    res.status(200).json({
      success: true,
      data: {
        summary: user.personalitySummary,
        generatedAt: user.personalitySummaryGeneratedAt,
      },
    });
  } catch (error: any) {
    console.error("Get personality summary error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating personality summary",
      error: error.message,
    });
  }
};

// @desc    Force-refresh personality summary
// @route   POST /api/user/personality-summary/refresh
// @access  Private
export const refreshPersonalitySummary = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const summary = await buildPersonalitySummary(user);
    user.personalitySummary = summary;
    user.personalitySummaryGeneratedAt = new Date();
    await user.save();

    res.status(200).json({
      success: true,
      data: {
        summary: user.personalitySummary,
        generatedAt: user.personalitySummaryGeneratedAt,
      },
    });
  } catch (error: any) {
    console.error("Refresh personality summary error:", error);
    res.status(500).json({
      success: false,
      message: "Error refreshing personality summary",
      error: error.message,
    });
  }
};

// ========================
// STRUCTURED PERSONALITY PROFILE
// ========================

const PROFILE_STALE_DAYS = 7;
const PROFILE_EVIDENCE_DELTA = 3;

async function countUserEvidence(userId: any): Promise<number> {
  const convs = await Conversation.find({
    userId,
    status: { $in: ["inactive", "completed", "archived"] },
  })
    .select("messages")
    .lean();
  return convs.reduce(
    (sum, c: any) =>
      sum + (c.messages || []).filter((m: any) => m.role === "user").length,
    0
  );
}

function serializeProfile(user: any) {
  if (!user.personalityProfile) return null;
  const p = user.personalityProfile;
  return {
    dimensions: p.dimensions,
    strengths: p.strengths,
    growthAreas: p.growthAreas,
    confidence: p.confidence,
    evidenceCount: p.evidenceCount,
    summary: p.summary,
    generatedAt: p.generatedAt,
  };
}

// @desc    Get structured personality profile
// @route   GET /api/user/personality-profile
// @access  Private
export const getPersonalityProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const generatedAt = user.personalityProfileGeneratedAt;
    const existingEvidence = user.personalityEvidenceCount ?? 0;
    const currentEvidence = await countUserEvidence(req.user._id);

    const hasProfile = !!user.personalityProfile;
    const isStale =
      !generatedAt ||
      Date.now() - generatedAt.getTime() > PROFILE_STALE_DAYS * 24 * 60 * 60 * 1000;
    const hasNewEvidence = currentEvidence - existingEvidence > PROFILE_EVIDENCE_DELTA;

    if (!hasProfile) {
      try {
        await computePersonalityProfile(req.user._id);
        const fresh = await User.findById(req.user._id);
        res.status(200).json({
          success: true,
          profile: fresh ? serializeProfile(fresh) : null,
        });
        return;
      } catch (err: any) {
        console.error("Personality profile compute error:", err);
        res.status(200).json({ success: true, profile: null });
        return;
      }
    }

    if (isStale || hasNewEvidence) {
      computePersonalityProfile(req.user._id).catch((err) =>
        console.error("Background personality profile recompute error:", err)
      );
    }

    res.status(200).json({
      success: true,
      profile: serializeProfile(user),
    });
  } catch (error: any) {
    console.error("Get personality profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching personality profile",
      error: error.message,
    });
  }
};

// @desc    Force-refresh structured personality profile
// @route   POST /api/user/personality-profile/refresh
// @access  Private
export const refreshPersonalityProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    await computePersonalityProfile(req.user._id);
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.status(200).json({
      success: true,
      profile: serializeProfile(user),
    });
  } catch (error: any) {
    console.error("Refresh personality profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error refreshing personality profile",
      error: error.message,
    });
  }
};
