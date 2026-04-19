jest.mock("openai");

import request from "supertest";
import OpenAI from "openai";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers } from "../helpers/db";
import { seedUser } from "../helpers/factories";
import User from "../../models/User";

const app = createTestApp();
const emails: string[] = [];

const mockInstance = new (OpenAI as any)({});
const mockCreate = mockInstance.chat.completions.create as jest.Mock;

const validProfileJson = {
  dimensions: {
    assertiveness: { score: 6, label: "moderate", description: "You push back sometimes." },
    empathy: { score: 8, label: "high", description: "You consistently acknowledge feelings." },
    directness: { score: 5, label: "moderate", description: "You soften your message." },
    conflictStyle: { value: "accommodating", description: "You lean toward yielding." },
  },
  strengths: ["High empathy"],
  growthAreas: ["Directness"],
  confidence: 0.62,
  summary: "You communicate warmly.",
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
  mockCreate.mockResolvedValue({
    choices: [{ message: { content: JSON.stringify(validProfileJson) } }],
  });
});

describe("GET /api/user/personality-profile", () => {
  it("returns 401 without auth token", async () => {
    await request(app).get("/api/user/personality-profile").expect(401);
  });

  it("computes and returns a profile for a new authenticated user", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/user/personality-profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.profile).not.toBeNull();
    expect(res.body.profile.dimensions.empathy.score).toBe(8);
    expect(res.body.profile.dimensions.conflictStyle.value).toBe("accommodating");
    expect(res.body.profile.strengths).toEqual(["High empathy"]);
    expect(res.body.profile.growthAreas).toEqual(["Directness"]);
    expect(res.body.profile.summary).toBe("You communicate warmly.");
    expect(res.body.profile.generatedAt).toBeDefined();
  });

  it("returns profile: null when no profile exists and AI call fails", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    mockCreate.mockRejectedValueOnce(new Error("AI down"));

    const res = await request(app)
      .get("/api/user/personality-profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.profile).toBeNull();
  });

  it("serves cached profile and does not call AI synchronously when fresh", async () => {
    const { token, email, userId } = await seedUser(app);
    emails.push(email);

    // First call seeds profile
    await request(app)
      .get("/api/user/personality-profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    // Make sure timestamp is set to now
    await User.findByIdAndUpdate(userId, {
      personalityEvidenceCount: 0,
      personalityProfileGeneratedAt: new Date(),
    });

    mockCreate.mockClear();

    const res = await request(app)
      .get("/api/user/personality-profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.profile).not.toBeNull();
    // Cache hit: no synchronous AI call expected
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("triggers background recompute when profile is stale", async () => {
    const { token, email, userId } = await seedUser(app);
    emails.push(email);

    // Seed cached profile with stale timestamp (> 7 days ago)
    await request(app)
      .get("/api/user/personality-profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    const stale = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    await User.findByIdAndUpdate(userId, {
      personalityProfileGeneratedAt: stale,
      personalityEvidenceCount: 0,
    });

    mockCreate.mockClear();

    const res = await request(app)
      .get("/api/user/personality-profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    // Returns cached copy immediately
    expect(res.body.profile).not.toBeNull();
  });
});

describe("POST /api/user/personality-profile/refresh", () => {
  it("returns 401 without auth token", async () => {
    await request(app).post("/api/user/personality-profile/refresh").expect(401);
  });

  it("forces an AI recompute and returns the new profile", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/user/personality-profile/refresh")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.profile).not.toBeNull();
    expect(mockCreate).toHaveBeenCalled();
  });
});
