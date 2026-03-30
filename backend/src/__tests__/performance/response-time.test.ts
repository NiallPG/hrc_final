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
import { connectTestDB, closeTestDB, cleanupUsers, cleanupConversations, cleanupNotifications } from "../helpers/db";
import { seedUser, makeConversationPayload } from "../helpers/factories";
import Notification from "../../models/Notification";

const app = createTestApp();
const emails: string[] = [];
const convIds: string[] = [];
const userIds: string[] = [];

const mockInstance = new (OpenAI as any)({});
const mockCreate = mockInstance.chat.completions.create as jest.Mock;

const describePerf = process.env.SKIP_PERFORMANCE ? describe.skip : describe;

async function timeRequest(fn: () => Promise<any>): Promise<number> {
  const start = Date.now();
  await fn();
  return Date.now() - start;
}

beforeAll(async () => {
  await connectTestDB();
  mockCreate.mockResolvedValue({
    choices: [{ message: { content: JSON.stringify({ suggestions: [{ text: "Mock", archetype: "Hero", description: "desc" }], response: "OK" }) } }],
  });
});

afterAll(async () => {
  await cleanupConversations(convIds);
  for (const uid of userIds) await cleanupNotifications(uid);
  await cleanupUsers(emails);
  await closeTestDB();
});

describePerf("Performance: Response Times", () => {
  it("10 sequential login requests each complete under 500ms (bcrypt bound)", async () => {
    const { email } = await seedUser(app);
    emails.push(email);

    for (let i = 0; i < 10; i++) {
      const ms = await timeRequest(() =>
        request(app)
          .post("/api/auth/login")
          .send({ email, password: "password123" })
      );
      expect(ms).toBeLessThan(500);
    }
  }, 60000);

  it("GET /api/conversations with 100 conversations completes under 300ms", async () => {
    const { token, email, userId } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    const creates = Array.from({ length: 100 }, () =>
      request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${token}`)
        .send(makeConversationPayload())
    );
    const results = await Promise.all(creates);
    results.forEach((r) => convIds.push(r.body.data._id));

    const ms = await timeRequest(() =>
      request(app).get("/api/conversations").set("Authorization", `Bearer ${token}`)
    );

    expect(ms).toBeLessThan(300);
  }, 60000);

  it("GET /api/metrics/overview with 100 conversations completes under 500ms", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const creates = Array.from({ length: 100 }, () =>
      request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${token}`)
        .send(makeConversationPayload())
    );
    const results = await Promise.all(creates);
    results.forEach((r) => convIds.push(r.body.data._id));

    const ms = await timeRequest(() =>
      request(app).get("/api/metrics/overview").set("Authorization", `Bearer ${token}`)
    );

    expect(ms).toBeLessThan(500);
  }, 60000);

  it("10 parallel POST /api/conversations all succeed within 2000ms total", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const start = Date.now();
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post("/api/conversations")
          .set("Authorization", `Bearer ${token}`)
          .send(makeConversationPayload())
      )
    );
    const total = Date.now() - start;

    results.forEach((r) => {
      expect(r.status).toBe(201);
      convIds.push(r.body.data._id);
    });

    expect(total).toBeLessThan(2000);
  }, 30000);

  it("GET /api/notifications with 200 notifications (page 1) completes under 200ms", async () => {
    const { token, email, userId } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    const notifData = Array.from({ length: 200 }, (_, i) => ({
      userId,
      type: "system" as const,
      title: `Notification ${i}`,
      message: `Message ${i}`,
      read: i % 2 === 0,
    }));
    await Notification.insertMany(notifData);

    const ms = await timeRequest(() =>
      request(app)
        .get("/api/notifications?page=1&limit=20")
        .set("Authorization", `Bearer ${token}`)
    );

    expect(ms).toBeLessThan(200);
  }, 30000);
});
