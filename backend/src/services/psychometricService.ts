import OpenAI from "openai";
import mongoose from "mongoose";
import User, { IPersonalityProfile } from "../models/User";
import Conversation from "../models/Conversation";

const MAX_CONVERSATIONS = 10;
const MAX_MESSAGES_PER_CONVERSATION = 12;
const MAX_MESSAGE_CHARS = 500;

let openai: OpenAI | null = null;
const getOpenAIClient = (): OpenAI => {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not set in environment variables.");
    }
    openai = new OpenAI({ apiKey });
  }
  return openai;
};

const VALID_CONFLICT_STYLES = new Set([
  "avoiding",
  "accommodating",
  "compromising",
  "competing",
  "collaborating",
]);
const VALID_LABELS = new Set(["low", "moderate", "high"]);

function isValidDimensionScore(d: any): boolean {
  return (
    d &&
    typeof d.score === "number" &&
    d.score >= 0 &&
    d.score <= 10 &&
    typeof d.label === "string" &&
    VALID_LABELS.has(d.label) &&
    typeof d.description === "string" &&
    d.description.length > 0
  );
}

function validateProfile(raw: any, evidenceCount: number): IPersonalityProfile | null {
  if (!raw || typeof raw !== "object") return null;

  const dims = raw.dimensions;
  if (!dims) return null;

  if (
    !isValidDimensionScore(dims.assertiveness) ||
    !isValidDimensionScore(dims.empathy) ||
    !isValidDimensionScore(dims.directness)
  ) {
    return null;
  }

  if (
    !dims.conflictStyle ||
    typeof dims.conflictStyle.value !== "string" ||
    !VALID_CONFLICT_STYLES.has(dims.conflictStyle.value) ||
    typeof dims.conflictStyle.description !== "string" ||
    dims.conflictStyle.description.length === 0
  ) {
    return null;
  }

  if (!Array.isArray(raw.strengths) || !Array.isArray(raw.growthAreas)) {
    return null;
  }

  if (
    typeof raw.confidence !== "number" ||
    raw.confidence < 0 ||
    raw.confidence > 1
  ) {
    return null;
  }

  if (typeof raw.summary !== "string" || raw.summary.length === 0) {
    return null;
  }

  return {
    dimensions: {
      assertiveness: dims.assertiveness,
      empathy: dims.empathy,
      directness: dims.directness,
      conflictStyle: dims.conflictStyle,
    },
    strengths: raw.strengths.filter((s: any) => typeof s === "string"),
    growthAreas: raw.growthAreas.filter((s: any) => typeof s === "string"),
    confidence: raw.confidence,
    evidenceCount,
    summary: raw.summary,
    generatedAt: new Date(),
  };
}

function buildTranscriptExcerpts(conversations: any[]): string {
  if (conversations.length === 0) return "(no practice conversations yet)";

  return conversations
    .map((conv, idx) => {
      const reason = conv.context?.reason || "unspecified";
      const goal = conv.context?.goal || "unspecified";
      const userMessages = (conv.messages || [])
        .filter((m: any) => m.role === "user")
        .slice(-MAX_MESSAGES_PER_CONVERSATION)
        .map((m: any) => {
          const text = String(m.content || "").slice(0, MAX_MESSAGE_CHARS);
          return `  - "${text}"`;
        })
        .join("\n");
      return `Conversation ${idx + 1}: reason="${reason}" goal="${goal}"\n${userMessages || "  (no user messages)"}`;
    })
    .join("\n\n");
}

