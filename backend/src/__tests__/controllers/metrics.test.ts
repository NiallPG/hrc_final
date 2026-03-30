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
import OpenAI from "openai";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers } from "../helpers/db";
import { seedUser, seedConversation, seedInactiveConversation } from "../helpers/factories";
import Conversation from "../../models/Conversation";

const app = createTestApp();
const emails: string[] = [];

const mockInstance = new (OpenAI as any)({});
const mockCreate = mockInstance.chat.completions.create as jest.Mock;

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await cleanupUsers(emails);
  await closeTestDB();
});

beforeEach(() => {
  jest.clearAllMocks();
  mockCreate.mockResolvedValue({
    choices: [
      {
        message: {
          content: JSON.stringify({
            suggestions: [{ text: "Mock suggestion", archetype: "Hero", description: "desc" }],
            response: "Sounds good.",
          }),
        },
      },
    ],
  });
});

describe("GET /api/metrics/overview", () => {
  it("returns 401 without auth token", async () => {
    await request(app).get("/api/metrics/overview").expect(401);
  });

  it("returns zero values for a new user with no conversations", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/metrics/overview")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.totalConversations).toBe(0);
    expect(res.body.data.completedConversations).toBe(0);
  });

  it("returns correct totalConversations count", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    await seedConversation(app, token);
    await seedConversation(app, token);
    await seedConversation(app, token);

    const res = await request(app)
      .get("/api/metrics/overview")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.totalConversations).toBe(3);
  });

  it("counts completed conversations correctly", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const conv = await seedConversation(app, token);
    await request(app)
      .patch(`/api/conversations/${conv._id}/complete`)
      .set("Authorization", `Bearer ${token}`);

    await seedConversation(app, token); // draft

    const res = await request(app)
      .get("/api/metrics/overview")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.completedConversations).toBe(1);
  });

  it("returns avgRating matching a seeded rated conversation", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const inactiveConv = await seedInactiveConversation(app, token);
    await request(app)
      .patch(`/api/conversations/${inactiveConv._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 5 });

    const res = await request(app)
      .get("/api/metrics/overview")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.avgRating).toBe(5);
  });
});

describe("GET /api/metrics/activity", () => {
  it("returns success with activity array", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/metrics/activity")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.activity)).toBe(true);
  });

  it("returns weekly buckets for period=weekly", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/metrics/activity?period=weekly&range=4")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.activity).toHaveLength(4);
    expect(res.body.data.activity[0]).toHaveProperty("label");
    expect(res.body.data.activity[0]).toHaveProperty("count");
  });

  it("returns monthly buckets for period=monthly", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/metrics/activity?period=monthly&range=3")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.activity).toHaveLength(3);
  });

  it("requires auth token", async () => {
    await request(app).get("/api/metrics/activity").expect(401);
  });
});

describe("GET /api/metrics/ratings", () => {
  it("returns distribution array with 5 slots", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/metrics/ratings")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.distribution).toHaveLength(5);
  });

  it("returns totalRated matching seeded count", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const c1 = await seedInactiveConversation(app, token);
    const c2 = await seedInactiveConversation(app, token);

    await request(app)
      .patch(`/api/conversations/${c1._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 4 });

    await request(app)
      .patch(`/api/conversations/${c2._id}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: 3 });

    const res = await request(app)
      .get("/api/metrics/ratings")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.totalRated).toBe(2);
    expect(res.body.data.avgRating).toBe(3.5);
  });

  it("returns trend array", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/metrics/ratings")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(Array.isArray(res.body.data.trend)).toBe(true);
  });
});

describe("GET /api/metrics/progress", () => {
  it("returns messagesPerConversation and statusBreakdown", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    await seedConversation(app, token);

    const res = await request(app)
      .get("/api/metrics/progress")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.messagesPerConversation)).toBe(true);
    expect(res.body.data.statusBreakdown).toBeDefined();
  });

  it("returns 401 without token", async () => {
    await request(app).get("/api/metrics/progress").expect(401);
  });
});
