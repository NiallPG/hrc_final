import { Router } from "express";
import authRoutes from "./authRoutes";
import conversationRoutes from "./conversationRoutes";
import metricsRoutes from "./metricsRoutes";
import userRoutes from "./userRoutes";
import notificationRoutes from "./notificationRoutes";

const router = Router();

// Example route
router.get("/", (req, res) => {
  res.json({
    message: "Welcome to Dialogix API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// Auth routes
router.use("/auth", authRoutes);

// Conversation routes
router.use("/conversations", conversationRoutes);

// Metrics routes
router.use("/metrics", metricsRoutes);

// User routes (profile, settings, onboarding)
router.use("/user", userRoutes);

// Notification routes
router.use("/notifications", notificationRoutes);

export default router;
