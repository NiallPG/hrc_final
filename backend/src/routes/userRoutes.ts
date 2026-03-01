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
} from "../controllers/userController";
import { protect } from "../middleware/auth";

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

export default router;
