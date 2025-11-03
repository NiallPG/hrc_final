import { Request, Response } from "express";
import Conversation from "../models/Conversation";
import {
  generateUserSuggestions,
  generateFeedbackOnCustomMessage,
  generateOtherPersonResponse,
} from "../services/aiService";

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
    if (!title || !context) {
      res.status(400).json({
        success: false,
        message: "Title and context are required",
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
 * @desc    Start a conversation and get initial AI suggestions
 * @access  Private
 */
export const startConversation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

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

    // Update status to active
    conversation.status = "active";
    await conversation.save();

    // Generate initial suggestions
    const suggestions = await generateUserSuggestions(
      conversation.context,
      conversation.messages,
      4 // Include 4 options (3 suggestions + 1 custom option)
    );

    res.status(200).json({
      success: true,
      data: {
        conversation,
        suggestions: suggestions.suggestions,
      },
    });
  } catch (error: any) {
    console.error("Error starting conversation:", error);
    res.status(500).json({
      success: false,
      message: "Failed to start conversation",
      error: error.message,
    });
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

    if (!message) {
      res.status(400).json({
        success: false,
        message: "Message is required",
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
      content: message,
      isCustomMessage,
      timestamp: new Date(),
    });

    // Generate other person's response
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

    // Generate next suggestions for user
    const nextSuggestions = await generateUserSuggestions(
      conversation.context,
      conversation.messages,
      4
    );

    res.status(200).json({
      success: true,
      data: {
        conversation,
        otherPersonResponse: otherPersonResponse.response,
        nextSuggestions: nextSuggestions.suggestions,
      },
    });
  } catch (error: any) {
    console.error("Error submitting user response:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit response",
      error: error.message,
    });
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

    if (!message) {
      res.status(400).json({
        success: false,
        message: "Message is required",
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

    // Generate feedback
    const feedbackResponse = await generateFeedbackOnCustomMessage(
      conversation.context,
      conversation.messages,
      message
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
    res.status(500).json({
      success: false,
      message: "Failed to generate feedback",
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
