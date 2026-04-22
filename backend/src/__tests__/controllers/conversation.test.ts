jest.mock("openai");
jest.mock("../../config/pinecone", () => ({
  getPineconeIndex: jest.fn().mockReturnValue({
    namespace: jest.fn().mockReturnValue({
      upsert: jest.fn().mockResolvedValue(undefined),
      query: jest.fn().mockResolvedValue({ matches: [] }),
      deleteOne: jest.fn().mockResolvedValue(undefined),
    }),
  }),
  getPineconeClient: jest.fn(),
  getPineconeIndexName: jest.fn().mockReturnValue("dialogix-test"),
}));

import request from "supertest";
import mongoose from "mongoose";
import OpenAI from "openai";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers } from "../helpers/db";
import { seedUser, seedConversation, seedInactiveConversation, makeConversationPayload } from "../helpers/factories";
import Conversation from "../../models/Conversation";

const app = createTestApp();
const emails: string[] = [];

// Access the shared mock function
const mockInstance = new (OpenAI as any)({});
const mockCreate = mockInstance.chat.completions.create as jest.Mock;

const mockAnalysis = {
  overallScore: 7.5,
  developmentalStage: { stage: 3, name: "Discriminating", description: "desc" },
  summary: "Good",
  storytellingEffectiveness: {
    temporalIntegration: { score: 7, analysis: "ok" },
    archetypeAlignment: { score: 8, analysis: "ok", primaryArchetype: "Hero" },
    narrativeClarity: { score: 7, analysis: "ok" },
    audienceAdaptation: { score: 6, analysis: "ok" },
  },
  strengths: ["Empathy"],
  areasForImprovement: ["Brevity"],
  communicationPatterns: {
    narrativeArchetype: { score: 7, analysis: "ok" },
    temporalBalance: { score: 6, analysis: "ok" },
    dialogicalQuality: { score: 8, analysis: "ok" },
    intentionalityLevel: { score: 7, analysis: "ok" },
  },
  goalAchievement: { rating: 7, analysis: "ok" },
  keyMoments: [],
  developmentPathway: { currentCapabilities: "Good", nextStageGoals: "Better", practiceRecommendations: [] },
  frameworkScores: { peakStorytelling: 7, flowProcess: 8, behaviorOverTime: 7 },
};

const mockComparison = {
  scenarioSimilarity: { score: 0.85, analysis: "Similar" },
  overallProgress: { direction: "improved", summary: "Better", scoreChange: { conversationA: 6, conversationB: 8, delta: 2 } },
  frameworkComparison: {
    peakStorytelling: { scoreA: 6, scoreB: 8, delta: 2, analysis: "Improved" },
    flowProcess: { scoreA: 5, scoreB: 7, delta: 2, analysis: "Improved" },
    behaviorOverTime: { scoreA: 6, scoreB: 7, delta: 1, analysis: "Improved" },
  },
  dimensionalProgress: {
    temporalIntegration: { scoreA: 5, scoreB: 7, insight: "Better" },
    archetypeUsage: { scoreA: 6, scoreB: 8, insight: "Better" },
    audienceAwareness: { scoreA: 6, scoreB: 7, insight: "Better" },
    dialogicalQuality: { scoreA: 5, scoreB: 8, insight: "Better" },
  },
  developmentalStages: { stageA: { stage: 2, name: "Openness" }, stageB: { stage: 3, name: "Discriminating" }, progression: "Growth" },
  keyImprovements: [],
  persistentChallenges: [],
  newCapabilities: [],
  notableShifts: [],
  recommendations: { immediateActions: [], longerTermGoals: [], suggestedScenario: "Try again" },
};

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await cleanupUsers(emails);
  await closeTestDB();
});

beforeEach(() => {
  jest.clearAllMocks();
  // Default: suggestions shape
  mockCreate.mockResolvedValue({
    choices: [
      {
        message: {
          content: JSON.stringify({
            suggestions: [
              { text: "Mock suggestion", archetype: "Hero", description: "desc", storytellingLayer: "Current" },
            ],
            response: "Sounds good, let's talk.",
          }),
        },
      },
    ],
  });
});

describe("POST /api/conversations (create)", () => {
  it("creates conversation and returns 201 with draft status", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .send(makeConversationPayload())
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBeDefined();
    expect(res.body.data.status).toBe("draft");
    expect(res.body.data.messages).toEqual([]);
  });

  it("returns 400 when title is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .send({ context: { place: "Office" } })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("returns 400 when context is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Test" })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("returns 401 without auth token", async () => {
    await request(app)
      .post("/api/conversations")
      .send(makeConversationPayload())
      .expect(401);
  });
});

