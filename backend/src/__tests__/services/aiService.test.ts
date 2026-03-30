jest.mock("openai");

import {
  generateUserSuggestions,
  generateFeedbackOnCustomMessage,
  generateOtherPersonResponse,
  generateConversationAnalysis,
  generateConversationComparison,
} from "../../services/aiService";
import OpenAI from "openai";
import { IContext, IMessage } from "../../models/Conversation";

// Access the module-level mock functions via a test instance
const mockInstance = new (OpenAI as any)({});
const mockCreate = mockInstance.chat.completions.create as jest.Mock;

const context: IContext = {
  place: "Office",
  person: "Manager",
  personRole: "Direct supervisor",
  reason: "Discuss workload",
  goal: "Reach agreement on priorities",
};

const messages: IMessage[] = [
  { role: "other", content: "We need to talk", timestamp: new Date() },
  { role: "user", content: "Sure, what about?", timestamp: new Date() },
];

beforeEach(() => {
  jest.clearAllMocks();
  // Reset to default suggestions shape
  mockCreate.mockResolvedValue({
    choices: [
      {
        message: {
          content: JSON.stringify({
            suggestions: [
              { text: "Mock suggestion 1", archetype: "Hero", description: "desc", storytellingLayer: "Current" },
              { text: "Mock suggestion 2", archetype: "Sage", description: "desc", storytellingLayer: "Past" },
            ],
          }),
        },
      },
    ],
  });
});

describe("generateUserSuggestions", () => {
  it("calls chat.completions.create with gpt-4o-mini", async () => {
    await generateUserSuggestions(context, messages, 4, "", null);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gpt-4o-mini" })
    );
  });

  it("calls with json_object response_format", async () => {
    await generateUserSuggestions(context, messages, 4, "", null);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ response_format: { type: "json_object" } })
    );
  });

  it("returns parsed suggestions array", async () => {
    const result = await generateUserSuggestions(context, messages, 4, "", null);
    expect(result.suggestions).toBeInstanceOf(Array);
    expect(result.suggestions[0].text).toBe("Mock suggestion 1");
    expect(result.suggestions[0].archetype).toBe("Hero");
  });

  it("throws when OpenAI returns null content", async () => {
    mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: null } }] });
    await expect(generateUserSuggestions(context, messages, 4, "", null)).rejects.toThrow();
  });

  it("throws when OpenAI returns invalid JSON", async () => {
    mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "not json" } }] });
    await expect(generateUserSuggestions(context, messages, 4, "", null)).rejects.toThrow();
  });
});

describe("generateFeedbackOnCustomMessage", () => {
  beforeEach(() => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              feedback: "Good use of empathy",
              improvedSuggestions: [
                { text: "Try this instead", archetype: "Hero", description: "desc", storytellingImprovement: "clearer" },
              ],
            }),
          },
        },
      ],
    });
  });

  it("returns feedback and improvedSuggestions", async () => {
    const result = await generateFeedbackOnCustomMessage(context, messages, "My custom message", "", null);
    expect(result.feedback).toBe("Good use of empathy");
    expect(result.improvedSuggestions).toBeInstanceOf(Array);
    expect(result.improvedSuggestions[0].text).toBe("Try this instead");
  });

  it("calls OpenAI exactly once", async () => {
    await generateFeedbackOnCustomMessage(context, messages, "My custom message", "", null);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });
});

describe("generateOtherPersonResponse", () => {
  beforeEach(() => {
    mockCreate.mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({ response: "Okay, let's discuss." }) } }],
    });
  });

  it("returns the response string", async () => {
    const result = await generateOtherPersonResponse(context, messages);
    expect(result.response).toBe("Okay, let's discuss.");
  });

  it("calls OpenAI once", async () => {
    await generateOtherPersonResponse(context, messages);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });
});

describe("generateConversationAnalysis", () => {
  const mockAnalysis = {
    overallScore: 7.5,
    developmentalStage: { stage: 3, name: "Discriminating", description: "desc" },
    summary: "Good conversation",
    storytellingEffectiveness: {
      temporalIntegration: { score: 7, analysis: "ok" },
      archetypeAlignment: { score: 8, analysis: "ok", primaryArchetype: "Hero" },
      narrativeClarity: { score: 7, analysis: "ok" },
      audienceAdaptation: { score: 6, analysis: "ok" },
    },
    strengths: ["Empathy", "Clarity"],
    areasForImprovement: ["Brevity"],
    communicationPatterns: {
      narrativeArchetype: { score: 7, analysis: "ok" },
      temporalBalance: { score: 6, analysis: "ok" },
      dialogicalQuality: { score: 8, analysis: "ok" },
      intentionalityLevel: { score: 7, analysis: "ok" },
    },
    goalAchievement: { rating: 7, analysis: "Nearly achieved" },
    keyMoments: [],
    developmentPathway: { currentCapabilities: "Good", nextStageGoals: "Better", practiceRecommendations: [] },
    frameworkScores: { peakStorytelling: 7, flowProcess: 8, behaviorOverTime: 7 },
  };

  beforeEach(() => {
    mockCreate.mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(mockAnalysis) } }],
    });
  });

  it("returns analysis with overallScore", async () => {
    const result = await generateConversationAnalysis(context, messages, "", null);
    expect(result.overallScore).toBe(7.5);
  });

  it("returns frameworkScores", async () => {
    const result = await generateConversationAnalysis(context, messages, "", null);
    expect(result.frameworkScores).toBeDefined();
    expect(result.frameworkScores.peakStorytelling).toBe(7);
  });
});

describe("generateConversationComparison", () => {
  const mockComparison = {
    scenarioSimilarity: { score: 0.85, analysis: "Very similar" },
    overallProgress: {
      direction: "improved",
      summary: "Better this time",
      scoreChange: { conversationA: 6, conversationB: 8, delta: 2 },
    },
    frameworkComparison: {
      peakStorytelling: { scoreA: 6, scoreB: 8, delta: 2, analysis: "Improved" },
      flowProcess: { scoreA: 5, scoreB: 7, delta: 2, analysis: "Improved" },
      behaviorOverTime: { scoreA: 6, scoreB: 7, delta: 1, analysis: "Slightly improved" },
    },
    dimensionalProgress: {
      temporalIntegration: { scoreA: 5, scoreB: 7, insight: "Better" },
      archetypeUsage: { scoreA: 6, scoreB: 8, insight: "Better" },
      audienceAwareness: { scoreA: 6, scoreB: 7, insight: "Better" },
      dialogicalQuality: { scoreA: 5, scoreB: 8, insight: "Much better" },
    },
    developmentalStages: {
      stageA: { stage: 2, name: "Openness" },
      stageB: { stage: 3, name: "Discriminating" },
      progression: "Growth observed",
    },
    keyImprovements: ["Better empathy"],
    persistentChallenges: ["Brevity"],
    newCapabilities: ["Active listening"],
    notableShifts: [],
    recommendations: {
      immediateActions: ["Practice daily"],
      longerTermGoals: ["Master framework"],
      suggestedScenario: "Try conflict resolution",
    },
  };

  beforeEach(() => {
    mockCreate.mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(mockComparison) } }],
    });
  });

  it("returns comparison with overallProgress.direction", async () => {
    const result = await generateConversationComparison(
      context, messages, "Title A", "2025-01-01",
      context, messages, "Title B", "2025-02-01",
      "", null
    );
    expect(result.overallProgress.direction).toBe("improved");
  });
});
