import { Request, Response } from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation";
import { computePersonalityProfile } from "../services/psychometricService";
import {
  generateUserSuggestions,
  generateFeedbackOnCustomMessage,
  generateOtherPersonResponse,
  generateConversationAnalysis,
  generateConversationComparison,
  extractScenarioContext,
  AIResponseParseError,
} from "../services/aiService";
import {
  indexConversation,
  removeConversationFromIndex,
  findSimilarConversations,
  getCoachingContext,
  isPineconeConfigured,
  toSearchableText,
} from "../services/vectorService";
import {
  buildUserBackgroundString,
  buildHistoryString,
} from "../services/prompts";

/** Detect OpenAI quota/rate-limit (429) and return user-friendly response. */
function handleOpenAIError(res: Response, error: any, fallbackMessage: string) {
  if (error instanceof AIResponseParseError) {
    res.status(422).json({
      success: false,
      message: "AI returned an unexpected response. Please try again.",
      error: error.message,
    });
    return;
  }
  const isQuota = error?.status === 429 || error?.code === "insufficient_quota";
  const message = isQuota
    ? "AI service is temporarily unavailable. Your OpenAI account has no remaining quota — add billing at platform.openai.com or try again later."
    : fallbackMessage;
  res.status(isQuota ? 503 : 500).json({
    success: false,
    message,
    error: error?.message ?? String(error),
  });
}

export const MAX_MESSAGE_LENGTH = 5000;