function buildPrompt(user: any, conversations: any[], evidenceCount: number): string {
  const onboarding = user.onboarding || {};
  const transcripts = buildTranscriptExcerpts(conversations);

  return `You are an expert communication psychologist. Based on the user's onboarding profile and practice conversations, produce a structured psychometric profile as strict JSON.

USER ONBOARDING:
- Profession: ${onboarding.profession || "not specified"}
- Role: ${onboarding.role || "not specified"}
- Primary goal: ${onboarding.primaryGoal || "not specified"}
- Communication goals: ${(onboarding.communicationGoals || []).join(", ") || "none"}
- Challenging situations: ${(onboarding.challengingSituations || []).join(", ") || "none"}
- Self-described challenge: ${onboarding.challengeDescription || "not provided"}
- Comfort level (1-5): ${onboarding.comfortLevel ?? "not set"}
- Prior experience: ${onboarding.priorExperience || "not specified"}

PRACTICE CONVERSATIONS (user messages only):
${transcripts}

TOTAL USER MESSAGES AS EVIDENCE: ${evidenceCount}

DIMENSIONS TO ASSESS (score 0-10 integer):
- assertiveness: ability to state needs and push back constructively
  - low (0-3): avoids conflict, yields too easily
  - moderate (4-6): pushes back when it matters but sometimes hesitates
  - high (7-10): consistently states needs clearly and firmly
- empathy: acknowledging others' feelings and perspectives
  - low (0-3): focuses on own agenda, misses emotional cues
  - moderate (4-6): acknowledges feelings situationally
  - high (7-10): consistently mirrors and validates feelings
- directness: saying what they mean without softening or hedging
  - low (0-3): heavily softens, uses qualifiers, indirect
  - moderate (4-6): sometimes softens the message
  - high (7-10): clear, unambiguous, no unnecessary hedging
- conflictStyle: one of "avoiding", "accommodating", "compromising", "competing", "collaborating"

RULES:
- If evidence is thin (few messages), confidence MUST be below 0.5 and descriptions should acknowledge uncertainty.
- Scores must be integers 0-10. Label must match the score range.
- strengths: 2-4 short bullet phrases.
- growthAreas: 2-4 short bullet phrases that are actionable.
- summary: 2-3 sentences, second person ("You ...").
- confidence: float 0-1 reflecting how much evidence supports this profile.

Return ONLY this JSON shape, no markdown, no prose:
{
  "dimensions": {
    "assertiveness": { "score": <0-10>, "label": "low|moderate|high", "description": "<one sentence in second person>" },
    "empathy":       { "score": <0-10>, "label": "low|moderate|high", "description": "<one sentence in second person>" },
    "directness":    { "score": <0-10>, "label": "low|moderate|high", "description": "<one sentence in second person>" },
    "conflictStyle": { "value": "avoiding|accommodating|compromising|competing|collaborating", "description": "<one sentence in second person>" }
  },
  "strengths": ["<phrase>", "<phrase>"],
  "growthAreas": ["<phrase>", "<phrase>"],
  "confidence": <0.0-1.0>,
  "summary": "<2-3 sentence narrative in second person>"
}`;
}

/**
 * Compute a personality profile for the given user, persisting it on success.
 * Fails closed: if the LLM output is invalid, the stored profile is left untouched.
 */
export const computePersonalityProfile = async (
  userId: string | mongoose.Types.ObjectId
): Promise<IPersonalityProfile | null> => {
  const user = await User.findById(userId);
  if (!user) return null;

  const conversations = await Conversation.find({
    userId,
    status: { $in: ["inactive", "completed", "archived"] },
  })
    .sort({ updatedAt: -1 })
    .limit(MAX_CONVERSATIONS)
    .select("context messages")
    .lean();

  const evidenceCount = conversations.reduce(
    (sum, c: any) =>
      sum + (c.messages || []).filter((m: any) => m.role === "user").length,
    0
  );

  const prompt = buildPrompt(user, conversations, evidenceCount);

  const completion = await getOpenAIClient().chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const response = completion.choices[0]?.message?.content;
  if (!response) {
    return user.personalityProfile || null;
  }

  let raw: any;
  try {
    raw = JSON.parse(response);
  } catch (err) {
    console.error("Psychometric profile JSON parse error:", err);
    return user.personalityProfile || null;
  }

  const validated = validateProfile(raw, evidenceCount);
  if (!validated) {
    console.error("Psychometric profile failed validation");
    return user.personalityProfile || null;
  }

  user.personalityProfile = validated;
  user.personalityProfileGeneratedAt = validated.generatedAt;
  user.personalityEvidenceCount = evidenceCount;
  await user.save();

  return validated;
};