describe("GET /api/conversations (getAll)", () => {
  it("returns empty array for new user", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
    expect(res.body.count).toBe(0);
  });

  it("returns user's conversations", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    await seedConversation(app, token);
    await seedConversation(app, token);

    const res = await request(app)
      .get("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.count).toBe(2);
  });

  it("does not return conversations belonging to another user", async () => {
    const { token: tokenA, email: emailA } = await seedUser(app);
    const { token: tokenB, email: emailB } = await seedUser(app);
    emails.push(emailA, emailB);

    await seedConversation(app, tokenA);

    const res = await request(app)
      .get("/api/conversations")
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(200);

    expect(res.body.count).toBe(0);
  });
});

describe("GET /api/conversations/:id (getById)", () => {
  it("returns the conversation when it belongs to the user", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .get(`/api/conversations/${conv._id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data._id).toBe(conv._id);
  });

  it("returns 404 for non-existent conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const fakeId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .get(`/api/conversations/${fakeId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);
  });

  it("returns 404 for another user's conversation", async () => {
    const { token: tokenA, email: emailA } = await seedUser(app);
    const { token: tokenB, email: emailB } = await seedUser(app);
    emails.push(emailA, emailB);

    const conv = await seedConversation(app, tokenA);

    await request(app)
      .get(`/api/conversations/${conv._id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(404);
  });
});

describe("POST /api/conversations/:id/start", () => {
  it("sets status to active (suggestions fetched separately via /next-suggestions)", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .post(`/api/conversations/${conv._id}/start`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.conversation.status).toBe("active");
    // Phase 1: /start no longer returns suggestions — it just flips status.
    // Suggestions are fetched in parallel via POST /:id/next-suggestions.
    expect(res.body.data.suggestions).toBeUndefined();
  });

  it("returns 404 for non-existent conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const fakeId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .post(`/api/conversations/${fakeId}/start`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);
  });
});

describe("POST /api/conversations/:id/respond", () => {
  it("adds user + other messages and returns the other person's response", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);
    await request(app).post(`/api/conversations/${conv._id}/start`).set("Authorization", `Bearer ${token}`);

    // Phase 1: /respond no longer triggers a suggestions call — it only
    // generates the other person's reply. Suggestions are now fetched
    // separately via /:id/next-suggestions.
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ response: "That makes sense." }) } }],
    });

    const res = await request(app)
      .post(`/api/conversations/${conv._id}/respond`)
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "I think we should talk about priorities", isCustomMessage: false })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.otherPersonResponse).toBeDefined();
    expect(res.body.data.nextSuggestions).toBeUndefined();
    expect(res.body.data.conversation.messages.length).toBeGreaterThanOrEqual(2);
  });

  it("returns 400 when message is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .post(`/api/conversations/${conv._id}/respond`)
      .set("Authorization", `Bearer ${token}`)
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
  });
});

describe("POST /api/conversations/:id/next-suggestions", () => {
  it("returns suggestions for the current conversation state", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);
    await request(app).post(`/api/conversations/${conv._id}/start`).set("Authorization", `Bearer ${token}`);

    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              suggestions: [
                {
                  text: "What outcome would feel like a win for you?",
                  archetype: "Sage",
                  description: "Open the door to their goals",
                  framework: "Open-ended question",
                  rationale: "Invites the other person to surface priorities you can build on.",
                },
              ],
            }),
          },
        },
      ],
    });

    const res = await request(app)
      .post(`/api/conversations/${conv._id}/next-suggestions`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.suggestions).toBeInstanceOf(Array);
    expect(res.body.data.suggestions.length).toBeGreaterThan(0);
    expect(res.body.data.suggestions[0]).toHaveProperty("text");
    expect(res.body.data.suggestions[0]).toHaveProperty("archetype");
  });

  it("returns 404 for non-existent conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const fakeId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .post(`/api/conversations/${fakeId}/next-suggestions`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);
  });

  it("returns 400 for an invalid id", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    await request(app)
      .post(`/api/conversations/not-a-valid-id/next-suggestions`)
      .set("Authorization", `Bearer ${token}`)
      .expect(400);
  });
});

describe("POST /api/conversations/:id/feedback", () => {
  it("returns feedback and improvedSuggestions", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ feedback: "Good attempt", improvedSuggestions: [{ text: "Better phrasing", archetype: "Hero", description: "desc" }] }) } }],
    });

    const res = await request(app)
      .post(`/api/conversations/${conv._id}/feedback`)
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Can we discuss this next week?" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.feedback).toBe("Good attempt");
    expect(res.body.data.improvedSuggestions).toBeInstanceOf(Array);
  });

  it("returns 400 when message is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    await request(app)
      .post(`/api/conversations/${conv._id}/feedback`)
      .set("Authorization", `Bearer ${token}`)
      .send({})
      .expect(400);
  });
});

describe("PATCH /api/conversations/:id/end", () => {
  it("sets status to inactive", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .patch(`/api/conversations/${conv._id}/end`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("inactive");
  });
});

describe("PATCH /api/conversations/:id/notes", () => {
  it("adds notes to an inactive conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);

    const res = await request(app)
      .patch(`/api/conversations/${inactiveConv._id}/notes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ notes: "This went well" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.notes).toBe("This went well");
  });

  it("returns 400 when conversation is not inactive", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token); // status: draft

    const res = await request(app)
      .patch(`/api/conversations/${conv._id}/notes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ notes: "Some notes" })
      .expect(400);

    expect(res.body.message).toContain("inactive");
  });

  it("returns 400 when notes field is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);

    await request(app)
      .patch(`/api/conversations/${inactiveConv._id}/notes`)
      .set("Authorization", `Bearer ${token}`)
      .send({})
      .expect(400);
  });
});

describe("PATCH /api/conversations/:id/rating", () => {
  it("adds rating 1-5 to an inactive conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);

    const res = await request(app)
      .patch(`/api/conversations/${inactiveConv._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 4 })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.rating).toBe(4);
  });

  it("returns 400 for rating 0 (below minimum)", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);

    const res = await request(app)
      .patch(`/api/conversations/${inactiveConv._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 0 })
      .expect(400);

    expect(res.body.message).toContain("between 1 and 5");
  });

  it("returns 400 for rating 6 (above maximum)", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);

    await request(app)
      .patch(`/api/conversations/${inactiveConv._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 6 })
      .expect(400);
  });

  it("returns 400 when conversation is not inactive", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token); // draft status

    const res = await request(app)
      .patch(`/api/conversations/${conv._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 4 })
      .expect(400);

    expect(res.body.message).toContain("inactive");
  });
});

describe("PATCH /api/conversations/:id/complete", () => {
  it("sets status to completed", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .patch(`/api/conversations/${conv._id}/complete`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("completed");
  });
});

describe("POST /api/conversations/:id/analyze", () => {
  it("returns analysis from mocked OpenAI", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);

    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify(mockAnalysis) } }],
    });

    const res = await request(app)
      .post(`/api/conversations/${inactiveConv._id}/analyze`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.analysis.overallScore).toBe(7.5);
  });

  it("returns 400 when conversation has no messages", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token); // no messages

    const res = await request(app)
      .post(`/api/conversations/${conv._id}/analyze`)
      .set("Authorization", `Bearer ${token}`)
      .expect(400);

    expect(res.body.message).toContain("empty conversation");
  });
});

describe("DELETE /api/conversations/:id", () => {
  it("deletes the conversation and returns 200", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .delete(`/api/conversations/${conv._id}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);

    const inDb = await Conversation.findById(conv._id);
    expect(inDb).toBeNull();
  });

  it("returns 404 for non-existent conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const fakeId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .delete(`/api/conversations/${fakeId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);
  });

  it("returns 404 when trying to delete another user's conversation", async () => {
    const { token: tokenA, email: emailA } = await seedUser(app);
    const { token: tokenB, email: emailB } = await seedUser(app);
    emails.push(emailA, emailB);

    const conv = await seedConversation(app, tokenA);

    await request(app)
      .delete(`/api/conversations/${conv._id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(404);
  });
});

describe("POST /api/conversations/compare", () => {
  it("returns comparison data for two conversations with messages", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const convA = await seedInactiveConversation(app, token);
    const convB = await seedInactiveConversation(app, token);

    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify(mockComparison) } }],
    });

    const res = await request(app)
      .post("/api/conversations/compare")
      .set("Authorization", `Bearer ${token}`)
      .send({ conversationIdA: convA._id, conversationIdB: convB._id })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.comparison.overallProgress.direction).toBe("improved");
  });

  it("returns 400 when both IDs are the same", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    const res = await request(app)
      .post("/api/conversations/compare")
      .set("Authorization", `Bearer ${token}`)
      .send({ conversationIdA: conv._id, conversationIdB: conv._id })
      .expect(400);

    expect(res.body.message).toContain("itself");
  });

  it("returns 400 when conversationIdA is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);

    await request(app)
      .post("/api/conversations/compare")
      .set("Authorization", `Bearer ${token}`)
      .send({ conversationIdB: conv._id })
      .expect(400);
  });
});

describe("GET /api/conversations/similar", () => {
  it("returns 400 when q parameter is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/conversations/similar")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);

    expect(res.body.message).toContain("'q'");
  });

  it("returns 503 when Pinecone is not configured", async () => {
    delete process.env.PINECONE_API_KEY;
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/conversations/similar?q=test query")
      .set("Authorization", `Bearer ${token}`)
      .expect(503);

    expect(res.body.success).toBe(false);
  });
});