export function isValidObjectId(id: unknown): boolean {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

/** Validate that context is an object with a non-empty reason or goal. */
export function isValidContext(context: any): boolean {
  if (!context || typeof context !== "object" || Array.isArray(context)) return false;
  const reason = typeof context.reason === "string" ? context.reason.trim() : "";
  const goal = typeof context.goal === "string" ? context.goal.trim() : "";
  return reason.length > 0 || goal.length > 0;
}

/** Validate a user-submitted message string. */
export function validateMessageInput(message: unknown):
  | { valid: true; value: string }
  | { valid: false; status: number; message: string } {
  if (typeof message !== "string" || message.trim().length === 0) {
    return { valid: false, status: 400, message: "Message is required" };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      valid: false,
      status: 400,
      message: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters`,
    };
  }
  return { valid: true, value: message };
}

/**
 * @route   POST /api/conversations/extract-context
 * @desc    Extract structured scenario fields from a plain-language description.
 *          Used by the Quick Setup flow in the scenario creation modal.
 * @access  Private
 */
export const extractContext = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { description } = req.body;

    if (!description || typeof description !== "string" || !description.trim()) {
      res.status(400).json({
        success: false,
        message: "A non-empty description is required",
      });
      return;
    }

    if (description.length > 2000) {
      res.status(400).json({
        success: false,
        message: "Description must be 2000 characters or fewer",
      });
      return;
    }

    const extracted = await extractScenarioContext(description.trim());

    res.status(200).json({
      success: true,
      data: extracted,
    });
  } catch (error: any) {
    console.error("Error extracting context:", error?.message ?? error);
    handleOpenAIError(res, error, "Failed to extract scenario context");
  }
};

/**
 * @route   POST /api/conversations
 * @desc    Create a new conversation with context
 * @access  Private
 */
export const createConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { title, context } = req.body;

    // Validate required fields
    if (!title || typeof title !== "string" || !context) {
      res.status(400).json({
        success: false,
        message: "Title and context are required",
      });
      return;
    }

    if (!isValidContext(context)) {
      res.status(400).json({
        success: false,
        message: "Context must include a non-empty 'reason' or 'goal'",
      });
      return;
    }

    // Create conversation
    const conversation = await Conversation.create({
      userId: req.user._id,
      title,
      context,
      status: "draft",
      messages: [],
    });

    // Index in Pinecone for semantic search (fire-and-forget)
    if (isPineconeConfigured()) {
      indexConversation(
        String(req.user._id),
        String(conversation._id),
        conversation.title,
        conversation.context
      ).catch((err) => console.error("Pinecone index error:", err));
    }

    res.status(201).json({
      success: true,
      data: conversation,
    });
  } catch (error: any) {
    console.error("Error creating conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create conversation",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/conversations/:id/start
 * @desc    Activate a draft conversation. Suggestions are fetched separately
 *          via POST /:id/next-suggestions so the client can show the
 *          conversation screen immediately and stream suggestions in.
 * @access  Private
 */
export const startConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    // Idempotent activation: only flip draft → active.
    if (conversation.status === "draft") {
      conversation.status = "active";
      await conversation.save();
    }

    res.status(200).json({
      success: true,
      data: { conversation },
    });
  } catch (error: any) {
    console.error("Error starting conversation:", error?.message ?? error);
    res.status(500).json({
      success: false,
      message: "Failed to start conversation",
      error: error?.message ?? String(error),
    });
  }
};

/**
 * @route   POST /api/conversations/:id/next-suggestions
 * @desc    Generate the user's next-turn suggestions for the current
 *          conversation state (RAG + LLM). Split out from /start and /respond
 *          so the AI's reply can render before suggestions are ready.
 * @access  Private
 */
export const getNextSuggestions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation id",
      });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    const userBackground = buildUserBackgroundString(
      req.user?.onboarding,
      req.user?.settings,
      req.user?.personalityProfile
    );
    const suggestionsCount = req.user?.settings?.suggestionsCount || 4;

    // Build RAG query from title + context, plus the last few turns if present.
    const lastExchange = conversation.messages.length > 0
      ? conversation.messages.slice(-4).map((m) => m.content).join(" ")
      : "";
    const ragQuery = `${conversation.title} ${lastExchange} ${toSearchableText(
      conversation.title,
      conversation.context
    )}`.trim();

    const ragContext = await getCoachingContext(ragQuery, String(req.user._id));

    const suggestions = await generateUserSuggestions(
      conversation.context,
      conversation.messages,
      suggestionsCount,
      userBackground,
      ragContext
    );

    res.status(200).json({
      success: true,
      data: { suggestions: suggestions.suggestions },
    });
  } catch (error: any) {
    console.error("Error generating next suggestions:", error?.message ?? error);
    if (error?.response?.data) console.error("OpenAI response:", error.response.data);
    handleOpenAIError(res, error, "Failed to generate suggestions");
  }
};

/**
 * @route   POST /api/conversations/:id/respond
 * @desc    User selects a response and gets AI's reply
 * @access  Private
 */
export const submitUserResponse = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { message, isCustomMessage = false } = req.body;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation id",
      });
      return;
    }

    const messageCheck = validateMessageInput(message);
    if (!messageCheck.valid) {
      res.status(messageCheck.status).json({
        success: false,
        message: messageCheck.message,
      });
      return;
    }

    // Find conversation
    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    // Add user's message to conversation
    conversation.messages.push({
      role: "user",
      content: messageCheck.value,
      isCustomMessage,
      timestamp: new Date(),
    });

    // Generate other person's response — this is the only blocking call
    // the user is waiting on. RAG + next-suggestions now happen via a
    // separate POST /:id/next-suggestions request fired by the client
    // after this returns, so the AI message can render immediately.
    const otherPersonResponse = await generateOtherPersonResponse(
      conversation.context,
      conversation.messages
    );

    // Add other person's response to conversation
    conversation.messages.push({
      role: "other",
      content: otherPersonResponse.response,
      timestamp: new Date(),
    });

    await conversation.save();

    res.status(200).json({
      success: true,
      data: {
        conversation,
        otherPersonResponse: otherPersonResponse.response,
      },
    });
  } catch (error: any) {
    console.error("Error submitting user response:", error?.message ?? error);
    if (error?.response?.data) console.error("OpenAI response:", error.response.data);
    handleOpenAIError(res, error, "Failed to submit response");
  }
};

/**
 * @route   POST /api/conversations/:id/feedback
 * @desc    Get feedback on a custom message
 * @access  Private
 */
export const getCustomMessageFeedback = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation id",
      });
      return;
    }

    const messageCheck = validateMessageInput(message);
    if (!messageCheck.valid) {
      res.status(messageCheck.status).json({
        success: false,
        message: messageCheck.message,
      });
      return;
    }

    // Find conversation
    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    // Generate feedback with personalized context
    const userBackground = buildUserBackgroundString(
      req.user?.onboarding,
      req.user?.settings,
      req.user?.personalityProfile
    );

    // RAG: use custom message + context for strategy retrieval
    const ragQuery = `${message} ${toSearchableText(conversation.title, conversation.context)}`;
    const ragContext = await getCoachingContext(ragQuery, String(req.user._id));

    const feedbackResponse = await generateFeedbackOnCustomMessage(
      conversation.context,
      conversation.messages,
      message,
      userBackground,
      ragContext
    );

    res.status(200).json({
      success: true,
      data: {
        originalMessage: message,
        feedback: feedbackResponse.feedback,
        improvedSuggestions: feedbackResponse.improvedSuggestions,
      },
    });
  } catch (error: any) {
    console.error("Error getting feedback:", error);
    handleOpenAIError(res, error, "Failed to generate feedback");
  }
};

/**
 * @route   GET /api/conversations/similar?q=...
 * @desc    Find conversations similar to the query (Pinecone semantic search)
 * @access  Private
 */
export const getSimilarConversations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const q = (req.query.q as string)?.trim();
    const topK = Math.min(Math.max(1, parseInt(String(req.query.topK || "5"), 10) || 5), 20);

    if (!q) {
      res.status(400).json({
        success: false,
        message: "Query parameter 'q' is required",
      });
      return;
    }

    if (!isPineconeConfigured()) {
      res.status(503).json({
        success: false,
        message: "Semantic search is not configured (PINECONE_API_KEY not set)",
      });
      return;
    }

    const matches = await findSimilarConversations(String(req.user._id), q, topK);

    res.status(200).json({
      success: true,
      data: matches,
    });
  } catch (error: any) {
    console.error("Error finding similar conversations:", error);
    res.status(500).json({
      success: false,
      message: "Failed to search conversations",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/conversations
 * @desc    Get all conversations for the logged-in user
 * @access  Private
 */
export const getUserConversations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const conversations = await Conversation.find({
      userId: req.user._id,
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: conversations.length,
      data: conversations,
    });
  } catch (error: any) {
    console.error("Error getting conversations:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/conversations/:id
 * @desc    Get a single conversation by ID
 * @access  Private
 */
export const getConversationById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation id",
      });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error: any) {
    console.error("Error getting conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversation",
      error: error.message,
    });
  }
};

/**
 * @route   DELETE /api/conversations/:id
 * @desc    Delete a conversation
 * @access  Private
 */
export const deleteConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation id",
      });
      return;
    }

    const conversation = await Conversation.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    if (isPineconeConfigured()) {
      removeConversationFromIndex(String(req.user._id), String(conversation._id)).catch(
        (err) => console.error("Pinecone delete error:", err)
      );
    }

    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete conversation",
      error: error.message,
    });
  }
};

/**
 * @route   PATCH /api/conversations/:id/complete
 * @desc    Mark a conversation as completed
 * @access  Private
 */
export const completeConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    conversation.status = "completed";
    await conversation.save();

    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error: any) {
    console.error("Error completing conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to complete conversation",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/conversations/:id/analyze
 * @desc    Analyze a complete conversation and get structured AI feedback
 * @access  Private
 */
export const analyzeConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid conversation id",
      });
      return;
    }

    // Find conversation
    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    // Check if conversation has messages
    if (!conversation.messages || conversation.messages.length === 0) {
      res.status(400).json({
        success: false,
        message: "Cannot analyze an empty conversation",
      });
      return;
    }

    // Generate comprehensive analysis with personalized context
    const userBackground = buildUserBackgroundString(
      req.user?.onboarding,
      req.user?.settings,
      req.user?.personalityProfile
    );

    // RAG: use full conversation + context for strategy retrieval
    const historyStr = buildHistoryString(conversation.messages);
    const ragQuery = `${conversation.title} ${historyStr} ${toSearchableText(conversation.title, conversation.context)}`;
    const ragContext = await getCoachingContext(ragQuery, String(req.user._id));

    const analysis = await generateConversationAnalysis(
      conversation.context,
      conversation.messages,
      userBackground,
      ragContext
    );

    // Fire-and-forget: recompute personality profile after a successful analysis
    computePersonalityProfile(req.user._id).catch((err) =>
      console.error("Post-analysis personality profile compute error:", err)
    );

    res.status(200).json({
      success: true,
      data: {
        conversationId: conversation._id,
        conversationTitle: conversation.title,
        messageCount: conversation.messages.length,
        analysis,
      },
    });
  } catch (error: any) {
    console.error("Error analyzing conversation:", error);
    handleOpenAIError(res, error, "Failed to analyze conversation");
  }
};

/**
 * @route   PATCH /api/conversations/:id/end
 * @desc    End a conversation and mark it as inactive
 * @access  Private
 */
export const endConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    conversation.status = "inactive";
    await conversation.save();

    res.status(200).json({
      success: true,
      message: "Conversation marked as inactive",
      data: conversation,
    });
  } catch (error: any) {
    console.error("Error ending conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to end conversation",
      error: error.message,
    });
  }
};

/**
 * @route   PATCH /api/conversations/:id/notes
 * @desc    Add or update notes for an inactive conversation
 * @access  Private
 */
export const addConversationNotes = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    if (!notes) {
      res.status(400).json({
        success: false,
        message: "Notes are required",
      });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    // Check if conversation is inactive
    if (conversation.status !== "inactive") {
      res.status(400).json({
        success: false,
        message: "Notes can only be added to inactive conversations",
      });
      return;
    }

    conversation.notes = notes;
    await conversation.save();

    res.status(200).json({
      success: true,
      message: "Notes added successfully",
      data: conversation,
    });
  } catch (error: any) {
    console.error("Error adding notes:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add notes",
      error: error.message,
    });
  }
};

/**
 * @route   PATCH /api/conversations/:id/rating
 * @desc    Add or update rating for an inactive conversation
 * @access  Private
 */
export const addConversationRating = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!conversation) {
      res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
      return;
    }

    // Check if conversation is inactive
    if (conversation.status !== "inactive") {
      res.status(400).json({
        success: false,
        message: "Rating can only be added to inactive conversations",
      });
      return;
    }

    conversation.rating = rating;
    await conversation.save();

    res.status(200).json({
      success: true,
      message: "Rating added successfully",
      data: conversation,
    });
  } catch (error: any) {
    console.error("Error adding rating:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add rating",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/conversations/compare
 * @desc    Compare two conversations to show progress
 * @access  Private
 */
export const compareConversations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { conversationIdA, conversationIdB } = req.body;

    if (!conversationIdA || !conversationIdB) {
      res.status(400).json({
        success: false,
        message: "Two conversation IDs are required (conversationIdA and conversationIdB)",
      });
      return;
    }

    if (conversationIdA === conversationIdB) {
      res.status(400).json({
        success: false,
        message: "Cannot compare a conversation with itself",
      });
      return;
    }

    // Find both conversations
    const [conversationA, conversationB] = await Promise.all([
      Conversation.findOne({ _id: conversationIdA, userId: req.user._id }),
      Conversation.findOne({ _id: conversationIdB, userId: req.user._id }),
    ]);

    if (!conversationA) {
      res.status(404).json({
        success: false,
        message: "First conversation not found",
      });
      return;
    }

    if (!conversationB) {
      res.status(404).json({
        success: false,
        message: "Second conversation not found",
      });
      return;
    }

    // Check both have messages
    if (!conversationA.messages || conversationA.messages.length === 0) {
      res.status(400).json({
        success: false,
        message: "First conversation has no messages to compare",
      });
      return;
    }

    if (!conversationB.messages || conversationB.messages.length === 0) {
      res.status(400).json({
        success: false,
        message: "Second conversation has no messages to compare",
      });
      return;
    }

    // Determine which is earlier (A) and which is later (B) by date
    const dateA = new Date(conversationA.createdAt);
    const dateB = new Date(conversationB.createdAt);

    let earlier, later;
    if (dateA <= dateB) {
      earlier = conversationA;
      later = conversationB;
    } else {
      earlier = conversationB;
      later = conversationA;
    }

    // Generate comparison analysis with personalized context
    const userBackground = buildUserBackgroundString(
      req.user?.onboarding,
      req.user?.settings,
      req.user?.personalityProfile
    );

    // RAG: use both titles + contexts for strategy retrieval
    const ragQuery = `${earlier.title} ${later.title} ${toSearchableText(earlier.title, earlier.context)} ${toSearchableText(later.title, later.context)}`;
    const ragContext = await getCoachingContext(ragQuery, String(req.user._id));

    const comparison = await generateConversationComparison(
      earlier.context,
      earlier.messages,
      earlier.title,
      new Date(earlier.createdAt).toLocaleDateString(),
      later.context,
      later.messages,
      later.title,
      new Date(later.createdAt).toLocaleDateString(),
      userBackground,
      ragContext
    );

    res.status(200).json({
      success: true,
      data: {
        conversationA: {
          id: earlier._id,
          title: earlier.title,
          date: earlier.createdAt,
          messageCount: earlier.messages.length,
          context: earlier.context,
        },
        conversationB: {
          id: later._id,
          title: later.title,
          date: later.createdAt,
          messageCount: later.messages.length,
          context: later.context,
        },
        comparison,
      },
    });
  } catch (error: any) {
    console.error("Error comparing conversations:", error);
    handleOpenAIError(res, error, "Failed to compare conversations");
  }
};
