import { Router } from "express";
import {
  getOverviewMetrics,
  getActivityMetrics,
  getRatingMetrics,
  getProgressMetrics,
} from "../controllers/metricsController";
import { protect } from "../middleware/auth";

const router = Router();

// All routes require authentication
router.use(protect);

// Get overall performance summary
router.get("/overview", getOverviewMetrics);

// Get activity over time (weekly/monthly)
router.get("/activity", getActivityMetrics);

// Get rating distribution and trends
router.get("/ratings", getRatingMetrics);

// Get progress data (messages per conversation, streaks, status breakdown)
router.get("/progress", getProgressMetrics);

export default router;
