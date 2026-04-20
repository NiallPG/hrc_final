jest.mock("openai");

import request from "supertest";
import OpenAI from "openai";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers } from "../helpers/db";
import { seedUser, makeOnboardingPayload } from "../helpers/factories";
import User from "../../models/User";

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
    choices: [{ message: { content: "You are an empathetic communicator with strong leadership presence." } }],
  });
});

describe("GET /api/user/profile", () => {
  it("returns name, email, profile and onboarding subset", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBeDefined();
    expect(res.body.data.email).toBe(email);
    expect(res.body.data.profile).toBeDefined();
    expect(res.body.data.onboarding).toBeDefined();
  });

  it("returns 401 without auth token", async () => {
    await request(app).get("/api/user/profile").expect(401);
  });

  it("includes narrativeCompetencies in onboarding subset after update", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const narrativeCompetencies = {
      choiceAgency: 5,
      socialContext: 4,
      selfEventConnections: 3,
      nonLinearPathways: 5,
      narrativeDevelopment: 2,
    };

    await request(app)
      .patch("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ narrativeCompetencies })
      .expect(200);

    const res = await request(app)
      .get("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.onboarding.narrativeCompetencies).toMatchObject(narrativeCompetencies);
  });
});

describe("PATCH /api/user/profile", () => {
  it("updates name", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Name" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Updated Name");
  });

  it("updates profile.displayName", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ displayName: "My Display Name" })
      .expect(200);

    expect(res.body.data.profile.displayName).toBe("My Display Name");
  });

  it("updates onboarding.primaryGoal", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ primaryGoal: "Become more assertive" })
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("returns 400 when no valid fields are provided", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
  });
});

describe("GET /api/user/settings", () => {
  it("returns the settings subdocument", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/user/settings")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.settings).toBeDefined();
    expect(res.body.data.settings.theme).toBeDefined();
  });
});

describe("PATCH /api/user/settings", () => {
  it("updates theme", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({ theme: "dark" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.settings.theme).toBe("dark");
  });

  it("updates suggestionsCount", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({ suggestionsCount: 6 })
      .expect(200);

    expect(res.body.data.settings.suggestionsCount).toBe(6);
  });

  it("returns 400 when no valid settings fields are provided", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({ unknownField: "value" })
      .expect(400);

    expect(res.body.success).toBe(false);
  });
});

describe("GET /api/user/onboarding", () => {
  it("returns the onboarding subdocument", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.onboarding).toBeDefined();
  });
});

describe("PATCH /api/user/onboarding", () => {
  it("updates profession", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ profession: "Product Manager" })
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("updates comfortLevel", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .patch("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ comfortLevel: 4 })
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("accepts narrativeCompetencies and persists all five fields", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const narrativeCompetencies = {
      choiceAgency: 4,
      socialContext: 3,
      selfEventConnections: 5,
      nonLinearPathways: 2,
      narrativeDevelopment: 4,
    };

    await request(app)
      .patch("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ narrativeCompetencies })
      .expect(200);

    const res = await request(app)
      .get("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.narrativeCompetencies).toMatchObject(narrativeCompetencies);
  });

  it("supports partial / incremental saves", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    await request(app)
      .patch("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ profession: "Designer" })
      .expect(200);

    await request(app)
      .patch("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`)
      .send({ role: "UX Lead" })
      .expect(200);

    const profileRes = await request(app)
      .get("/api/user/onboarding")
      .set("Authorization", `Bearer ${token}`);

    expect(profileRes.body.data.onboarding.profession).toBe("Designer");
    expect(profileRes.body.data.onboarding.role).toBe("UX Lead");
  });
});

describe("POST /api/user/onboarding/complete", () => {
  it("sets isComplete to true and completedAt", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/user/onboarding/complete")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.onboarding.isComplete).toBe(true);
    expect(res.body.data.onboarding.completedAt).toBeDefined();
  });
});

describe("POST /api/user/onboarding/skip", () => {
  it("sets isComplete to true and skippedAt", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/user/onboarding/skip")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.onboarding.isComplete).toBe(true);
    expect(res.body.data.onboarding.skippedAt).toBeDefined();
  });
});

describe("GET /api/user/personality-summary", () => {
  it("calls OpenAI when cache is not set (new user)", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .get("/api/user/personality-summary")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.summary).toBe("string");
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("serves from cache when summary is fresh", async () => {
    const { token, email, userId } = await seedUser(app);
    emails.push(email);

    // Set a fresh personalitySummary directly in DB
    await User.findByIdAndUpdate(userId, {
      personalitySummary: "Cached summary text",
      personalitySummaryGeneratedAt: new Date(),
    });

    const res = await request(app)
      .get("/api/user/personality-summary")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.summary).toBe("Cached summary text");
    expect(mockCreate).not.toHaveBeenCalled();
  });
});

describe("POST /api/user/personality-summary/refresh", () => {
  it("always calls OpenAI and updates summary", async () => {
    const { token, email, userId } = await seedUser(app);
    emails.push(email);

    // Set a fresh cached summary
    await User.findByIdAndUpdate(userId, {
      personalitySummary: "Old summary",
      personalitySummaryGeneratedAt: new Date(),
    });

    const res = await request(app)
      .post("/api/user/personality-summary/refresh")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });
});
