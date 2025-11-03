import OpenAI from "openai";
import { IContext, IMessage } from "../models/Conversation";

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

/**
 * Generate AI suggestions for what the user can say next
 */
export const generateUserSuggestions = async (
  context: IContext,
  conversationHistory: IMessage[],
  count: number = 5
): Promise<SuggestionResponse> => {
  try {
    // Build context string
    const contextString = buildContextString(context);

    // Build conversation history string
    const historyString = buildHistoryString(conversationHistory);

    const prompt = `You are helping someone practice a conversation.

Context:
${contextString}

${
  historyString
    ? `Conversation so far:\n${historyString}\n`
    : "This is the start of the conversation.\n"
}

Generate ${count} different response options for what the user could say next. Each option should:
- Be natural and conversational
- Align with the user's goal: ${
      context.goal || "having a productive conversation"
    }
- Be appropriate for the context and relationship
- Have a distinct tone/approach that varies significantly from the others

Use these tones (pick ${count} different ones):
- Professional: Formal, business-appropriate language
- Friendly: Warm, personable, builds rapport
- Direct: Clear, straightforward, gets to the point
- Diplomatic: Tactful, careful, considers feelings
- Assertive: Confident, stands ground while respectful
- Empathetic: Shows understanding and emotional awareness
- Casual: Relaxed, informal tone
- Analytical: Logical, fact-based approach

Return ONLY a JSON object with this format:
{
  "suggestions": [
    {
      "text": "the actual message text",
      "tone": "Professional",
      "description": "Brief 3-5 word description of this approach"
    }
  ]
}`;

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
    const contextString = buildContextString(context);
    const historyString = buildHistoryString(conversationHistory);

    const prompt = `You are a communication coach helping someone practice a conversation.

Context:
${contextString}

${historyString ? `Conversation so far:\n${historyString}\n` : ""}

The user wants to say: "${customMessage}"

Provide:
1. Brief constructive feedback (2-3 sentences) on their message - what's good and what could be improved
2. 3 improved variations of their message that maintain their intent but are more effective, each with a different tone

Return ONLY a JSON object with this format:
{
  "feedback": "your feedback here",
  "improvedSuggestions": [
    {
      "text": "improved message text",
      "tone": "Professional",
      "description": "Brief 3-5 word description"
    }
  ]
}`;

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
    const contextString = buildContextString(context);
    const historyString = buildHistoryString(conversationHistory);

    const prompt = `You are simulating a conversation partner in a practice conversation scenario.

Context:
${contextString}

Conversation so far:
${historyString}

You are playing the role of: ${context.person || "the other person"} ${
      context.personRole ? `(${context.personRole})` : ""
    }

Generate a realistic response from this person. The response should:
- Be natural and believable for this person and situation
- React appropriately to what the user just said
- Stay in character based on the context
- Be conversational (not too long, 1-3 sentences typically)
- Move the conversation forward

Return ONLY a JSON object with this format:
{
  "response": "the other person's response here"
}`;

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
 * Helper function to build context string
 */
function buildContextString(context: IContext): string {
  const parts = [];

  if (context.place) parts.push(`Place: ${context.place}`);
  if (context.person) parts.push(`Person: ${context.person}`);
  if (context.personRole) parts.push(`Their role: ${context.personRole}`);
  if (context.reason) parts.push(`Reason for conversation: ${context.reason}`);
  if (context.goal) parts.push(`Your goal: ${context.goal}`);
  if (context.additionalInfo)
    parts.push(`Additional info: ${context.additionalInfo}`);

  return parts.join("\n");
}

/**
 * Helper function to build conversation history string
 */
function buildHistoryString(messages: IMessage[]): string {
  if (!messages || messages.length === 0) return "";

  return messages
    .map((msg) => {
      const speaker = msg.role === "user" ? "You" : "Them";
      return `${speaker}: ${msg.content}`;
    })
    .join("\n");
}
