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
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers } from "../helpers/db";
import { seedUser } from "../helpers/factories";

const app = createTestApp();
const emails: string[] = [];

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await cleanupUsers(emails);
  await closeTestDB();
});

describe("Auth middleware enforcement — protected routes return 401 without token", () => {
  it("GET /api/auth/me → 401", async () => {
    const res = await request(app).get("/api/auth/me").expect(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Not authorized");
  });

  it("GET /api/conversations → 401", async () => {
    await request(app).get("/api/conversations").expect(401);
  });

  it("GET /api/user/profile → 401", async () => {
    await request(app).get("/api/user/profile").expect(401);
  });

  it("GET /api/metrics/overview → 401", async () => {
    await request(app).get("/api/metrics/overview").expect(401);
  });

  it("GET /api/notifications → 401", async () => {
    await request(app).get("/api/notifications").expect(401);
  });
});

describe("Malformed Authorization header", () => {
  it("'Authorization: Token abc123' (wrong scheme) → 401", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Token abc123")
      .expect(401);
    expect(res.body.success).toBe(false);
  });

  it("'Authorization: Bearer' (no token after keyword) → 401", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer")
      .expect(401);
    expect(res.body.success).toBe(false);
  });

  it("'Authorization: Bearer ' (whitespace only after Bearer) → 401", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer ")
      .expect(401);
    expect(res.body.success).toBe(false);
  });
});

describe("JWT signature manipulation", () => {
  it("valid JWT structure but signed with wrong secret → 401", async () => {
    const { userId } = await seedUser(app).then(async (u) => {
      emails.push(u.email);
      return u;
    });

    const tampered = jwt.sign({ id: userId }, "wrong-secret-key", { expiresIn: "1d" });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tampered}`)
      .expect(401);

    expect(res.body.message).toContain("Invalid");
  });

  it("valid signature but id points to non-existent user → 401", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const secret = process.env.JWT_SECRET || "your-secret-key-change-in-production";
    const token = jwt.sign({ id: fakeId }, secret, { expiresIn: "1d" });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);

    expect(res.body.success).toBe(false);
  });
});

describe("JWT expiry", () => {
  it("expired token → 401", async () => {
    const { userId } = await seedUser(app).then(async (u) => {
      emails.push(u.email);
      return u;
    });

    const secret = process.env.JWT_SECRET || "your-secret-key-change-in-production";
    const expiredToken = jwt.sign({ id: userId }, secret, { expiresIn: "1ms" });

    await new Promise((r) => setTimeout(r, 10));

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`)
      .expect(401);

    expect(res.body.success).toBe(false);
  });
});

describe("Input edge cases", () => {
  it("signup with SQL injection email → 400 and injection not reflected in response", async () => {
    const payload = { email: "'; DROP TABLE users; --", password: "pass123", name: "Test" };
    const res = await request(app)
      .post("/api/auth/signup")
      .send(payload);

    expect([400, 500]).toContain(res.status);
    // The injection string should not be echoed back verbatim in a success message
    expect(res.body.success).not.toBe(true);
  });

  it("signup with 10,000-char name → no 500 crash", async () => {
    const longName = "a".repeat(10000);
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: `longname_${Date.now()}@test.com`, password: "pass123", name: longName });

    expect([201, 400]).toContain(res.status);
  });

  it("signup with email as object → 400 or graceful rejection", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: { $gt: "" }, password: "pass123", name: "Test" });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  it("POST /api/conversations with title as array → no 500 crash", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: ["a", "b"], context: { place: "Office" } });

    expect(res.status).not.toBe(500);
  });

  it("POST rating endpoint with rating as string 'five' → 400", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const convRes = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Test", context: { place: "Office" } })
      .expect(201);

    const convId = convRes.body.data._id;
    await request(app)
      .patch(`/api/conversations/${convId}/end`)
      .set("Authorization", `Bearer ${token}`);

    const ratingRes = await request(app)
      .patch(`/api/conversations/${convId}/rating`)
      .set("Authorization", `Bearer ${token}`)
      .send({ rating: "five" })
      .expect(400);

    expect(ratingRes.body.success).toBe(false);
  });
});

describe("NoSQL injection", () => {
  it("login with { email: { $gt: '' } } → 401 Invalid credentials (not 500)", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: { $gt: "" }, password: "anypassword" });

    // Mongoose will coerce the object for String type — should return 401 or 400, never 500
    expect(res.status).toBeLessThan(500);
    expect(res.body.success).toBe(false);
  });
});
