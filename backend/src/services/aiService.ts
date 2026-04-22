/**
 * AI SERVICE - Leadership Storytelling Framework Integration
 * ===========================================================
 * This service implements the three Leadership Storytelling Frameworks:
 *
 * 1. PEAK STORYTELLING: Past-Current-Future temporal layers + Leadership Archetypes
 * 2. STORYTELLING FLOW PROCESS: Consciousness → Execution → Feedback loops
 * 3. BEHAVIOR-OVER-TIME: 5-stage developmental progression (Intention → Cultural Consciousness)
 *
 * Framework is applied to:
 * - User Suggestions (archetype-based with P-C-F integration)
 * - Feedback Analysis (storytelling effectiveness assessment)
 * - Conversation Analysis (comprehensive framework evaluation + developmental stage)
 *
 * Exception: Role-play responses remain realistic and framework-independent
 */

import OpenAI from "openai";
import { IContext, IMessage } from "../models/Conversation";
import {
  getUserSuggestionsPrompt,
  getFeedbackPrompt,
  getOtherPersonResponsePrompt,
  getConversationAnalysisPrompt,
  getConversationComparisonPrompt,
  getScenarioExtractionPrompt,
} from "./prompts";
import type { CoachingContext } from "./vectorService";

/**
 * Thrown when the AI returns content that cannot be parsed as the expected JSON.
 * Controllers should map this to a 422 Unprocessable Entity response.
 */
export class AIResponseParseError extends Error {
  status = 422;
  constructor(where: string, cause?: unknown) {
    const detail = cause instanceof Error ? `: ${cause.message}` : "";
    super(`AI returned unparseable response in ${where}${detail}`);
    this.name = "AIResponseParseError";
  }
}

function parseAIJson<T>(response: string, where: string): T {
  try {
    return JSON.parse(response) as T;
  } catch (err) {
    throw new AIResponseParseError(where, err);
  }
}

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
  archetype: string; // Leadership archetype (Caregiver, Hero, Sage, etc.)
  description: string;
  framework?: string; // Named technique grounding the suggestion (e.g. "SBI", "BATNA", "Open-ended question")
  rationale?: string; // One-sentence "why this works" explanation surfaced in the UI
  storytellingLayer?: string; // How it integrates P-C-F layers
}

interface SuggestionResponse {
  suggestions: SuggestionItem[];
}

interface ImprovedSuggestionItem {
  text: string;
  archetype: string;
  description: string;
  storytellingImprovement?: string;
}

interface FeedbackResponse {
  feedback: string;
  improvedSuggestions: ImprovedSuggestionItem[];
}

interface OtherPersonResponse {
  response: string;
}

interface KeyMoment {
  moment: string;
  analysis: string;
  frameworkInsight?: string; // Which framework principle this illustrates
  impact: "positive" | "negative";
}

interface ScoredMetric {
  score: number;
  label?: string;
  analysis: string;
  primaryArchetype?: string; // Only for archetypeAlignment
}

interface ConversationAnalysisResponse {
  overallScore: number;
  developmentalStage: {
    stage: number; // 1-5
    name: string;
    description: string;
  };
  summary: string;
  storytellingEffectiveness: {
    temporalIntegration: ScoredMetric;
    archetypeAlignment: ScoredMetric;
    narrativeClarity: ScoredMetric;
    audienceAdaptation: ScoredMetric;
  };
  strengths: string[];
  areasForImprovement: string[];
  communicationPatterns: {
    narrativeArchetype: ScoredMetric;
    temporalBalance: ScoredMetric;
    dialogicalQuality: ScoredMetric;
    intentionalityLevel: ScoredMetric;
  };
  goalAchievement: {
    rating: number;
    analysis: string;
  };
  keyMoments: KeyMoment[];
  developmentPathway: {
    currentCapabilities: string;
    nextStageGoals: string;
    practiceRecommendations: string[];
  };
  frameworkScores: {
    peakStorytelling: number;
    flowProcess: number;
    behaviorOverTime: number;
  };
}

/**
 * Generate AI suggestions for what the user can say next
 * Uses Peak Storytelling Framework with leadership archetypes and P-C-F temporal layers
 */
export const generateUserSuggestions = async (
  context: IContext,
  conversationHistory: IMessage[],
  count: number = 5,
  userBackground: string = "",
  ragContext?: CoachingContext | null
): Promise<SuggestionResponse> => {
  try {
    const prompt =
      getUserSuggestionsPrompt(context, conversationHistory, count, ragContext) +
      userBackground;

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.9, // High temperature for creative archetype variations
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    return parseAIJson<SuggestionResponse>(response, "generateUserSuggestions");
  } catch (error: any) {
    console.error("Error generating user suggestions:", error);
    if (error instanceof AIResponseParseError) throw error;
    throw new Error(`Failed to generate suggestions: ${error.message}`);
  }
};

/**
 * Generate feedback on user's custom message and provide improved suggestions
 * Analyzes through Storytelling Flow Process and Peak Framework
 */
