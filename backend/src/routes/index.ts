import { Router } from "express";
import authRoutes from "./authRoutes";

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

export default router;
