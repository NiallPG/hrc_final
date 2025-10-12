import { Router } from "express";
import { signup, login, getMe, forgotPassword, resetPassword } from "../controllers/authController";
import { protect } from "../middleware";

const router = Router();

// Public routes
router.post("/signup", signup);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected routes
router.get("/me", protect, getMe);

export default router;
