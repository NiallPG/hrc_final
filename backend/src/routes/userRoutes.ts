import { Router } from "express";
import {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
  getOnboarding,
  updateOnboarding,
  completeOnboarding,
  skipOnboarding,
  getPersonalitySummary,
  refreshPersonalitySummary,
  getPersonalityProfile,
  refreshPersonalityProfile,
} from "../controllers/userController";
import { protect } from "../middleware/auth";
import { personalityProfileRefreshLimiter } from "../middleware/rateLimit";

const router = Router();

// All routes require authentication
router.use(protect);

// Profile
router.get("/profile", getProfile);
router.patch("/profile", updateProfile);

// Settings
router.get("/settings", getSettings);
router.patch("/settings", updateSettings);

// Onboarding
router.get("/onboarding", getOnboarding);
router.patch("/onboarding", updateOnboarding);
router.post("/onboarding/complete", completeOnboarding);
router.post("/onboarding/skip", skipOnboarding);

// Personality summary (legacy string shape)
router.get("/personality-summary", getPersonalitySummary);
router.post("/personality-summary/refresh", refreshPersonalitySummary);

// Structured personality profile
router.get("/personality-profile", getPersonalityProfile);
router.post(
  "/personality-profile/refresh",
  personalityProfileRefreshLimiter,
  refreshPersonalityProfile
);

export default router;
