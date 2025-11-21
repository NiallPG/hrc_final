import OpenAI from "openai";
import { IContext, IMessage } from "../models/Conversation";
import {
  getUserSuggestionsPrompt,
  getFeedbackPrompt,
  getOtherPersonResponsePrompt,
  getConversationAnalysisPrompt,
} from "./prompts";

// Lazy initialization to ensure env vars are loaded
let openai: OpenAI | null = null;

const getOpenAIClient = (): OpenAI => {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is not set in environment variables. Please add it to your .env file."
      );
    }
    openai = new OpenAI({ apiKey });
  }
  return openai;
};

interface SuggestionItem {
  text: string;
  tone: string;
  description: string;
}

interface SuggestionResponse {
  suggestions: SuggestionItem[];
}

interface FeedbackResponse {
  feedback: string;
  improvedSuggestions: SuggestionItem[];
}

interface OtherPersonResponse {
  response: string;
}

interface KeyMoment {
  moment: string;
  analysis: string;
  impact: "positive" | "negative";
}

interface ConversationAnalysisResponse {
  overallScore: number;
  summary: string;
  strengths: string[];
  areasForImprovement: string[];
  communicationPatterns: {
    tone: string;
    clarity: string;
    empathy: string;
    assertiveness: string;
  };
  goalAchievement: {
    rating: number;
    analysis: string;
  };
  keyMoments: KeyMoment[];
  recommendations: string[];
}

/**
 * Generate AI suggestions for what the user can say next
 */
export const generateUserSuggestions = async (
  context: IContext,
  conversationHistory: IMessage[],
  count: number = 5
): Promise<SuggestionResponse> => {
  try {
    const prompt = getUserSuggestionsPrompt(
      context,
      conversationHistory,
      count
    );

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.9,
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response) as SuggestionResponse;
    return parsed;
  } catch (error: any) {
    console.error("Error generating user suggestions:", error);
    throw new Error(`Failed to generate suggestions: ${error.message}`);
  }
};

/**
 * Generate feedback on user's custom message and provide improved suggestions
 */
export const generateFeedbackOnCustomMessage = async (
  context: IContext,
  conversationHistory: IMessage[],
  customMessage: string
): Promise<FeedbackResponse> => {
  try {
    const prompt = getFeedbackPrompt(
      context,
      conversationHistory,
      customMessage
    );

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response) as FeedbackResponse;
    return parsed;
  } catch (error: any) {
    console.error("Error generating feedback:", error);
    throw new Error(`Failed to generate feedback: ${error.message}`);
  }
};

/**
 * Generate the other person's response based on what the user said
 */
export const generateOtherPersonResponse = async (
  context: IContext,
  conversationHistory: IMessage[]
): Promise<OtherPersonResponse> => {
  try {
    const prompt = getOtherPersonResponsePrompt(context, conversationHistory);

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.8,
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response) as OtherPersonResponse;
    return parsed;
  } catch (error: any) {
    console.error("Error generating other person response:", error);
    throw new Error(`Failed to generate response: ${error.message}`);
  }
};

/**
 * Analyze a complete conversation and provide structured feedback
 */
export const generateConversationAnalysis = async (
  context: IContext,
  conversationHistory: IMessage[]
): Promise<ConversationAnalysisResponse> => {
  try {
    const prompt = getConversationAnalysisPrompt(context, conversationHistory);

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    const parsed = JSON.parse(response) as ConversationAnalysisResponse;
    return parsed;
  } catch (error: any) {
    console.error("Error generating conversation analysis:", error);
    throw new Error(`Failed to generate analysis: ${error.message}`);
  }
};
