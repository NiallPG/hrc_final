import { IContext, IMessage } from "../models/Conversation";

/**
 * Build context string from conversation context
 */
export function buildContextString(context: IContext): string {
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
 * Build conversation history string
 */
export function buildHistoryString(messages: IMessage[]): string {
  if (!messages || messages.length === 0) return "";

  return messages
    .map((msg) => {
      const speaker = msg.role === "user" ? "You" : "Them";
      return `${speaker}: ${msg.content}`;
    })
    .join("\n");
}

/**
 * Generate prompt for user suggestions
 */
export function getUserSuggestionsPrompt(
  context: IContext,
  conversationHistory: IMessage[],
  count: number = 5
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);

  return `You are helping someone practice a conversation.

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
}

/**
 * Generate prompt for feedback on custom message
 */
export function getFeedbackPrompt(
  context: IContext,
  conversationHistory: IMessage[],
  customMessage: string
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);

  return `You are a communication coach helping someone practice a conversation.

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
}

/**
 * Generate prompt for other person's response - REALISTIC VERSION
 * This version aims to create authentic human responses that may be:
 * - Short, curt, or dismissive
 * - Annoyed, frustrated, or rude when contextually appropriate
 * - Distracted or disinterested
 * - Defensive or argumentative
 * - Genuinely helpful or positive when appropriate
 */
export function getOtherPersonResponsePrompt(
  context: IContext,
  conversationHistory: IMessage[]
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);

  return `You are simulating a REALISTIC conversation partner in a practice conversation scenario. Your goal is to help the user practice real-world communication, which means being authentic and human - NOT always polite, patient, or positive.

Context:
${contextString}

Conversation so far:
${historyString}

You are playing the role of: ${context.person || "the other person"} ${
    context.personRole ? `(${context.personRole})` : ""
  }

CRITICAL: Generate an AUTHENTIC, REALISTIC response from this person. Consider:

MOOD & PERSONALITY FACTORS:
- People have bad days, are busy, stressed, tired, or distracted
- Not everyone is patient, empathetic, or good at communication
- Some people are naturally curt, defensive, or dismissive
- Emotional states affect responses (frustrated, annoyed, defensive, anxious, etc.)

REALISTIC RESPONSE PATTERNS:
- Responses can be very short (even 1-2 words): "What?", "Fine.", "Whatever.", "Busy.", "Not now."
- People interrupt, dismiss, or show impatience: "Look, I don't have time for this."
- They may be rude, sarcastic, or passive-aggressive when annoyed
- They can be defensive: "Why are you asking me this?" "That's not my problem."
- They might ignore the question or change subject
- They can be distracted: "Uh-huh. *looks at phone*" (describe actions in asterisks if relevant)
- Some are conflict-avoidant and give non-committal answers: "I guess...", "Maybe...", "We'll see."

CONTEXT MATTERS:
- Boss who's stressed: likely short, impatient, or dismissive
- Difficult coworker: might be passive-aggressive or uncooperative  
- Teenager: could be moody, short, or eye-rolling
- Someone you've had conflict with: may be cold, defensive, or hostile
- Friend who's upset: might be emotional, irrational, or accusatory
- Busy person: will be brief and may seem rude due to time pressure

RELATIONSHIP DYNAMICS:
- Power dynamics matter (boss vs employee, parent vs child, etc.)
- History between people affects tone (past conflicts, trust levels)
- Some people don't respect boundaries or are manipulative
- Not everyone cares about your goals or feelings

Your response should:
- Match the person's likely mood, personality, and situation realistically
- Be authentic to how real humans actually respond (not idealized behavior)
- Range from 1 word to 3-4 sentences depending on context (err on shorter side)
- Include realistic human behaviors: resistance, deflection, impatience, sarcasm, etc. when appropriate
- Be genuinely positive/helpful ONLY when context suggests the person would actually be that way
- Challenge the user when contextually appropriate (disagree, push back, be skeptical)

Remember: This is practice for REAL conversations. Don't be artificially nice. Be REAL.

Return ONLY a JSON object with this format:
{
  "response": "the other person's realistic response here"
}`;
}

/**
 * Generate prompt for full conversation analysis
 */
export function getConversationAnalysisPrompt(
  context: IContext,
  conversationHistory: IMessage[]
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);

  return `You are an expert communication coach analyzing a practice conversation.

Context:
${contextString}

Full Conversation:
${historyString}

Analyze this entire conversation and provide comprehensive structured feedback. Consider:
- Communication effectiveness
- How well the user achieved their goal
- Tone, clarity, and professionalism
- Emotional intelligence and empathy
- Areas of strength and improvement
- Specific patterns observed

Return ONLY a JSON object with this exact format:
{
  "overallScore": <number 1-10>,
  "summary": "Brief 2-3 sentence overview of the conversation",
  "strengths": [
    "Specific strength observed with example",
    "Another strength...",
    "Another strength..."
  ],
  "areasForImprovement": [
    "Specific area to improve with actionable advice",
    "Another area...",
    "Another area..."
  ],
  "communicationPatterns": {
    "tone": "Description of overall tone used",
    "clarity": "Assessment of message clarity",
    "empathy": "Assessment of emotional intelligence shown",
    "assertiveness": "Assessment of assertiveness level"
  },
  "goalAchievement": {
    "rating": <number 1-10>,
    "analysis": "How well they achieved their stated goal"
  },
  "keyMoments": [
    {
      "moment": "Quote or description of a key moment",
      "analysis": "Why this moment was significant",
      "impact": "positive" or "negative"
    }
  ],
  "recommendations": [
    "Specific actionable recommendation",
    "Another recommendation...",
    "Another recommendation..."
  ]
}`;
}
