import { Router } from "express";
import {
  createConversation,
  startConversation,
  submitUserResponse,
  getCustomMessageFeedback,
  getUserConversations,
  getConversationById,
  deleteConversation,
  completeConversation,
} from "../controllers/conversationController";
import { protect } from "../middleware/auth";

const router = Router();

// All routes require authentication
router.use(protect);

// Create a new conversation
router.post("/", createConversation);

// Get all user's conversations
router.get("/", getUserConversations);

// Get a specific conversation
router.get("/:id", getConversationById);

// Start a conversation (activates it and gets initial suggestions)
router.post("/:id/start", startConversation);

// Submit user's response and get AI reply
router.post("/:id/respond", submitUserResponse);

// Get feedback on a custom message
router.post("/:id/feedback", getCustomMessageFeedback);

// Mark conversation as completed
router.patch("/:id/complete", completeConversation);

// Delete a conversation
router.delete("/:id", deleteConversation);

export default router;