export const generateFeedbackOnCustomMessage = async (
  context: IContext,
  conversationHistory: IMessage[],
  customMessage: string,
  userBackground: string = "",
  ragContext?: CoachingContext | null
): Promise<FeedbackResponse> => {
  try {
    const prompt =
      getFeedbackPrompt(
        context,
        conversationHistory,
        customMessage,
        ragContext
      ) + userBackground;

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7, // Balanced for analytical feedback + creative alternatives
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    return parseAIJson<FeedbackResponse>(response, "generateFeedbackOnCustomMessage");
  } catch (error: any) {
    console.error("Error generating feedback:", error);
    if (error instanceof AIResponseParseError) throw error;
    throw new Error(`Failed to generate feedback: ${error.message}`);
  }
};

/**
 * Generate the other person's response based on what the user said
 * NOTE: This does NOT use the storytelling framework - responses are realistic,
 * varied, and context-based to simulate real human conversation patterns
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
      temperature: 0.8, // High variability for unpredictable, realistic responses
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    return parseAIJson<OtherPersonResponse>(response, "generateOtherPersonResponse");
  } catch (error: any) {
    console.error("Error generating other person response:", error);
    if (error instanceof AIResponseParseError) throw error;
    throw new Error(`Failed to generate response: ${error.message}`);
  }
};

interface ConversationComparisonResponse {
  scenarioSimilarity: {
    score: number;
    analysis: string;
  };
  overallProgress: {
    direction: "improved" | "maintained" | "mixed" | "regressed";
    summary: string;
    scoreChange: {
      conversationA: number;
      conversationB: number;
      delta: number;
    };
  };
  frameworkComparison: {
    peakStorytelling: {
      scoreA: number;
      scoreB: number;
      delta: number;
      analysis: string;
    };
    flowProcess: {
      scoreA: number;
      scoreB: number;
      delta: number;
      analysis: string;
    };
    behaviorOverTime: {
      scoreA: number;
      scoreB: number;
      delta: number;
      analysis: string;
    };
  };
  dimensionalProgress: {
    temporalIntegration: { scoreA: number; scoreB: number; insight: string };
    archetypeUsage: { scoreA: number; scoreB: number; insight: string };
    audienceAwareness: { scoreA: number; scoreB: number; insight: string };
    dialogicalQuality: { scoreA: number; scoreB: number; insight: string };
  };
  developmentalStages: {
    stageA: { stage: number; name: string };
    stageB: { stage: number; name: string };
    progression: string;
  };
  keyImprovements: string[];
  persistentChallenges: string[];
  newCapabilities: string[];
  notableShifts: Array<{
    area: string;
    from: string;
    to: string;
    significance: string;
  }>;
  recommendations: {
    immediateActions: string[];
    longerTermGoals: string[];
    suggestedScenario: string;
  };
}

/**
 * Analyze a complete conversation and provide structured feedback
 * Uses all three frameworks: Peak Storytelling, Flow Process, and Behavior-Over-Time
 */
export const generateConversationAnalysis = async (
  context: IContext,
  conversationHistory: IMessage[],
  userBackground: string = "",
  ragContext?: CoachingContext | null
): Promise<ConversationAnalysisResponse> => {
  try {
    const prompt =
      getConversationAnalysisPrompt(
        context,
        conversationHistory,
        ragContext
      ) + userBackground;

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7, // Balanced for comprehensive analytical feedback
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    return parseAIJson<ConversationAnalysisResponse>(
      response,
      "generateConversationAnalysis"
    );
  } catch (error: any) {
    console.error("Error generating conversation analysis:", error);
    if (error instanceof AIResponseParseError) throw error;
    throw new Error(`Failed to generate analysis: ${error.message}`);
  }
};

export interface ExtractedScenario {
  title: string;
  place: string;
  person: string;
  personRole: string;
  reason: string;
  goal: string;
  additionalInfo: string;
}

/**
 * Extract structured scenario context from a plain-language user description.
 * Used by the Quick Setup flow — gpt-4o-mini extracts IContext fields + a title.
 */
export const extractScenarioContext = async (
  description: string
): Promise<ExtractedScenario> => {
  try {
    const prompt = getScenarioExtractionPrompt(description);

    const completion = await getOpenAIClient().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2, // Low temperature — we want consistent, accurate extraction
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error("No response from OpenAI");
    }

    return parseAIJson<ExtractedScenario>(response, "extractScenarioContext");
  } catch (error: any) {
    console.error("Error extracting scenario context:", error);
    if (error instanceof AIResponseParseError) throw error;
    throw new Error(`Failed to extract scenario context: ${error.message}`);
  }
};

/**
 * Compare two conversations to show progress on similar scenarios
 * Uses all three frameworks to evaluate growth between conversations
 */
export const generateConversationComparison = async (
  contextA: IContext,
  messagesA: IMessage[],
  titleA: string,
  dateA: string,
  contextB: IContext,
  messagesB: IMessage[],
  titleB: string,
  dateB: string,
  userBackground: string = "",
  ragContext?: CoachingContext | null
): Promise<ConversationComparisonResponse> => {
  try {
    const prompt =
      getConversationComparisonPrompt(
        contextA,
        messagesA,
        titleA,
        dateA,
        contextB,
        messagesB,
        titleB,
        dateB,
        ragContext
      ) + userBackground;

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

    return parseAIJson<ConversationComparisonResponse>(
      response,
      "generateConversationComparison"
    );
  } catch (error: any) {
    console.error("Error generating conversation comparison:", error);
    if (error instanceof AIResponseParseError) throw error;
    throw new Error(`Failed to generate comparison: ${error.message}`);
  }
};
