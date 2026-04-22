import { Router } from "express";
import {
  createConversation,
  startConversation,
  submitUserResponse,
  getNextSuggestions,
  getCustomMessageFeedback,
  getUserConversations,
  getConversationById,
  getSimilarConversations,
  deleteConversation,
  completeConversation,
  analyzeConversation,
  endConversation,
  addConversationNotes,
  addConversationRating,
  compareConversations,
  extractContext,
} from "../controllers/conversationController";
import { protect } from "../middleware/auth";
import {
  conversationRespondLimiter,
  conversationAnalyzeLimiter,
} from "../middleware/rateLimit";

const router = Router();

// All routes require authentication
router.use(protect);

// Compare two conversations for progress tracking
router.post("/compare", compareConversations);

// Extract structured context from a plain-language scenario description (Quick Setup)
router.post("/extract-context", extractContext);

// Create a new conversation
router.post("/", createConversation);

// Get similar conversations (semantic search; must be before /:id)
router.get("/similar", getSimilarConversations);

// Get all user's conversations
router.get("/", getUserConversations);

// Get a specific conversation
router.get("/:id", getConversationById);

// Start a conversation (activates it and gets initial suggestions)
router.post("/:id/start", startConversation);

// Submit user's response and get AI reply
router.post("/:id/respond", conversationRespondLimiter, submitUserResponse);

// Get the user's next-turn suggestions for the current conversation state.
// Split out from /start and /respond so suggestions can stream in after the
// AI's reply renders.
router.post("/:id/next-suggestions", getNextSuggestions);

// Get feedback on a custom message
router.post("/:id/feedback", getCustomMessageFeedback);

// Mark conversation as completed
router.patch("/:id/complete", completeConversation);

// End conversation and mark as inactive
router.patch("/:id/end", endConversation);

// Add notes to an inactive conversation
router.patch("/:id/notes", addConversationNotes);

// Add rating to an inactive conversation
router.patch("/:id/rating", addConversationRating);

// Analyze a complete conversation and get structured feedback
router.post("/:id/analyze", conversationAnalyzeLimiter, analyzeConversation);

// Delete a conversation
router.delete("/:id", deleteConversation);

export default router;
